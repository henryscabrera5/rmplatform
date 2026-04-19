import { AppShell } from "@/components/layout/app-shell"
import { ExpensesView } from "@/components/expenses/expenses-view"
import { getExpenses } from "@/lib/data/expenses"
import { getUnreadCount } from "@/lib/data/inbox"
import { getCurrentOwner } from "@/lib/data/owner"

export default async function ExpensesPage() {
  const [expenses, unreadCount, owner] = await Promise.all([
    getExpenses(),
    getUnreadCount(),
    getCurrentOwner(),
  ])

  const topbarOwner = owner
    ? { full_name: owner.full_name, role: owner.role, email: owner.email }
    : null

  return (
    <AppShell owner={topbarOwner} unreadCount={unreadCount}>
      <ExpensesView expenses={expenses} />
    </AppShell>
  )
}
