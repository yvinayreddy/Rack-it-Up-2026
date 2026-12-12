/**
 * Storage adapter.
 *
 * Development uses the local filesystem (`./uploads`) so the app runs without
 * cloud credentials. Production should switch to S3-compatible object storage
 * by setting the S3_* variables - the call sites in the API routes stay the
 * same either way.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { env, isStorageConfigured } from "@/lib/env";

const LOCAL_ROOT = path.join(process.cwd(), "uploads");

export type StorageBackend = "local" | "s3";

export function storageBackend(): StorageBackend {
  return isStorageConfigured ? "s3" : "local";
}

function localPath(key: string) {
  const safeKey = key.replace(/\\/g, "/").replace(/\.\./g, "");
  return path.join(LOCAL_ROOT, safeKey);
}

export async function putObject(key: string, body: Buffer | Uint8Array): Promise<void> {
  if (isStorageConfigured) {
    throw new Error(
      "S3 storage is configured but src/lib/storage/s3.ts is not implemented yet. " +
        "Either implement it or unset S3_BUCKET to keep using local storage.",
    );
  }

  const target = localPath(key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, body);
}

export async function getObject(key: string): Promise<Buffer> {
  if (isStorageConfigured) {
    throw new Error("S3 storage is configured but src/lib/storage/s3.ts is not implemented yet.");
  }
  return readFile(localPath(key));
}

export async function deleteObject(key: string): Promise<void> {
  if (isStorageConfigured) {
    throw new Error("S3 storage is configured but src/lib/storage/s3.ts is not implemented yet.");
  }
  await rm(localPath(key), { force: true });
}

/**
 * Upload target for the browser. Local storage has no signed URLs, so the
 * client uploads through our own API route instead.
 */
export async function createUploadUrl(key: string): Promise<{ url: string; method: "PUT" }> {
  void key;
  void env;
  return { url: "/api/uploads", method: "PUT" };
}
