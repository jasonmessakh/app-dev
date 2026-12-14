-- Keep the inventory stable until both the data conversion and constraints commit.
LOCK TABLE "profile_group" IN SHARE ROW EXCLUSIVE MODE;
--> statement-breakpoint
CREATE TEMP TABLE eunike_0002_group_status ON COMMIT DROP AS
SELECT status AS original, CASE lower(trim(status))
    WHEN 'approved' THEN 'Aktif' WHEN 'active' THEN 'Aktif' WHEN 'aktif' THEN 'Aktif'
    WHEN 'cuti' THEN 'Cuti' WHEN 'lulus' THEN 'Lulus'
    WHEN 'non active' THEN 'Nonaktif' WHEN 'non-active' THEN 'Nonaktif'
    WHEN 'non_active' THEN 'Nonaktif' WHEN 'nonactive' THEN 'Nonaktif'
    WHEN 'inactive' THEN 'Nonaktif' WHEN 'nonaktif' THEN 'Nonaktif'
  END AS canonical, count(*) AS total
FROM profile_group GROUP BY status;
--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM eunike_0002_group_status WHERE canonical IS NULL) THEN
    RAISE EXCEPTION 'Status profile_group kosong atau belum dipetakan. Jalankan npm run db:check, periksa keanggotaan terkait, lalu ulangi migrasi setelah rekonsiliasi.';
  END IF;
END $$;
--> statement-breakpoint
UPDATE profile_group p SET status=m.canonical
FROM eunike_0002_group_status m WHERE p.status=m.original AND p.status<>m.canonical;
--> statement-breakpoint
ALTER TABLE "profile_group" ALTER COLUMN "status" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "profile_group" ADD CONSTRAINT "profile_group_status_ok" CHECK ("profile_group"."status" IN ('Aktif', 'Cuti', 'Lulus', 'Nonaktif'));
