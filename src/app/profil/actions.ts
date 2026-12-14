"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { failure, type Result } from "@/hr/actions/common";
import { ensure } from "@/hr/domain";
import { updateOwnProfile } from "./profile-data";

export async function saveProfile(form: FormData): Promise<Result> {
  try {
    const user = await getCurrentUser();
    ensure(user && !user.mustChangePassword, "Silakan masuk dan selesaikan penggantian sandi.");
    await updateOwnProfile(user.id, form);
    revalidatePath("/profil");
    revalidatePath("/portal");
    return { ok: true, message: "Profil berhasil disimpan." };
  } catch (error) {
    return failure(error);
  }
}
