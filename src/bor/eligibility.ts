// Both the BOR picker and the session snapshot use the same child identity evidence.
// pg denotes the selected profile_group row. Officers in a child class are eligible as teachers.
export const borChildOrTeacher = `(pg.is_pengurus OR EXISTS (SELECT 1 FROM profile child WHERE child.id=pg.profile_id
  AND (child.is_role_child OR EXISTS (SELECT 1 FROM profile_role r WHERE r.profile_id=child.id AND r.role_code='anak')
    OR EXISTS (SELECT 1 FROM profile_family f WHERE f.profile_id=child.id AND lower(trim(f.family_role_name))='anak'))))`;
