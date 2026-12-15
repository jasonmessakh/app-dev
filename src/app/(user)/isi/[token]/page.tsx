import { IndividualForm } from "./individual-form";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <IndividualForm token={(await params).token} />;
}
