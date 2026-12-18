import { createClient } from "@supabase/supabase-js";
import { guest, switchDB } from "./db";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloud =
  typeof window !== "undefined" && url && key
    ? createClient(url, key, {
        auth: { flowType: "pkce", storage: sessionStorage },
      })
    : null;
export function watchAuth() {
  return cloud?.auth.onAuthStateChange((event, session) => {
    switchDB(session?.user.id ?? guest);
    if (event === "PASSWORD_RECOVERY") location.hash = "profile/reset";
  }).data.subscription;
}
