"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { applyCompanions, ReconciliationError } from "@/group-management/companions";
import { requireRole } from "@/lib/auth";

const route = "/admin/group/tipe/rekonsiliasi";
export async function confirmCompanions(data: FormData) {
  const actor = await requireRole(["admin"], route);
  const groupId = String(data.get("groupId") ?? "");
  const query = new URLSearchParams({ groupId });
  if (data.get("confirm") !== "on") {
    query.set("result", "confirm");
    redirect(route + "?" + query);
  }
  try {
    await applyCompanions(actor, groupId, String(data.get("fingerprint") ?? ""));
    query.set("result", "saved");
  } catch (error) {
    if (!(error instanceof ReconciliationError)) throw error;
    query.set("result", "review");
  }
  revalidatePath("/admin/group", "layout");
  redirect(route + "?" + query);
}
