-- Jalankan SEBELUM unique index Tahap 1b. Semua query harus kosong.
-- profile_family dobel
SELECT profile_id, family_id, count(*) FROM profile_family GROUP BY 1,2 HAVING count(*) > 1;
-- profile_group dobel
SELECT profile_id, group_id, count(*) FROM profile_group GROUP BY 1,2 HAVING count(*) > 1;
-- persembahan dobel per periode
SELECT profile_id, periode, count(*) FROM persembahan GROUP BY 1,2 HAVING count(*) > 1;
-- email user dobel (beda huruf besar/kecil)
SELECT lower(email), count(*) FROM "user" WHERE email IS NOT NULL GROUP BY 1 HAVING count(*) > 1;
-- satu user punya lebih dari satu profile
SELECT user_id, count(*) FROM profile WHERE user_id IS NOT NULL GROUP BY 1 HAVING count(*) > 1;
