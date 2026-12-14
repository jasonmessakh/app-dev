-- Keep role codes and all existing profile assignments; only their catalogue group and label change.
INSERT INTO "role" (code, nama, kelompok, modul)
VALUES ('admin_bpe', 'Admin BPE', 'admin', 'sk'), ('hrd', 'Admin HRD', 'admin', 'hr')
ON CONFLICT (code) DO UPDATE SET nama = EXCLUDED.nama, kelompok = EXCLUDED.kelompok;
