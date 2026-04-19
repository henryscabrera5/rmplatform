// Server-side loader for the documents list. Document rows link to an
// arbitrary entity (property/unit/tenant/lease/...) via a (type, id) pair.
//
// Shared types and pure helpers live in `@/lib/documents-shared` so
// client components can import them without pulling in the server
// Supabase client.

import { createClient } from "@/lib/supabase/server"
import type { DocumentListItem } from "@/lib/documents-shared"

export { formatFileSize, type DocumentListItem } from "@/lib/documents-shared"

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
