import Link from "next/link";
import { MobileShell, requireMobileUser } from "@/components/mobile-shell";
import { actorFromSession } from "@/hr/auth";
import { hasHrPortalAccess } from "@/hr/domain";
import { pool } from "@/hr/db";
import { portalDestination } from "@/lib/portal-roles";

export const metadata = { title: "Pengumuman · Yayasan Eunike" };
const path = "/portal/pengumuman";
const perPage = 20;
const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" });

export default async function Announcements({ searchParams }: { searchParams: Promise<{page?:string}> }) {
  const user = await requireMobileUser(path);
  const raw = (await searchParams).page ?? "1";
  const page = /^[1-9]\d{0,5}$/.test(raw) ? Number(raw) : 1;
  const hr = hasHrPortalAccess(await actorFromSession(user));
  const {rows} = await pool.query<{id:string;message:string;link:string|null;created_at:Date}>(`
    SELECT n.id,n.message,n.link,n.created_at FROM notification n
    JOIN profile p ON p.user_id=n.user_id
    WHERE p.id=$1 AND (n.modul<>'hr' OR $2::boolean)
      AND NOT EXISTS (SELECT 1 FROM profile other WHERE other.user_id=p.user_id AND other.id<>p.id)
    ORDER BY n.created_at DESC NULLS LAST,n.id DESC LIMIT $3 OFFSET $4`,
    [user.profileId,hr,perPage+1,(page-1)*perPage]);
  return <MobileShell active="pengumuman">
    <h1 className="mb-3 text-3xl">Pengumuman</h1>
    {rows.length ? <ul className="grid gap-3">{rows.slice(0,perPage).map(item => {
      const href = item.link && portalDestination("member",item.link) === item.link ? item.link : null;
      return <li key={item.id} className="card grid gap-2">
        {item.created_at && <time dateTime={item.created_at.toISOString()} className="text-xs text-gray-600">{dateFormat.format(item.created_at)} WIB</time>}
        <p className="break-words">{item.message}</p>
        {href && <Link href={href} className="font-bold underline">Lihat rincian</Link>}
      </li>;
    })}</ul> : <p className="card">{page === 1 ? "Belum ada pengumuman untuk Anda." : "Tidak ada pengumuman di halaman ini."}</p>}
    {(page>1 || rows.length>perPage) && <nav aria-label="Halaman pengumuman" className="mt-4 flex justify-between gap-3">
      {page>1 && <Link className="btn-outline" href={path+"?page="+(page-1)}>Sebelumnya</Link>}
      {rows.length>perPage && <Link className="btn-outline ml-auto" href={path+"?page="+(page+1)}>Berikutnya</Link>}
    </nav>}
  </MobileShell>;
}
