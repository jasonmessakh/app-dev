import { mkdir, open, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

function proofPath(key: string) {
  if (!/^[a-f0-9-]{36}$/.test(key)) throw new Error("Kunci lampiran tidak valid.");
  return path.join(process.env.HR_PROOF_DIR ?? "/app/hr-private", key);
}

export async function writeProof(bytes: Buffer) {
  const key = randomUUID();
  const file = proofPath(key);
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const handle = await open(file, "wx", 0o600);
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } catch (error) {
    await unlink(file);
    throw error;
  } finally {
    await handle.close();
  }
  return key;
}

export const readProof = (key: string) => readFile(proofPath(key));
export const removeProof = (key: string) => unlink(proofPath(key));
