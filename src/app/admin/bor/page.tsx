import { randomUUID } from "node:crypto";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listBorClasses } from "@/bor/service";
import { PageTitle,Card,inputCls,nameLinkCls } from "../ui";
import { BorForm } from "./change-form";

export default async function BorAdminPage() {
  const actor = await requireRole(["admin"],"/admin/bor");
  const classes = await listBorClasses(actor,true);
  return <div className="space-y-4">
    <PageTitle title="Kelas BOR" home="/admin/home" homeLabel="Pilih modul"/>
    <Card title="Buat kelas"><BorForm fields={{action:"create",requestId:randomUUID()}} button="Buat kelas" primary>
      <label className="grid gap-1">Nama kelas<input name="name" required maxLength={200} className={inputCls}/></label>
    </BorForm></Card>
    <Card title="Daftar kelas">{classes.length ? <ul className="divide-y">{classes.map(c=><li key={c.id} className="py-2">
      <Link href={"/admin/bor/"+c.id} className={nameLinkCls}>{c.name}</Link> · {c.active ? "Aktif" : "Arsip"}
    </li>)}</ul> : <p>Belum ada kelas BOR.</p>}</Card>
  </div>;
}
