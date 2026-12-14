"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { BorError, borMessage, changeBorClass, createBorClass, type ClassChange } from "@/bor/service";

export async function editBor(_: {message:string;ok:boolean}, data:FormData) {
  const actor = await requireRole(["admin"],"/admin/bor");
  const field = (key:string) => String(data.get(key) ?? "");
  const action = field("action"), classId = field("classId");
  let created: string | undefined;
  try {
    if (action==="create") created = await createBorClass(actor,field("requestId"),field("name"));
    else {
      let change: ClassChange;
      switch (action) {
        case "rename": change = {action,name:field("name"),previous:field("previous")}; break;
        case "archive": case "restore": change = {action}; break;
        case "addMember": case "removeMember": case "addOfficer": case "removeOfficer":
          change={action,targetId:field("targetId")}; break;
        default: throw new BorError("Tindakan tidak dikenal.");
      }
      await changeBorClass(actor,classId,change);
    }
  } catch(error) {
    return {message:borMessage(error),ok:false};
  }
  revalidatePath("/admin/bor","layout");
  revalidatePath("/portal/bor","layout");
  revalidatePath("/portal");
  if (created) redirect("/admin/bor/"+created);
  return {message:"Perubahan tersimpan.",ok:true};
}
