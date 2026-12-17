import { createClient } from "./client";

export { IMAGE_BUCKET } from "./storage-bucket";
import { IMAGE_BUCKET } from "./storage-bucket";

/** Uploads a WebP blob to the public bucket (admin-only by Storage RLS) and returns its public URL and path. */
export async function uploadWebp(blob: Blob, folder: string): Promise<{ url: string; path: string }> {
  const supabase = createClient();
  const path = `${folder}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, blob, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export async function removeObjects(paths: string[]) {
  if (paths.length === 0) return;
  await createClient().storage.from(IMAGE_BUCKET).remove(paths);
}
