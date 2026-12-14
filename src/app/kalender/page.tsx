import { MobileShell } from "@/components/mobile-shell";
import { CalendarView } from "@/calendar/calendar-view";
import { calendarUser } from "@/calendar/events";
import type { CalendarParams } from "@/calendar/domain";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kalender · Yayasan Eunike" };

export default async function Page({ searchParams }: { searchParams: Promise<CalendarParams> }) {
  const user = await calendarUser("personal");
  return <MobileShell active="kalender"><CalendarView user={user} mode="personal" params={await searchParams} /></MobileShell>;
}
