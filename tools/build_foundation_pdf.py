"""Gabungkan lima DOCX yayasan dengan daftar isi PDF yang dapat diklik.

python3 tools/build_foundation_pdf.py --edition 2026-12-01
Memerlukan LibreOffice Writer dan paket Python PyMuPDF.
"""

import argparse
import hashlib
import json
import shutil
import subprocess
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory

import fitz  # PyMuPDF


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs' / 'dokumentasi-yayasan'
OUTPUT = DOCS / 'Dokumentasi_Eunike_SuperApp_2027.pdf'
CHAPTERS = [
    ('01_Spesifikasi_Kebutuhan', 'Spesifikasi kebutuhan',
     'Peran, alur SK dan kepegawaian, syarat penerimaan.'),
    ('02_Arsitektur_dan_Integrasi', 'Arsitektur dan integrasi',
     'Identitas, hak akses, sumber agenda dan penyimpanan.'),
    ('04_Panduan_Pengguna_dan_SOP', 'Panduan pengguna dan SOP',
     'Tugas keluarga, Member, Staff, BPE, HRD dan Super Admin.'),
    ('05_Runbook_Docker', 'Runbook Docker',
     'Cadangan, pembaruan, pemeriksaan dan pemulihan instalasi.'),
    ('07_Berita_Acara_Serah_Terima', 'Berita acara serah terima',
     'Templat untuk mencatat hasil UAT dan keputusan yayasan.'),
]
MONTHS = ('Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
          'Agustus', 'September', 'Oktober', 'November', 'Desember')


def draw_contents(page, edition, ranges):
    purple = (0.38, 0.18, 0.56)
    magenta = (0.67, 0.07, 0.42)
    ink = (0.19, 0.15, 0.22)
    mute = (0.40, 0.35, 0.43)
    rule = (0.90, 0.86, 0.91)

    def label(x, y, value, size, color=ink, font='helv', right=False):
        if right:
            x -= fitz.get_text_length(value, fontname=font, fontsize=size)
        page.insert_text((x, y), value, fontsize=size, fontname=font, color=color)

    page.insert_image(fitz.Rect(44, 30, 149, 69),
                      filename=str(ROOT / 'public' / 'brand' / 'logo-horizontal.png'))
    edition_label = f'EDISI {edition.day} {MONTHS[edition.month - 1].upper()} {edition.year}'
    label(568, 52, edition_label, 9, purple, 'hebo', right=True)
    page.draw_line((44, 79), (568, 79), color=rule)
    label(44, 137, 'Panduan Eunike SuperApp', 32, purple, 'hebo')
    label(44, 171, 'Portal, kalender dan operasi yayasan', 19)
    label(44, 207, 'Pilih bagian untuk membaca panduan atau buka berkas pendamping di folder yang sama.', 11, mute)

    for index, ((stem, title, desc), (first, last)) in enumerate(zip(CHAPTERS, ranges)):
        top = 242 + 65 * index
        bounds = fitz.Rect(44, top, 568, top + 57)
        fill = (0.97, 0.95, 0.98) if index % 2 == 0 else (1.0, 0.96, 0.98)
        page.draw_rect(bounds, color=None, fill=fill)
        label(57, top + 26, stem[:2], 13, magenta, 'hebo')
        label(102, top + 23, title, 13, purple, 'hebo')
        label(102, top + 42, desc, 10)
        label(554, top + 26, f'{first}–{last}', 11, purple, 'hebo', right=True)
        page.insert_link({'kind': fitz.LINK_GOTO, 'from': bounds, 'page': first - 1,
                          'to': fitz.Point(0, 0)})

    label(44, 611, 'Berkas pendamping dalam folder dokumentasi yayasan', 13, purple, 'hebo')
    companions = [
        ('03  Kamus Data', 'Buku kerja Excel berisi rincian objek PostgreSQL.'),
        ('05a  Perintah Docker', 'Lampiran perintah untuk operator dan Docker Gordon.'),
        ('06  Matriks UAT', 'Buku kerja Excel untuk skenario, hasil dan bukti uji lokal.'),
    ]
    for index, (name, info) in enumerate(companions):
        y = 639 + 23 * index
        label(44, y, name, 11, ink, 'hebo')
        label(183, y, info, 10)
    page.draw_line((44, 729), (568, 729), color=rule)
    label(44, 753, 'YAYASAN EUNIKE', 9, purple, 'hebo')
    label(568, 753, 'Daftar isi  •  1', 9, mute, right=True)


def hashes(paths):
    return {path.name: hashlib.sha256(path.read_bytes()).hexdigest() for path in paths}


def build(edition, libreoffice):
    # The temporary directory shares a filesystem with the destination so a failed
    # or interrupted conversion leaves the published PDF intact.
    with TemporaryDirectory(dir=DOCS) as temporary:
        staging = Path(temporary)
        profile = (staging / 'lo-profile').as_uri()
        sources = [DOCS / f'{stem}.docx' for stem, _, _ in CHAPTERS]
        source_hashes = hashes(sources)
        subprocess.run([libreoffice, f'-env:UserInstallation={profile}', '--headless',
                        '--convert-to', 'pdf:writer_pdf_Export', '--outdir', str(staging),
                        *map(str, sources)], check=True)
        ranges = []
        bookmarks = [[1, 'Daftar isi', 1]]
        generated = staging / OUTPUT.name
        with fitz.open() as document:
            document.new_page(width=612, height=792)
            for stem, title, _ in CHAPTERS:
                first = document.page_count + 1
                with fitz.open(staging / f'{stem}.pdf') as part:
                    document.insert_pdf(part)
                ranges.append((first, document.page_count))
                bookmarks.append([1, title, first])
            draw_contents(document[0], edition, ranges)
            document.set_toc(bookmarks)
            document.set_metadata({'title': 'Dokumentasi Eunike SuperApp 2027',
                                   'author': 'Yayasan Eunike',
                                   'subject': 'Portal, kalender dan operasi yayasan'})
            document.save(generated, garbage=4, deflate=True)
        # Check persisted destinations after reopening, before replacing the old file.
        with fitz.open(generated) as final:
            destinations = [link.get('page', -1) + 1 for link in final[0].get_links()]
            if destinations != [first for first, _ in ranges] or final.get_toc() != bookmarks:
                raise ValueError('Tujuan daftar isi PDF tidak sesuai dengan halaman sumber.')
            count = final.page_count
        if hashes(sources) != source_hashes:
            raise ValueError('Dokumen sumber berubah selama konversi. Ulangi perintah.')
        manifest = staging / 'pdf-sources.json'
        content = {'sources': source_hashes, 'output': hashes([generated])}
        manifest.write_text(json.dumps(content, indent=2) + '\n', encoding='utf-8')
        generated.replace(OUTPUT)
        manifest.replace(DOCS / manifest.name)
    print(f'{OUTPUT.name} dibuat, {count} halaman.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--edition', required=True, type=date.fromisoformat,
                        help='Tanggal edisi, misalnya 2026-12-01.')
    args = parser.parse_args()
    executable = shutil.which('soffice') or shutil.which('libreoffice')
    if not executable:
        parser.error('LibreOffice Writer diperlukan. Pastikan soffice atau libreoffice tersedia di PATH.')
    build(args.edition, executable)
