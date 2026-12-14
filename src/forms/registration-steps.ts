import type { FormDef } from "./types";

export function registrationSteps(def: FormDef, decision: unknown) {
  if (def.id !== "pendaftaran" ||
      (decision !== "menunda pendaftaran" && decision !== "tidak lanjut pendaftaran")) return def;
  const index = def.sections.findIndex(section => section.fields.some(field => field.name === "keputusan"));
  return index === -1 ? def : { ...def, sections: def.sections.slice(0, index + 1) };
}
