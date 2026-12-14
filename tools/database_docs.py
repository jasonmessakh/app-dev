#!/usr/bin/env python3
"""Render the physical schema reference with Python 3.9+ and no database access."""
import argparse
import json
import re
from pathlib import Path


def code(value):
    return "`" + str(value).replace("|", "\\|") + "`"


def table(headers, rows):
    return "\n".join("| " + " | ".join(row) + " |" for row in
                     [headers, ["---"] * len(headers), *rows])


def names(columns):
    return ", ".join(columns)


def load_schema(root):
    journal = json.loads((root / "drizzle/meta/_journal.json").read_text())
    for entry in journal["entries"]:
        if not (root / "drizzle" / (entry["tag"] + ".sql")).is_file():
            raise ValueError("Migration SQL missing: " + entry["tag"])
    latest = journal["entries"][-1]["idx"]
    snapshot = root / "drizzle/meta" / f"{latest:04d}_snapshot.json"
    data = json.loads(snapshot.read_text())
    if data["dialect"] != "postgresql":
        raise ValueError("Unsupported snapshot dialect")
    owners = {}
    for path in sorted((root / "src/db").glob("schema*.ts")):
        for name in re.findall(r'pgTable\(\s*"([^"]+)"', path.read_text()):
            if name in owners:
                raise ValueError("Table declared twice: " + name)
            owners[name] = path.relative_to(root)
    tables = {t["name"]: t for t in data["tables"].values()}
    if set(tables) != set(owners):
        raise ValueError(f"TS/snapshot table-name mismatch: {set(tables) ^ set(owners)}")
    if len(journal["entries"]) == 1:
        sql = (root / "drizzle" / (journal["entries"][0]["tag"] + ".sql")).read_text()
        blocks = dict(re.findall(r'CREATE TABLE "([^"]+)" \((.*?)\n\);', sql, re.S))
        if set(blocks) != set(tables):
            raise ValueError("Baseline SQL/snapshot table-name mismatch")
        for name, definition in blocks.items():
            columns = re.findall(r'^\s*"([^"]+)"\s', definition, re.M)
            if list(tables[name]["columns"]) != columns:
                raise ValueError("Baseline SQL/snapshot column-name mismatch: " + name)
        identifiers = set(re.findall(r'(?:CONSTRAINT|INDEX) "([^"]+)"', sql))
        expected = {item for t in tables.values() for key in (
            "indexes", "uniqueConstraints", "foreignKeys", "compositePrimaryKeys",
            "checkConstraints") for item in t[key]}
        if expected != identifiers:
            raise ValueError("Baseline SQL/snapshot constraint or index names differ")
    return tables, owners, snapshot.relative_to(root), data["enums"]


def single_column_unique(t, key):
    if len(key) != 1:
        return False
    if t["columns"][key[0]]["primaryKey"]:
        return True
    if any(u["columns"] == key for u in t["uniqueConstraints"].values()):
        return True
    return any(i["isUnique"] and not i.get("where") and
               [c["expression"] for c in i["columns"]] == key
               for i in t["indexes"].values())


def render(tables, owners, snapshot, enums):
    fields = ["# Kamus data fisik", f"Sumber metadata: {code(snapshot)}. "
              "Tipe, nullability, default, indeks dan constraint mengikuti snapshot. "
              "Kolom tanpa default ditandai dengan tanda pisah. Lihat migrations.md untuk kedua view SQL."]
    relationships = ["# Peta relasi fisik", "Setiap baris mewakili satu FK dalam snapshot. "
                     "Aksi merujuk ke perubahan baris induk. Baca README.md untuk hubungan yang dijaga di aplikasi."]
    erd = ["# ERD per berkas skema", "Setiap diagram memuat FK keluar dari tabel pada berkas tersebut. "
           "Entitas lintas berkas muncul kembali sebagai induk. Ujung di sisi induk mengikuti nullability FK. "
           "Ujung di sisi anak mengikuti PK atau keunikan FK. Garis putus-putus menghubungkan entitas yang kuncinya terpisah. "
           "Untuk PK yang memuat FK, garis penuh menunjukkan hubungan pengidentifikasi."]
    for e in enums.values():
        fields.append("Enum " + code(e["name"]) + " = " + ", ".join(map(code, e["values"])) + ".")
    for owner in sorted(set(owners.values())):
        edges, relations = [], []
        diagram_parts, current_nodes = [], set()
        fk_count = 0
        for name in sorted(k for k in tables if owners[k] == owner):
            t = tables[name]
            primary = {c["name"] for c in t["columns"].values() if c["primaryKey"]}
            for pk in t["compositePrimaryKeys"].values():
                primary.update(pk["columns"])
            rows = []
            for field, c in t["columns"].items():
                default = c.get("default")
                if isinstance(default, bool):
                    default = str(default).lower()
                rows.append([code(field), code(c["type"]), "wajib" if c["notNull"] else "opsional",
                             code(default) if default is not None else "—", "PK" if field in primary else ""])
            fields.extend(["## " + name, "Deklarasi " + code(owner) + ".",
                           table(["Kolom", "Tipe PostgreSQL", "Nilai", "Default", "Kunci"], rows)])
            details = []
            for key in t["compositePrimaryKeys"].values():
                details.append("Primary key gabungan " + code(key["name"]) + " (" + names(key["columns"]) + ")")
            for u in t["uniqueConstraints"].values():
                details.append("Unique " + code(u["name"]) + " (" + names(u["columns"]) + ")" +
                               (" NULLS NOT DISTINCT" if u["nullsNotDistinct"] else ""))
            for i in t["indexes"].values():
                exprs = []
                for col in i["columns"]:
                    exprs.append(col["expression"] + (" DESC" if not col["asc"] else ""))
                details.append(("Unique index " if i["isUnique"] else "Index ") + code(i["name"])
                               + " menggunakan " + i["method"] + " (" + names(exprs) + ")"
                               + (" WHERE " + i["where"] if i.get("where") else ""))
            for ck in t["checkConstraints"].values():
                details.append("Check " + code(ck["name"]) + " " + code(ck["value"]))
            related = {name, *(f["tableTo"] for f in t["foreignKeys"].values())}
            if t["foreignKeys"] and len(current_nodes | related) > 5 and edges:
                diagram_parts.append(edges)
                edges, current_nodes = [], set()
            if t["foreignKeys"]:
                current_nodes.update(related)
            for f in t["foreignKeys"].values():
                fk_count += 1
                child = f["columnsFrom"]
                parent = f["tableTo"]
                for field in f["columnsTo"]:
                    if field not in tables[parent]["columns"]:
                        raise ValueError(f"Dangling FK {f['name']}")
                required = all(t["columns"][k]["notNull"] for k in child)
                a = "||" if required else "|o"
                b = "o|" if single_column_unique(t, child) else "o{"
                line = "--" if set(child).issubset(primary) else ".."
                edges.append(f'    {parent} {a}{line}{b} {name} : "{names(child)}"')
                relations.append([code(name + "." + names(child)),
                                  code(parent + "." + names(f["columnsTo"])), code(f["name"]),
                                  f["onDelete"], f["onUpdate"]])
            if details:
                fields.append("\n".join("- " + d for d in details))
        heading = "## " + owner.name
        relationships.extend([heading, table(["Anak", "Induk", "Constraint", "ON DELETE", "ON UPDATE"], relations)])
        group_names = sorted(k for k in owners if owners[k] == owner)
        erd.extend([heading, f"{len(group_names)} tabel dalam berkas ini, {fk_count} FK keluar. "
                    + "Daftar tabel: " + ", ".join(map(code, group_names)) + "."])
        if edges:
            diagram_parts.append(edges)
        for edges in diagram_parts:
            erd.append("\n".join(["```mermaid", "erDiagram", "    direction TB", *edges, "```"]))
        lone = [n for n in group_names if not any(re.search(r"\b" + re.escape(n) + r"\b", e)
                                                   for part in diagram_parts for e in part)]
        if lone:
            erd.append("Tabel tanpa garis pada diagram ini: " + ", ".join(map(code, lone)) + ".")
    return {name: "\n\n".join(parts) + "\n" for name, parts in (
        ("data-dictionary.md", fields), ("relationships.md", relationships), ("erd.md", erd))}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true", help="flag stale documentation")
    mode.add_argument("--write", action="store_true", help="regenerate three Markdown files")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    tables, owners, snapshot, enums = load_schema(root)
    stale = []
    for filename, content in render(tables, owners, snapshot, enums).items():
        path = root / "docs/database" / filename
        if args.write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8")
        elif not path.is_file() or path.read_text(encoding="utf-8") != content:
            stale.append(filename)
    if stale:
        raise SystemExit("Stale database docs: " + ", ".join(stale))
    print(f"{len(tables)} tables, {sum(len(t['columns']) for t in tables.values())} columns, "
          f"{sum(len(t['foreignKeys']) for t in tables.values())} foreign keys; three documents validated/generated.")


if __name__ == "__main__":
    main()
