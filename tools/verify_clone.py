"""Verify the delivered snapshot; optionally verify the owner's original input ZIP."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
RECEIPT = ROOT / 'docs/01-project-audit/delivery-manifest.json'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--original', type=Path, help='Original Eunike source ZIP')
    args = parser.parse_args()
    receipt = json.loads(RECEIPT.read_text('utf-8'))
    errors = []
    for entry in receipt['files']:
        target = ROOT / entry['path']
        if not target.is_file() or digest(target.read_bytes()) != entry['sha256']:
            errors.append(entry['path'])
    if args.original:
        if digest(args.original.read_bytes()) != receipt['originalArchiveSHA256']:
            errors.append('original ZIP digest')
        with ZipFile(args.original) as archive:
            expected = {e['path']: e['originalSHA256'] for e in receipt['files'] if 'originalSHA256' in e}
            keys = set()
            for obj in archive.infolist():
                if obj.is_dir():
                    continue
                parts = PurePosixPath(obj.filename).parts
                name = '/'.join(parts[1:])
                keys.add(name)
                if expected.get(name) != digest(archive.read(obj)):
                    errors.append('original: ' + name)
            if set(expected) != keys:
                errors.append('original file set')
    if errors:
        raise SystemExit('Selisih dari snapshot kiriman:\n' + '\n'.join(errors))
    print(f"OK • {len(receipt['files'])} berkas kiriman cocok dengan manifest.")
    if args.original:
        print(f"OK • ZIP awal dan {len(keys)} anggota arsip cocok.")


if __name__ == '__main__':
    main()
