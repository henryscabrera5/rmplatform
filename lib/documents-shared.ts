// Shared document types + pure helpers that are safe to import from
// client components. Keep this file free of any `next/headers` /
// `@supabase/ssr` imports so the server client doesn't get bundled into
// the browser chunk.

import type { Enums } from "@/lib/database.types"

export type DocumentListItem = {
  id: string
  name: string
  type: Enums<"document_type">
  linked_entity_type: string
  linked_entity_id: string
  storage_path: string
  size_bytes: number | null
  mime_type: string | null
  uploaded_at: string
}

export function formatFileSize(bytes: number | null): string {
  if (!bytes) return "—"
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  const mb = kb / 1024
  if (mb < 1024) return `${mb.toFixed(1)} MB`
  return `${(mb / 1024).toFixed(1)} GB`
}
