import { invoke } from '@tauri-apps/api/core'
import type { Session } from '@supabase/supabase-js'

export interface SyncSummary {
  pushed: number
  pulled: number
  conflicts: number
}

export async function runSync(): Promise<SyncSummary> {
  return invoke<SyncSummary>('run_sync')
}

export function shouldAutoSync(session: Session | null, online: boolean): boolean {
  return session !== null && online
}
