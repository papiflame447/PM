import { createClient } from "@/lib/supabase/server";

export function safePath(prefix: string, filename: string) {
  const ext = filename.split(".").pop() ?? "bin";
  const unique = crypto.randomUUID();
  return `${prefix}/${unique}.${ext}`;
}

export async function uploadFile(bucket: string, path: string, file: File) {
  const supabase = await createClient();
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: false,
    contentType: file.type || undefined
  });
  if (error) throw error;
  return path;
}

export async function createSignedUrl(bucket: string, path: string, expiresIn = 60 * 10) {
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  if (error) throw error;
  return data.signedUrl;
}
