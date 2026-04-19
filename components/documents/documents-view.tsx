"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Upload,
  FileText,
  FileCheck,
  Shield,
  Receipt,
  File,
  IdCard,
  Search,
} from "lucide-react"
import { formatDate } from "@/lib/format"
import { formatFileSize, type DocumentListItem } from "@/lib/documents-shared"
import { useLocale, useT } from "@/lib/i18n/LocaleProvider"
import type { TranslationKey } from "@/lib/i18n/dictionaries"
import type { Enums } from "@/lib/database.types"

type DocumentType = Enums<"document_type">

const ALL = "all"

const typeKeyMap: Record<DocumentType, TranslationKey> = {
  lease: "enum.document_type.lease",
  inspection: "enum.document_type.inspection",
  invoice: "enum.document_type.invoice",
  insurance: "enum.document_type.insurance",
  receipt: "enum.document_type.receipt",
  id: "enum.document_type.id",
  other: "enum.document_type.other",
}

const typeIcons: Record<DocumentType, React.ElementType> = {
  lease: FileCheck,
  inspection: FileText,
  invoice: Receipt,
  insurance: Shield,
  receipt: Receipt,
  id: IdCard,
  other: File,
}

const typeColors: Record<DocumentType, string> = {
  lease: "bg-primary/10 text-primary",
  inspection: "bg-warning/10 text-warning-foreground",
  invoice: "bg-success/10 text-success",
  insurance: "bg-destructive/10 text-destructive",
  receipt: "bg-success/10 text-success",
  id: "bg-primary/10 text-primary",
  other: "bg-muted text-muted-foreground",
}

const entityKeyMap: Record<string, TranslationKey> = {
  property: "enum.entity_type.property",
  unit: "enum.entity_type.unit",
  tenant: "enum.entity_type.tenant",
  lease: "enum.entity_type.lease",
}

const TYPE_TILES: (DocumentType | "all")[] = [
  "all",
  "lease",
  "invoice",
  "insurance",
  "other",
]

export function DocumentsView({ documents }: { documents: DocumentListItem[] }) {
  const t = useT()
  const locale = useLocale()
  const localeTag = locale === "es" ? "es-NI" : "en-US"
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState<DocumentType | "all">(ALL)
  const [entityFilter, setEntityFilter] = useState<string>(ALL)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return documents.filter((d) => {
      const matchSearch = !q || d.name.toLowerCase().includes(q)
      const matchType = typeFilter === ALL || d.type === typeFilter
      const matchEntity =
        entityFilter === ALL || d.linked_entity_type === entityFilter
      return matchSearch && matchType && matchEntity
    })
  }, [documents, search, typeFilter, entityFilter])

  const countText =
    documents.length === 1
      ? t("documents.count.one")
      : t("documents.count.other", { count: documents.length })

  const typeLabel = (type: DocumentType) => t(typeKeyMap[type])
  const entityLabel = (ent: string) => {
    const key = entityKeyMap[ent]
    return key ? t(key) : ent
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px]">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {t("documents.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{countText}</p>
        </div>
        <Button size="sm" className="gap-2">
          <Upload className="w-4 h-4" /> {t("documents.upload")}
        </Button>
      </div>

      {/* Type summary tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {TYPE_TILES.map((type) => {
          const count =
            type === "all"
              ? documents.length
              : documents.filter((d) => d.type === type).length
          const Icon = type === "all" ? FileText : typeIcons[type]
          const isActive = typeFilter === type
          const label = type === "all" ? t("documents.tile.all") : typeLabel(type)
          return (
            <button
              key={type}
              onClick={() => setTypeFilter(type)}
              className={`border rounded-xl p-3.5 text-left transition-all ${
                isActive
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <Icon
                className={`w-4 h-4 mb-2 ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              />
              <p className="text-xs text-muted-foreground">{label}</p>
              <p
                className={`text-lg font-semibold mt-0.5 ${
                  isActive ? "text-primary" : "text-foreground"
                }`}
              >
                {count}
              </p>
            </button>
          )
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder={t("documents.search_placeholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="text-sm py-2 px-3 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value={ALL}>{t("documents.filter.all_entities")}</option>
          <option value="property">{t("enum.entity_type.property")}</option>
          <option value="unit">{t("enum.entity_type.unit")}</option>
          <option value="tenant">{t("enum.entity_type.tenant")}</option>
          <option value="lease">{t("enum.entity_type.lease")}</option>
        </select>
      </div>

      {/* File list */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("documents.col.name")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("documents.col.type")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("documents.col.linked_to")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("documents.col.uploaded")}
              </th>
              <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("documents.col.size")}
              </th>
              <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("documents.col.actions")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  {t("documents.empty")}
                </td>
              </tr>
            )}
            {filtered.map((doc) => {
              const Icon = typeIcons[doc.type]
              const iconColor = typeColors[doc.type]
              return (
                <tr key={doc.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconColor}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-medium text-foreground">{doc.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium ${iconColor}`}
                    >
                      {typeLabel(doc.type)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {entityLabel(doc.linked_entity_type)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(doc.uploaded_at, localeTag)}
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    {formatFileSize(doc.size_bytes)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="ghost" className="text-xs h-7 px-2">
                      {t("documents.view")}
                    </Button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border bg-secondary/20 text-xs text-muted-foreground">
            {t("documents.showing", { shown: filtered.length, total: documents.length })}
          </div>
        )}
      </div>
    </div>
  )
}
