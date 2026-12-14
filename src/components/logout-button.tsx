"use client";

/** Tombol keluar dengan konfirmasi, supaya tidak logout tanpa sengaja. */
export function LogoutButton({ action, className }: { action: () => Promise<void>; className?: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm("Yakin ingin keluar dari akun?")) e.preventDefault(); }}>
      <button className={className}>Keluar</button>
    </form>
  );
}
