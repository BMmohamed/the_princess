import { createClient } from "@/lib/supabase/server";
import { SETTINGS_SELECT, toSettings } from "@/lib/catalog/server";
import { SettingsForm } from "@/components/admin/SettingsForm";

export default async function AdminSettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("store_settings").select(`${SETTINGS_SELECT}, hero_image_path`).eq("id", 1).single();
  if (!data) return null;
  return <SettingsForm initial={{ ...toSettings(data), hero_image_path: (data as { hero_image_path: string | null }).hero_image_path }} />;
}
