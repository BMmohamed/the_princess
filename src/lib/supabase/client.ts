import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

/** Browser client (admin sign-in / sign-out). */
export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}
