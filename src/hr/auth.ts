import { redirect } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { pool } from "./db";
import { ensure, type Actor, type Role } from "./domain";

export async function actorFromSession(session: CurrentUser | null) {
  if (!session?.profileId) return null;
  const { rows } = await pool.query<Actor>(
    "SELECT id, employee_id, full_name, roles, must_change_password FROM hr_account_directory WHERE account_id=$1 AND active",
    [session.id],
  );
  return rows[0] ?? null;
}

export async function requireUser(role?: Role) {
  const user = await actorFromSession(await getCurrentUser());
  ensure(user && user.roles.length, "Akses modul Cuti belum diberikan.");
  ensure(!user.must_change_password, "Ganti kata sandi awal Anda terlebih dahulu.");
  if (role) ensure(user.roles.includes(role), "Anda tidak memiliki akses untuk tindakan ini.");
  ensure(user.employee_id || role === "SUPERADMIN", "Lengkapi data kepegawaian melalui admin.");
  return user;
}

export async function pageUser(role?: Role) {
  const session = await getCurrentUser();
  if (!session) redirect("/login?next=/hr");
  if (session.mustChangePassword) redirect("/password");
  const user = await actorFromSession(session);
  if (!user?.roles.length) redirect("/staf?hr=akses");
  if (!user.employee_id && role !== "SUPERADMIN") {
    if (user.roles.includes("SUPERADMIN")) redirect("/admin/akun");
    redirect("/staf?hr=profil");
  }
  if (role && !user.roles.includes(role)) redirect("/hr");
  return user;
}
