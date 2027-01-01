import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

function required(name: string, value: string | undefined) {
  if (!value) throw new Error('Missing server configuration: ' + name);
  return value;
}

export async function createServerComponentClient() {
  const cookieStore = await cookies();
  return createServerClient(
    required('Supabase URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
    required('Supabase public key', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(values) {
          try {
            values.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Server Components cannot write cookies. The proxy refreshes them.
          }
        },
      },
    }
  );
}

let admin: SupabaseClient | undefined;
export function getSupabaseAdmin(): SupabaseClient {
  if (!admin) {
    admin = createClient(
      required('Supabase URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
      required('Supabase service role key', process.env.SUPABASE_SERVICE_ROLE_KEY),
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
    );
  }
  return admin;
}
