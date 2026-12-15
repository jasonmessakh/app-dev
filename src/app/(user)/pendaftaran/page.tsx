import { RegistrationForm } from "./registration-form";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <RegistrationForm q={await searchParams} />;
}
