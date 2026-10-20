import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export const DONO = "fausto.moreira@gmail.com";
// Quem pode usar o app. Cada um só vê os próprios dados (RLS por user_id).
// Só o dono manda os originais para o Google Drive; os outros guardam o original no próprio iPhone.
export const CONTAS = [DONO, "guimaga@gmail.com", "guimaga@icloud.com"];
export const usaDrive = (email) => (email || "").toLowerCase() === DONO;
