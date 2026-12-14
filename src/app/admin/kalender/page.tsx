import { CalendarView } from "@/calendar/calendar-view";
import { calendarUser } from "@/calendar/events";
import type { CalendarParams } from "@/calendar/domain";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kalender administrasi · Yayasan Eunike" };

export default async function Page({ searchParams }: { searchParams: Promise<CalendarParams> }) {
  const user = await calendarUser("admin");
  return <CalendarView user={user} mode="admin" params={await searchParams} />;
}
