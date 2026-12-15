import { ReRegistrationForm } from "./registration-form";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <ReRegistrationForm token={(await params).token} />;
}
