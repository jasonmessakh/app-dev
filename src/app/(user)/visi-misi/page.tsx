import { FormRenderer } from "../../../components/form-renderer";
import { loadForm } from "../../../lib/forms-db";
import { submitVisiMisi } from "./actions";

export const dynamic = "force-dynamic";

export default async function Page() {
  const { def } = await loadForm("visi-misi");
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">{def.title}</h1><p className="mt-2 text-muted">{def.intro}</p></div>
      <FormRenderer def={def} action={submitVisiMisi} draftKey="draft-visi-misi" />
    </div>
  );
}
