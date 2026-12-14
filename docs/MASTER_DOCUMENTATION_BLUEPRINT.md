# Master Documentation Blueprint
## Eunike SuperApp Modernization

**Status dokumen:** Baseline dokumentasi dan rencana pengembangan  
**Sumber blueprint awal:** `SuperApp-Release.zip` dan `EunikeApp-Clone-main.zip` yang diberikan pemilik proyek  
**Pembaruan inventaris implementasi, 10 Desember 2026** — dicocokkan dengan source, rute, dan migrasi dalam `Eunike-Admin-2026-12-10(2).zip`. [Peta modul aktif](../PETA_MODUL_EUNIKE.md)  
**Metode kerja:** Hybrid Waterfall + Agile  
**Tempat dokumentasi utama:** Repository, menggunakan Markdown  
**Cakupan:** Seluruh SuperApp, termasuk modul yang belum dibangun  
**Pemilik produk/proyek:** Perlu ditetapkan oleh organisasi  
**Penanggung jawab teknis saat ini:** Pengembang internal tunggal

---

## 1. Tujuan dan prinsip dokumentasi

Dokumen ini menetapkan struktur, standar, tanggung jawab, status, dan urutan penyusunan dokumentasi Eunike SuperApp. Dokumen ini menjadi indeks induk agar informasi proyek tidak tersebar, tidak saling bertentangan, dan tetap mengikuti implementasi source code.

Dokumentasi harus membantu lima kelompok pekerjaan:

1. Menjelaskan tujuan bisnis, ruang lingkup, dan keputusan manajemen.
2. Menjelaskan kebutuhan, proses bisnis, dan rancangan sistem.
3. Membantu pengembang memahami, menjalankan, menguji, dan mengubah source code.
4. Membuktikan kualitas implementasi melalui hasil testing dan UAT.
5. Mendukung deployment, operasi, pemulihan, pelatihan, dan pengembangan berikutnya.

### Prinsip wajib

- **Evidence-based:** setiap klaim mengenai fitur yang sudah ada harus memiliki rujukan source code, skema, test, atau bukti UAT.
- **Status eksplisit:** bedakan implementasi, pengujian teknis, penerimaan pengguna, dan kesiapan produksi.
- **No assumed completion:** adanya tabel atau menu tidak membuktikan suatu modul selesai.
- **Document with code:** perubahan kode, skema, hak akses, proses, atau perilaku publik harus disertai pembaruan dokumentasi pada perubahan yang sama.
- **Single source of truth:** informasi aktif berada pada dokumen pemilik yang ditautkan dari indeks ini. Hindari menyalin isi panjang ke banyak file.
- **Privacy by design:** jangan masukkan data pribadi keluarga, pegawai, isi konseling, token, kredensial, atau bukti pembayaran ke dokumen dan fixture.
- **AI-assisted, human-approved:** AI boleh membantu analisis dan implementasi, tetapi keputusan bisnis, persetujuan desain, review kode, dan sign-off tetap dilakukan manusia yang berwenang.

## 2. Model pengembangan: Hybrid Waterfall + Agile

Gunakan Waterfall untuk baseline, tata kelola, dan persetujuan. Gunakan iterasi Agile untuk pembangunan modul, demo, dan penyempurnaan.

| Lapisan | Pendekatan | Artefak utama | Gate/keputusan |
|---|---|---|---|
| Inisiasi dan tata kelola | Waterfall | Project Charter, Scope, Stakeholder, Risk Register | Sponsor menyetujui tujuan dan batas proyek |
| Analisis kebutuhan | Waterfall dengan workshop iteratif | BRD, SRS, BPMN, Use Case, Acceptance Criteria | Pemilik proses menyetujui kebutuhan |
| Desain fondasi | Waterfall dengan review | Architecture, ERD, Data Dictionary, Permission Matrix, UI/UX guideline | Desain dan risiko disetujui |
| Pengembangan modul | Agile iteration | Backlog, desain modul, source code, test, changelog | Demo dan review tiap iterasi |
| Pengujian dan penerimaan | Iteratif + formal sign-off | QA Report, Regression, UAT, Defect Log | Tidak ada blocker; pemilik proses menerima |
| Migrasi dan deployment | Waterfall/change-controlled | Migration Plan, Reconciliation, Runbook, Rollback | Cutover disetujui |
| Operasi dan peningkatan | Continuous improvement | Incident Log, Maintenance, Release Notes, Backlog | Review berkala |

### Siklus satu modul

1. Discovery: identifikasi masalah, aktor, dan pemilik proses.
2. Requirement: tulis alur *as-is*, *to-be*, aturan bisnis, dan kriteria penerimaan.
3. Design: rancang user flow, permission, data, dan antarmuka.
4. Build: implementasikan dalam iterasi kecil.
5. Verify: typecheck, build, automated test, manual test, security check.
6. UAT: pengguna menjalankan skenario nyata menggunakan data uji yang aman.
7. Release: catat versi, migrasi, backup, deployment, dan rollback.
8. Maintain: pantau insiden, perubahan, dan kebutuhan baru.

## 3. Fakta baseline arsitektur dari source code rilis

Bagian ini merangkum bukti yang ditemukan pada source code, bukan asumsi rencana.

| Area | Baseline teramati |
|---|---|
| Aplikasi | Satu aplikasi Next.js App Router dengan React dan TypeScript |
| Interaksi client-server | Server Actions menjadi mekanisme utama operasi UI; beberapa HTTP route khusus tersedia, misalnya ekspor |
| Database | PostgreSQL 17 pada konfigurasi Compose |
| Data access | Drizzle ORM dengan postgres-js untuk sebagian domain; layanan HR menggunakan pg Pool dan SQL berparameter |
| Runtime/container | Node.js 24 Alpine pada Dockerfile; Compose menjalankan PostgreSQL 17 Alpine |
| UI | Tailwind CSS 4; antarmuka portal mobile dan Admin desktop |
| Identitas | Akun login, profil orang, dan record pegawai adalah entitas berbeda. Izin diperiksa di server |
| File privat | Penyimpanan bukti SK dan bukti HR memiliki direktori/layanan terpisah |
| Database baseline | Migrasi dasar mendefinisikan 57 tabel. Snapshot 0004 memuat 62 tabel aplikasi. Skrip SQL rilis memasang view `hr_balance` dan `hr_account_directory` |
| Dokumentasi yang sudah ada | Terdapat dokumentasi modul, arsitektur, database, QA, keamanan, operasi, UI/UX, product dependency, audit, dan roadmap |

**Catatan penting:** versi paket, konfigurasi, dan hasil uji dapat berubah. Saat rilis baru, periksa `package.json`, `package-lock.json`, Dockerfile, Compose, source runtime, dan hasil command. Jangan menyalin versi dari dokumen ini tanpa verifikasi ulang.

Rujukan utama:
- `docs/architecture/system.md`
- `docs/project/stack.md`
- `docs/database/README.md`
- `docs/security/README.md`
- `docs/operations/runbook.md`
- `PETA_MODUL_EUNIKE.md`

## 4. Master documentation register

Status:
- **EXISTS:** dokumen sudah ada pada source rilis dan perlu dipelihara.
- **EXTEND:** sudah ada sebagian, perlu dilengkapi atau diselaraskan.
- **CREATE:** belum ditemukan sebagai dokumen mandiri yang memadai.
- **AS NEEDED:** dibuat jika fitur/risiko terkait masuk ruang lingkup.

### 4.1 Project governance

| Artefak | Status baseline | Lokasi target | Isi minimum |
|---|---|---|---|
| Master Documentation Blueprint | CREATE | `docs/MASTER_DOCUMENTATION_BLUEPRINT.md` | Indeks, standar, status, workflow |
| Project Charter | EXTEND/VERIFY | `docs/project/project-charter.md` | Tujuan, sponsor, masalah, manfaat, scope, batas, asumsi, milestone |
| Project Scope & Out of Scope | EXTEND | `docs/project/scope.md` | Modul dan proses yang termasuk/tidak termasuk |
| Stakeholder & RACI | CREATE | `docs/project/stakeholders-raci.md` | Sponsor, pemilik proses, BPE, HRD, Finance, konselor, pengguna, pengembang |
| Roadmap & Milestone | EXISTS/EXTEND | `docs/project/roadmap.md` | Prioritas, dependensi, target, acceptance gate |
| Work Breakdown Structure | CREATE | `docs/project/wbs.md` | Paket kerja, estimasi, dependensi, pemilik |
| Risk Register | EXTEND | `docs/project/risk-register.md` | Risiko, probabilitas, dampak, mitigasi, pemilik |
| Decision Log / ADR index | EXTEND | `docs/project/decision-log.md`, `docs/architecture/adr/` | Keputusan bisnis dan teknis, konteks, alternatif, konsekuensi |
| Change Request | CREATE | `docs/project/change-control.md` | Permintaan perubahan, dampak, approval |
| Status Report | CREATE | `docs/project/status-report.md` | Progress, blocker, keputusan, langkah berikutnya |

### 4.2 Business analysis and requirements

| Artefak | Status baseline | Lokasi target | Isi minimum |
|---|---|---|---|
| Business Context & Problem Statement | CREATE | `docs/requirements/business-context.md` | Konteks organisasi, masalah, tujuan |
| Business Requirements Document | EXTEND | `docs/requirements/brd.md` | Kebutuhan bisnis, outcome, stakeholder, aturan |
| Software Requirements Specification | EXTEND | `docs/requirements/srs.md` | Functional dan non-functional requirements |
| As-Is / To-Be Process | EXTEND | `docs/requirements/processes/` | Proses lama dan proses target |
| Use Case Catalogue | EXTEND | `docs/requirements/use-cases/` | Aktor, precondition, main/alternate flow, postcondition |
| Functional Requirements Catalogue | CREATE/EXTEND | `docs/requirements/functional-requirements.md` | ID requirement, prioritas, sumber, acceptance criteria |
| Non-Functional Requirements | CREATE | `docs/requirements/non-functional-requirements.md` | Security, availability, performance, usability, maintainability, backup |
| Business Rules Catalogue | CREATE | `docs/requirements/business-rules.md` | Aturan hitung, validasi, status, kewenangan |
| Traceability Matrix | CREATE | `docs/requirements/traceability-matrix.csv` | Requirement → desain → kode → test → UAT |
| Glossary | CREATE | `docs/requirements/glossary.md` | Istilah yayasan dan definisi resmi |

### 4.3 System design and architecture

| Artefak | Status baseline | Lokasi target | Isi minimum |
|---|---|---|---|
| System Architecture | EXISTS | `docs/architecture/system.md` | Komponen, trust boundary, aliran data |
| Architecture Decision Records | EXISTS/EXTEND | `docs/architecture/adr/` | Keputusan penting dan alasan |
| Module Dependency Map | EXISTS | `docs/product/dependency-map.md` | Ketergantungan lintas modul |
| Database ERD | EXISTS | `docs/database/erd.md` | ERD konseptual/logikal/fisik sesuai bukti |
| Data Dictionary | EXISTS | `docs/database/data-dictionary.md` | Tabel, kolom, tipe, constraint, definisi |
| Relationship Catalogue | EXISTS | `docs/database/relationships.md` | FK dan hubungan aplikasi |
| Migration Documentation | EXISTS/EXTEND | `docs/database/migrations.md` | Baseline, upgrade, backfill, rollback |
| Role & Permission Matrix | EXISTS/EXTEND | `docs/security/permissions.md` | Role, aksi, scope data, guard server |
| Route & Server Actions Catalogue | EXTEND | `docs/api/` atau `docs/api/server-actions.md` | Nama, input, output, validasi, role, efek samping |
| HTTP Route / OpenAPI | EXISTS/EXTEND | `docs/api/openapi.json` | Hanya route HTTP yang benar-benar tersedia |
| UI/UX Design System | EXISTS/EXTEND | `docs/ui-ux/` | Token, shell, komponen, responsif, accessibility |
| Deployment Architecture | CREATE/EXTEND | `docs/operations/infrastructure.md` | VPS, proxy, TLS, volume, network, monitoring |
| Data Flow & Integration Map | EXTEND | `docs/architecture/integration-map.md` | Sumber/tujuan data, integrasi, kegagalan |

### 4.4 Module documentation

Setiap modul memiliki satu dokumen utama di `docs/modules/`. Jangan membuat duplikat dengan nama berbeda. Perbarui dokumen yang ada dan gunakan `templates/module.md` sebagai standar.

Modul/kapabilitas yang harus masuk cakupan:

| Modul/kapabilitas | Status source saat ini | Rencana dokumentasi dan pengembangan |
|---|---|---|
| Identitas, akun, sesi, role dan portal | Implementasi digunakan oleh modul utama | Pelihara dokumen identitas; lengkapi permission matrix dan lifecycle akun |
| Pendaftaran Sahabat Kristus | Implementasi tersedia, penerimaan operasional tetap perlu UAT | Pertahankan requirement, alur, form, validasi, privasi, dan integrasi |
| Wawancara SK | Implementasi tersedia sebagai proses SK | Dokumentasikan penugasan, hasil, akses pewawancara dan kalender |
| Daftar ulang dan aktivasi keluarga | Implementasi tersedia sebagai proses SK | Dokumentasikan rekonsiliasi profil/akun, grup, komitmen, transaksi dan exception |
| Absensi sesi calon SK | Ada implementasi pada snapshot; skenario tertentu telah diuji | Prioritas proyek: audit gap, lengkapi kebutuhan, UAT, UX mobile, laporan, dan kesiapan pengganti. Jangan menyebut seluruh modul belum ada |
| HR Cuti, Sakit, dan Izin | Implementasi tersedia | Pertahankan aturan saldo, kalender, approval, bukti privat, rekap, ekspor, audit dan pengembangan HR lanjutan |
| Kebijakan dan kalender HR | Implementasi pendukung HR tersedia | Dokumentasikan konfigurasi, versioning, effective date dan approval |
| Form Builder | Digunakan sebagai pendukung formulir SK | Dokumentasikan versi, publikasi, validasi dan batas pemakaian untuk modul lain |
| Komitmen persembahan anak | Implementasi terbatas tersedia | Bedakan komitmen/janji dari penerimaan kas. Menjadi baseline Finance Tracking Janji Iman |
| Finance Tracking Janji Iman | Belum ada alur finance end-to-end; ada pencatatan komitmen | Definisikan pencatatan komitmen, realisasi/penerimaan, bukti, verifikasi, rekonsiliasi, koreksi, laporan dan permission |
| Konseling | Placeholder/menu dan role tersedia | Rancang privasi tinggi, consent, assignment, catatan, jadwal, retensi, akses darurat dan audit; kebutuhan wajib dikonfirmasi |
| Group & keanggotaan | Katalog, tipe, keanggotaan, penugasan pengurus dan riwayat tersedia | [Aturan katalog dan akses grup](modules/group.md). Naik kelas memerlukan keputusan tersendiri. |
| Direktori keluarga | Pencarian keluarga, tanggal pernikahan, alamat, tanggal lahir anggota, detail 37 kolom profil dan keanggotaan grup di portal Admin | [Batas akses, data dan kriteria penerimaan](modules/keluarga.md). |
| Event & BOR | Sebagian skema event; alur operasional/BOR belum terkonfirmasi | Konfirmasi definisi BOR, aktor, jadwal, pendaftaran/partisipasi, laporan dan hubungan kalender |
| Evaluasi staf | Skema tersedia; UI dan workflow belum ditemukan | Definisikan periode, indikator, bobot, rating, penilai, review, finalisasi, visibilitas dan keberatan |
| [Profil mandiri](modules/profil.md) | Edit biodata pribadi dan foto; ganti sandi; identitas administrasi hanya baca | Uji kepemilikan, konflik suntingan, dan pencabutan sesi |
| Direktori pegawai dan struktur pelaporan | Implementasi pendukung HR tersedia | Dokumentasikan pegawai, assignment, unit, atasan, effective date dan sinkronisasi akun |
| [Absensi Anggota SK dan laporan semester](modules/absensi-anggota.md) | Pengurus mencatat per profil pada sesi grup. Admin BPE dan Super Admin melihat rekap semester dan mengekspor Excel. | Uji laporan dengan sesi parsial, keanggotaan yang berubah dan grup yang diarsipkan. Konfirmasikan cakupan analitik tambahan jika diperlukan. |
| Naik kelas / perubahan grup | Perpindahan anggota individual tersedia di Manajemen Grup | Konfirmasikan aturan periode dan persetujuan untuk kebutuhan naik kelas |
| Chat/pesan | Aplikasi lama memiliki halaman chat yang berstatus maintenance pada inventaris | Jangan migrasikan otomatis. Tentukan apakah kebutuhan komunikasi internal masih relevan |
| Kalender lintas modul | Implementasi tersedia untuk jadwal SK dan ketidakhadiran HR | Pelihara kontrak kalender; setiap modul terjadwal wajib memasok event dengan scope izin |
| Notifikasi dan audit | Digunakan sebagian pada sistem | Definisikan event, kanal, retry, status, retensi, audit coverage dan privasi |

**Catatan status:** `PETA_MODUL_EUNIKE.md`, `docs/01-project-audit/original-module-inventory.md`, dan dokumen masing-masing modul adalah rujukan status source. Status harus diperbarui setelah pemeriksaan source dan hasil uji terbaru. Status dalam tabel ini tidak menyatakan UAT atau produksi telah disetujui.

### 4.5 Development and code documentation

| Artefak | Status baseline | Lokasi target |
|---|---|---|
| README dan local setup | EXISTS | `README.md` |
| Agent/developer instructions | EXISTS | `AGENTS.md` |
| Repository map | CREATE/EXTEND | `docs/development/repository-map.md` |
| Coding conventions | EXTEND | `docs/development/coding-standards.md` |
| Module scaffolding and owner map | EXISTS | `templates/module.md`, `scripts/module-docs.json` |
| Documentation sync policy | EXISTS | `docs/development/documentation-sync.md` |
| Server Actions catalogue | EXTEND | `docs/api/server-actions.md` |
| Dependency inventory | EXTEND | `docs/project/stack.md` |
| Environment variables | EXTEND | `docs/operations/environment.md` |
| Changelog and release notes | EXISTS | `CHANGELOG.md`, `docs/project/releases/` |
| AI-assisted development log | CREATE | `docs/development/ai-development-log.md` |
| ADR (technical decisions) | EXTEND | `docs/architecture/adr/` |

AI development log mencatat tujuan tugas, file yang berubah, alasan perubahan, review manusia, perintah pengujian, hasil aktual, dan pekerjaan tertunda. Jangan menyimpan prompt yang berisi rahasia atau data pribadi.

### 4.6 Testing and quality

| Artefak | Status baseline | Lokasi target |
|---|---|---|
| QA strategy | EXISTS | `docs/qa/strategy.md` |
| Test catalogue | EXTEND | `docs/qa/test-catalogue.md` |
| Test cases per module | EXTEND | `docs/qa/test-cases/` |
| Regression matrix | CREATE | `docs/qa/regression-matrix.md` |
| Defect log | CREATE/EXTEND | `docs/qa/defect-log.md` |
| Security test report | EXTEND | `docs/security/` |
| Performance test report | CREATE | `docs/qa/performance-report.md` |
| Accessibility test report | CREATE | `docs/qa/accessibility-report.md` |
| UAT plan and scripts | EXTEND | `docs/qa/uat/` |
| UAT results and sign-off | EXTEND | `docs/qa/uat/` |
| Release acceptance checklist | CREATE | `docs/qa/release-gate.md` |

Testing minimum per modul: happy path, validation/error path, role/access path, boundary conditions, concurrency/idempotency jika relevan, regression, serta UAT oleh pemilik proses.

### 4.7 Deployment, operations, and security

| Artefak | Status baseline | Lokasi target |
|---|---|---|
| Development runbook | EXISTS | `docs/operations/runbook.md` |
| Production infrastructure | EXTEND | `docs/operations/infrastructure.md` |
| Deployment runbook | EXTEND | `docs/operations/deployment.md` |
| Backup/restore evidence | EXTEND | `docs/operations/backup-restore.md` |
| Disaster recovery and rollback | CREATE/EXTEND | `docs/operations/disaster-recovery.md` |
| Monitoring and logging | EXTEND | `docs/operations/monitoring.md` |
| Incident response | CREATE | `docs/operations/incident-response.md` |
| Security baseline | EXISTS/EXTEND | `docs/security/README.md` |
| Privacy and data classification | CREATE | `docs/security/data-classification.md` |
| Access review | EXTEND | `docs/security/permissions.md` |
| Retention and deletion policy | CREATE | `docs/security/data-retention.md` |
| Vulnerability/dependency review | CREATE | `docs/security/dependency-review.md` |

### 4.8 User and organizational documentation

| Artefak | Status baseline | Lokasi target |
|---|---|---|
| User manual Member | CREATE | `docs/user-guide/member/` |
| User manual Staff | CREATE | `docs/user-guide/staff/` |
| Admin manual BPE | CREATE | `docs/user-guide/admin-bpe/` |
| Admin manual HRD | CREATE | `docs/user-guide/admin-hrd/` |
| Admin/Super Admin manual | CREATE | `docs/user-guide/super-admin/` |
| Finance manual | AS NEEDED | `docs/user-guide/finance/` |
| Konseling manual | AS NEEDED | `docs/user-guide/konseling/` |
| SOP per proses | CREATE/EXTEND | `docs/sop/` |
| Training deck and attendance | CREATE | `docs/training/` |
| FAQ and troubleshooting | CREATE | `docs/user-guide/faq.md` |
| Handover and closure | CREATE | `docs/project/handover.md`, `docs/project/closure.md` |

---

## 5. Diagram standard

Diagram dibuat ketika membantu menjelaskan kebutuhan, desain, atau operasi. Diagram yang wajib untuk baseline:

| Diagram | Level | Kapan digunakan | Lokasi |
|---|---|---|---|
| System Context | Sistem | Menjelaskan batas SuperApp dan aktor/sistem eksternal | `docs/architecture/diagrams/` |
| Container/Component Architecture | Sistem | Menjelaskan Next.js, server logic, data access, PostgreSQL, storage, external services | `docs/architecture/diagrams/` |
| Deployment Diagram | Operasi | Menjelaskan VPS, reverse proxy, app container, DB, volumes, backup | `docs/operations/diagrams/` |
| BPMN As-Is/To-Be | Proses | Untuk proses bisnis penting | `docs/requirements/processes/` |
| Use Case Diagram | Modul | Aktor dan use case utama | `docs/modules/diagrams/` |
| Activity Diagram | Modul | Alur proses bercabang | `docs/modules/diagrams/` |
| Sequence Diagram | Modul | Operasi lintas UI, Server Action, service, DB, storage | `docs/modules/diagrams/` |
| ERD | Data | Konseptual/logikal/fisik sesuai kebutuhan | `docs/database/` |
| State Machine | Modul | Siklus status seperti permohonan cuti, registrasi SK, evaluasi | `docs/modules/diagrams/` |
| Data Flow Diagram | Sistem/modul | Bila aliran data sulit dipahami dari BPMN/architecture | `docs/architecture/diagrams/` |
| Module Dependency | Sistem | Ketergantungan lintas modul | `docs/product/dependency-map.md` |

**Standar:** diagram harus memiliki judul, ruang lingkup, tanggal/revisi, legenda bila perlu, dan sumber. Diagram harus diperbarui ketika perilaku yang digambarkan berubah. Gunakan Mermaid bila diagram dapat dipelihara sebagai teks di repository.

## 6. Requirement ID, traceability, dan status

Gunakan ID yang stabil:

- `BR-###`: Business Requirement
- `FR-###`: Functional Requirement
- `NFR-###`: Non-functional Requirement
- `BRULE-###`: Business Rule
- `UC-###`: Use Case
- `TC-###`: Test Case
- `BUG-###`: Defect
- `ADR-###`: Architecture Decision Record
- `CR-###`: Change Request
- `MOD-###`: Module

Setiap FR harus memiliki sumber/pemilik, prioritas, acceptance criteria, dan kaitan ke use case, modul, implementasi, test case, dan UAT bila relevan.

Prioritas backlog:
- **P0:** blocker keselamatan, keamanan, integritas data, atau cutover.
- **P1:** wajib untuk operasi target dan penggantian layanan lama.
- **P2:** penting, tetapi dapat menyusul setelah rilis awal.
- **P3:** nice-to-have.

Status requirement: `DRAFT`, `REVIEW`, `APPROVED`, `IMPLEMENTED`, `VERIFIED`, `ACCEPTED`, `DEPRECATED`.

Status modul wajib dipisah:
1. Source implementation status.
2. Automated/manual testing status.
3. UAT acceptance status.
4. Production readiness status.

Jangan gabungkan empat status tersebut menjadi satu label “Selesai”.

## 7. Template minimum dokumen modul

Gunakan `templates/module.md` yang sudah ada sebagai template resmi. Pastikan setiap dokumen modul sekurang-kurangnya berisi:

1. Tujuan dan ruang lingkup.
2. Status source dan bukti.
3. Pemilik proses dan aktor.
4. As-Is dan To-Be process.
5. Functional requirements dan business rules.
6. Use case dan acceptance criteria.
7. Halaman, user flow, dan permission.
8. Server Actions/HTTP routes dan validasi.
9. Data model, tabel, relasi, dan migration.
10. Integrasi/dependensi modul.
11. Security/privacy considerations.
12. Test scenarios dan hasil aktual.
13. UAT evidence/sign-off.
14. Deployment/configuration.
15. Known limitations, open decisions, dan backlog.
16. Source file references dan changelog modul.

## 8. Prioritas dokumentasi dan delivery plan

### Phase 0 — Baseline dan tata kelola

- Tetapkan blueprint ini sebagai indeks induk.
- Periksa README, AGENTS, peta modul, stack, arsitektur, database, security, QA, operations, roadmap.
- Tetapkan stakeholder, pemilik proses, RACI, dan definisi status.
- Buat requirement traceability matrix.
- Rekonsiliasi tanggal/target dan prioritas cutover.

**Output:** baseline dokumen yang konsisten dan daftar gap yang disepakati.

### Phase 1 — Dokumentasi modul yang sudah ada

- Pendaftaran SK, wawancara, daftar ulang/aktivasi.
- Absensi calon SK: audit gap dan validasi karena source sudah menunjukkan implementasi.
- Cuti, Sakit, Izin dan pengaturan HR.
- Identitas, portal, role, kalender, Form Builder.
- Komitmen persembahan anak.

**Output:** dokumentasi modul yang mencerminkan source dan hasil pengujian aktual.

### Phase 2 — Modul prioritas target migrasi

Urutan bisnis yang diberikan pemilik proyek:
1. Absensi SK — lengkapi/validasi dan siapkan penerimaan pengguna.
2. Konseling — discovery, desain privasi dan workflow, lalu MVP.
3. Finance Tracking Janji Iman — perluas komitmen persembahan menjadi proses tracking yang disepakati.

**Catatan:** urutan ini adalah prioritas proyek dari pemilik. Absensi SK sudah memiliki implementasi pada source; Konseling masih placeholder; Finance memiliki pencatatan komitmen persembahan terbatas, bukan transaksi penerimaan kas penuh.

### Phase 3 — Modul lanjutan seluruh SuperApp

Urutan awal yang direkomendasikan, tunduk pada validasi pemilik proses:
1. UAT Manajemen Grup dan perluasan sesuai kebutuhan baru.
2. Event dan BOR.
3. Evaluasi staf.
4. Validasi laporan semester dan definisikan tambahan analitik yang dibutuhkan.
5. Perluasan profil mandiri sesuai kebutuhan pengguna.
6. Naik kelas/perubahan grup.
7. Chat/pesan bila kebutuhan bisnis masih relevan.
8. Perluasan finance, payroll, atau integrasi lain setelah business case disetujui.

### Phase 4 — Operasi, handover, dan continuous improvement

- Production readiness review.
- Data reconciliation dan sign-off.
- Backup/restore drill.
- User training.
- Handover.
- Incident management dan maintenance.
- Quarterly access review dan documentation review.

**Tanggal target 1 Februari 2027 adalah target manajemen untuk kesiapan penghentian FlutterFlow/Xano, bukan jaminan bahwa semua modul di tabel roadmap harus selesai sebelum tanggal tersebut.** Hanya modul yang masuk scope migrasi kritis yang wajib memenuhi cutover gate.

## 9. Cutover gate sebelum menghentikan FlutterFlow dan Xano

Jangan hentikan layanan lama hanya berdasarkan selesainya coding. Persetujuan penghentian harus melewati gate berikut:

- [ ] Semua proses kritis yang disepakati memiliki pengganti di sistem baru.
- [ ] Seluruh kebutuhan data dan lampiran yang termasuk scope telah dimigrasikan.
- [ ] Jumlah record, relasi, status, dan sampel data direkonsiliasi.
- [ ] Hak akses dan pemisahan data telah diuji.
- [ ] Automated test dan regression suite lulus sesuai release gate.
- [ ] BPE, HRD, Finance, dan pemilik proses terkait menyelesaikan UAT.
- [ ] Backup dan restore database serta file privat berhasil dibuktikan.
- [ ] Monitoring, logging, alert, dan incident owner tersedia.
- [ ] Rollback/cutback plan telah diuji atau disimulasikan.
- [ ] Sponsor/pemilik sistem menyetujui cutover dan penghentian langganan.

## 10. Aturan pemeliharaan dokumentasi

Setiap pull request/perubahan rilis harus menjawab:

1. Requirement atau bug apa yang ditangani?
2. Modul dan halaman apa yang terdampak?
3. Apakah tabel, kolom, indeks, constraint atau migrasi berubah?
4. Apakah Server Action, HTTP route, input/output, atau izin berubah?
5. Apakah kalender, notifikasi, file storage, atau ekspor terdampak?
6. Dokumen mana yang diperbarui?
7. Pengujian apa yang dijalankan dan hasil aktualnya?
8. Apa yang belum diuji dan siapa yang perlu memvalidasi?

Ikuti `docs/development/documentation-sync.md`, `scripts/module-docs.json`, dan `templates/module.md`. Jalankan pemeriksaan dokumentasi yang disediakan proyek seperti `npm run check:docs` dan `npm run check:local` sesuai prasyarat di README. Jangan mengklaim command berhasil jika belum dijalankan.

## 11. Definition of Done dokumentasi

Sebuah dokumen dianggap siap jika:

- Tujuan, ruang lingkup, pemilik, dan status jelas.
- Klaim implementasi memiliki rujukan source atau bukti.
- Diagram sesuai dengan proses dan kode yang berlaku.
- Requirement dapat ditelusuri ke test.
- Hasil test membedakan expected dan actual.
- Keputusan terbuka dan asumsi ditandai.
- Tidak mengandung rahasia atau data pribadi.
- Tautan internal valid.
- Tanggal/revisi dan sumber baseline tercatat.
- Pemilik proses meninjau bagian bisnis; pengembang meninjau bagian teknis.

## 12. Daftar keputusan yang masih membutuhkan pemilik proses

Dokumentasi tidak boleh mengarang jawaban untuk hal-hal berikut:

| Area | Keputusan yang perlu dikonfirmasi |
|---|---|
| Absensi SK | Alur calon SK per pasangan dan alur anggota per profil sudah tersedia. Alur mana yang masuk lingkup UAT dan siapa yang mengesahkan hasilnya? |
| Konseling | Siapa dapat mengajukan, menetapkan konselor, melihat catatan, mengubah status, dan menghapus/retensi data? Apa definisi kasus dan persetujuan? |
| Finance Tracking Janji Iman | Apakah tracking mencakup komitmen, realisasi, penerimaan, bukti, verifikasi, rekonsiliasi, dan laporan? Siapa yang berwenang? |
| Group | BPE dan Super Admin mengelola anggota. Super Admin mengelola katalog dan penugasan pengurus. Apakah ada kebutuhan operasional tambahan, misalnya naik kelas per periode? |
| Event/BOR | Apa definisi BOR, proses, dokumen, aktor, dan output resminya? |
| Evaluasi Staf | Apa indikator, bobot, skala rating, periode, reviewer, visibilitas, dan proses keberatan? |
| Observasi | Apakah pemilik memerlukan metrik, filter atau periode tambahan di luar laporan semester per grup yang tersedia? |
| Profil | Biodata dan foto boleh diubah pemilik. Email, kode anggota, VA, dan peran menjadi kewenangan administrasi. Lihat [Profil](modules/profil.md). |
| Chat/pesan | Apakah chat internal masih dibutuhkan atau cukup memakai notifikasi/pesan terintegrasi? |
| Data migration | Data historis mana yang wajib dipindahkan, berapa lama retensi, dan siapa yang mengesahkan rekonsiliasi? |
| Operasi VPS | Apakah resource VPS cukup untuk WordPress dan SuperApp, bagaimana isolasi, backup, monitoring dan recovery? |

---

## Lampiran A. Peta dokumen yang sudah ada pada source rilis

Dokumen berikut ditemukan pada source rilis dan harus dipertahankan sebagai referensi aktif, bukan dibuat ulang tanpa alasan:

- `PETA_MODUL_EUNIKE.md`
- `README.md`
- `AGENTS.md`
- `CHANGELOG.md`
- `docs/project/stack.md`
- `docs/project/roadmap.md`
- `docs/architecture/system.md`
- `docs/architecture/adr-001-preserve-runtime.md`
- `docs/database/README.md`
- `docs/database/data-dictionary.md`
- `docs/database/relationships.md`
- `docs/database/erd.md`
- `docs/database/migrations.md`
- `docs/security/README.md`
- `docs/security/permissions.md`
- `docs/operations/runbook.md`
- `docs/qa/strategy.md`
- `docs/qa/portal-kalender.md`
- `docs/development/documentation-sync.md`
- `docs/product/dependency-map.md`
- `docs/01-project-audit/original-module-inventory.md`
- `docs/01-project-audit/original-database-inventory.md`
- `docs/01-project-audit/final-validation.md`
- `docs/modules/*.md`
- `templates/module.md`
- `scripts/module-docs.json`

Lampiran ini adalah daftar temuan pada ZIP yang diperiksa. Periksa kembali keberadaan dan isi file sebelum mengandalkannya pada rilis berikutnya.

## Lampiran B. Struktur dokumentasi target

Struktur ini adalah target evolusi, bukan instruksi untuk membuat duplikat dokumen yang sudah ada.

```text
docs/
├── MASTER_DOCUMENTATION_BLUEPRINT.md
├── 01-project-management/
├── 02-requirements/
│   ├── processes/
│   └── use-cases/
├── 03-system-design/
│   └── diagrams/
├── 04-ui-ux/
├── 05-development/
├── 06-testing/
│   ├── test-cases/
│   └── uat/
├── 07-deployment/
│   └── diagrams/
├── 08-user-guide/
├── 09-maintenance/
├── modules/
│   └── diagrams/
├── architecture/
├── database/
├── operations/
├── product/
├── project/
├── qa/
├── security/
└── sop/
```

**Aturan migrasi struktur:** gunakan folder dan file yang sudah ada terlebih dahulu. Buat folder target baru hanya ketika ada artefak nyata yang akan dikelola. Jangan memindahkan dokumen aktif secara massal tanpa memperbarui seluruh tautan dan pemeriksaan otomatis.

---

**Dokumen ini adalah blueprint tata kelola dokumentasi.** Ia tidak menyatakan seluruh kebutuhan telah disetujui, semua modul telah dibangun, UAT telah dilakukan, atau sistem siap produksi. Status tersebut harus dibuktikan pada dokumen pemilik masing-masing.
