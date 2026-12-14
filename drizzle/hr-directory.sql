-- Satu baris per akun portal. ID pelaku HR adalah profile.id.
CREATE OR REPLACE VIEW hr_account_directory AS
SELECT p.id, a.id AS account_id, p.user_id, a.email, a.active, a.must_change_password,
  COALESCE(p.full_name,a.name) AS full_name, e.id AS employee_id,
  ARRAY(SELECT upper(pr.role_code) FROM profile_role pr
        WHERE pr.profile_id=p.id AND pr.role_code IN ('superadmin','karyawan','atasan_1','atasan_2','hrd')
        ORDER BY pr.role_code) AS roles
FROM auth_account a JOIN profile p ON p.id=a.profile_id
LEFT JOIN hr_employee e ON e.profile_id=p.id;
