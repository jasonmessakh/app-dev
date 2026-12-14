import { redirect } from "next/navigation";

export default async function StaffHome({ searchParams }: { searchParams: Promise<{ hr?: string }> }) {
  const { hr } = await searchParams;
  redirect(hr === "akses" || hr === "profil" ? `/portal?hr=${hr}` : "/portal");
}
