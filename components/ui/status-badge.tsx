import { cn } from "@/lib/utils"
import type { Enums } from "@/lib/database.types"

export type PaymentStatus = Enums<"payment_status">
export type LeaseStatus = Enums<"lease_status">
export type UnitStatus = Enums<"unit_status">
export type MaintenancePriority = Enums<"maintenance_priority">
export type MaintenanceStatus = Enums<"maintenance_status">

const base =
  "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium"

const paymentLabels: Record<PaymentStatus, string> = {
  paid: "Pagado",
  overdue: "Vencido",
  partial: "Parcial",
  pending: "Pendiente",
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={cn(base, {
        "bg-success/10 text-success": status === "paid",
        "bg-destructive/10 text-destructive": status === "overdue",
        "bg-warning/10 text-warning-foreground": status === "partial",
        "bg-muted text-muted-foreground": status === "pending",
      })}
    >
      <span
        className={cn("w-1.5 h-1.5 rounded-full", {
          "bg-success": status === "paid",
          "bg-destructive": status === "overdue",
          "bg-warning": status === "partial",
          "bg-muted-foreground": status === "pending",
        })}
      />
      {paymentLabels[status]}
    </span>
  )
}

const leaseLabels: Record<LeaseStatus, string> = {
  active: "Activo",
  expiring_soon: "Por vencer",
  expired: "Vencido",
  terminated: "Terminado",
}

export function LeaseStatusBadge({ status }: { status: LeaseStatus }) {
  return (
    <span
      className={cn(base, {
        "bg-success/10 text-success": status === "active",
        "bg-warning/10 text-warning-foreground": status === "expiring_soon",
        "bg-destructive/10 text-destructive":
          status === "expired" || status === "terminated",
      })}
    >
      <span
        className={cn("w-1.5 h-1.5 rounded-full", {
          "bg-success": status === "active",
          "bg-warning": status === "expiring_soon",
          "bg-destructive": status === "expired" || status === "terminated",
        })}
      />
      {leaseLabels[status]}
    </span>
  )
}

const unitLabels: Record<UnitStatus, string> = {
  occupied: "Ocupada",
  vacant: "Disponible",
  maintenance: "En mantenimiento",
}

export function UnitStatusBadge({ status }: { status: UnitStatus }) {
  return (
    <span
      className={cn(base, {
        "bg-success/10 text-success": status === "occupied",
        "bg-muted text-muted-foreground": status === "vacant",
        "bg-warning/10 text-warning-foreground": status === "maintenance",
      })}
    >
      <span
        className={cn("w-1.5 h-1.5 rounded-full", {
          "bg-success": status === "occupied",
          "bg-muted-foreground": status === "vacant",
          "bg-warning": status === "maintenance",
        })}
      />
      {unitLabels[status]}
    </span>
  )
}

const priorityLabels: Record<MaintenancePriority, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
  urgent: "Urgente",
}

export function PriorityBadge({ priority }: { priority: MaintenancePriority }) {
  return (
    <span
      className={cn(base, {
        "bg-muted text-muted-foreground": priority === "low",
        "bg-warning/10 text-warning-foreground": priority === "medium",
        "bg-destructive/10 text-destructive": priority === "high",
        "bg-destructive text-destructive-foreground": priority === "urgent",
      })}
    >
      {priorityLabels[priority]}
    </span>
  )
}

const maintenanceLabels: Record<MaintenanceStatus, string> = {
  open: "Abierta",
  in_progress: "En progreso",
  closed: "Cerrada",
}

export function MaintenanceStatusBadge({ status }: { status: MaintenanceStatus }) {
  return (
    <span
      className={cn(base, {
        "bg-warning/10 text-warning-foreground": status === "open",
        "bg-primary/10 text-primary": status === "in_progress",
        "bg-success/10 text-success": status === "closed",
      })}
    >
      {maintenanceLabels[status]}
    </span>
  )
}
