// src/config/supabase.ts
// ─────────────────────────────────────────────────────────────
//  Supabase client — two flavours:
//    • anonClient  → respects Row Level Security (use for normal ops)
//    • adminClient → service-role key, bypasses RLS (use only in
//                    server-side admin operations)
// ─────────────────────────────────────────────────────────────

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import logger from '../utils/logger';

dotenv.config();

// ── Validate env vars early ───────────────────────────────────

const SUPABASE_URL            = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY       = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

logger.debug('🔧 [Supabase Config] Validating environment variables...');

if (!SUPABASE_URL) {
  logger.error('❌ [Supabase Config] SUPABASE_URL is not set');
  process.exit(1);
}

if (!SUPABASE_ANON_KEY) {
  logger.error('❌ [Supabase Config] SUPABASE_ANON_KEY is not set');
  process.exit(1);
}

if (!SUPABASE_SERVICE_ROLE_KEY) {
  logger.error('❌ [Supabase Config] SUPABASE_SERVICE_ROLE_KEY is not set');
  process.exit(1);
}

logger.debug(`🔧 [Supabase Config] URL: ${SUPABASE_URL}`);
logger.debug('🔧 [Supabase Config] Anon key: [REDACTED]');
logger.debug('🔧 [Supabase Config] Service role key: [REDACTED]');

// ── Anon client (honours RLS) ─────────────────────────────────

export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: false, // server-side: no session persistence
    },
  },
);

logger.info('✅ [Supabase Config] Anon client initialised');

// ── Admin client (bypasses RLS) ───────────────────────────────

export const supabaseAdmin: SupabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  },
);

logger.info('✅ [Supabase Config] Admin client initialised');

// ── Health-check helper ───────────────────────────────────────

export async function checkSupabaseConnection(): Promise<boolean> {
  logger.debug('🔍 [Supabase Config] Running connection health check...');
  try {
    const { error } = await supabaseAdmin.from('users').select('id').limit(1);
    if (error) {
      logger.error('❌ [Supabase Config] Health check failed:', { error: error.message });
      return false;
    }
    logger.info('✅ [Supabase Config] Connection healthy — DB responding');
    return true;
  } catch (err) {
    logger.error('❌ [Supabase Config] Health check threw exception:', { err });
    return false;
  }
}
