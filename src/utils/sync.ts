import { invoke } from '@tauri-apps/api/core'
import type { Session } from '@supabase/supabase-js'

import { loadWorkspaceTree } from '@/stores/workspace-store'

export interface SyncSummary {
  pushed: number
  pulled: number
  conflicts: number
  deleted: number
}

export async function runSync(): Promise<SyncSummary> {
  const summary = await invoke<SyncSummary>('run_sync')
  await loadWorkspaceTree()
  return summary
}

export function shouldAutoSync(session: Session | null, online: boolean): boolean {
  return session !== null && online
}
