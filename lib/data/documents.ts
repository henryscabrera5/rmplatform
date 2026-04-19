// Server-side loader for the documents list. Document rows link to an
// arbitrary entity (property/unit/tenant/lease/...) via a (type, id) pair.

import { createClient } from "@/lib/supabase/server"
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

export async function getDocuments(): Promise<DocumentListItem[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from("documents")
    .select(
      "id, name, type, linked_entity_type, linked_entity_id, storage_path, size_bytes, mime_type, uploaded_at",
    )
    .order("uploaded_at", { ascending: false })

  return (data ?? []).map<DocumentListItem>((d) => ({
    id: d.id,
    name: d.name,
    type: d.type,
    linked_entity_type: d.linked_entity_type,
    linked_entity_id: d.linked_entity_id,
    storage_path: d.storage_path,
    size_bytes: d.size_bytes ? Number(d.size_bytes) : null,
    mime_type: d.mime_type,
    uploaded_at: d.uploaded_at,
  }))
}

export function formatFileSize(bytes: number | null): string {
  if (!bytes) return "—"
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  const mb = kb / 1024
  if (mb < 1024) return `${mb.toFixed(1)} MB`
  return `${(mb / 1024).toFixed(1)} GB`
}
