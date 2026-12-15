import { ParentChoices } from "@/components/sk-parent-choices";
import { familyForm, parentMode } from "@/lib/sk-household";
import { FormRenderer } from "../../../components/form-renderer";
import { loadForm } from "../../../lib/forms-db";
import { submitVisiMisi } from "./actions";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ orang?: string }> }) {
  const mode = parentMode((await searchParams).orang);
  const def = familyForm((await loadForm("visi-misi")).def, mode);
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">{def.title}</h1><p className="mt-2 text-muted">{def.intro}</p></div>
      <ParentChoices path="/visi-misi" mode={mode} />
      <FormRenderer key={mode} def={def} action={submitVisiMisi} hidden={{ orang: mode }} draftKey={`draft-visi-misi-${mode}`} />
    </div>
  );
}
