import Link from "next/link"
import { Button } from "@/components/ui/button"
import { getT } from "@/lib/i18n/server"

export default async function AuthErrorPage() {
  const t = await getT()
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md text-center space-y-4">
        <h1 className="text-2xl font-semibold">{t("auth_error.title")}</h1>
        <p className="text-muted-foreground text-sm">{t("auth_error.body")}</p>
        <Button asChild>
          <Link href="/login">{t("auth_error.cta")}</Link>
        </Button>
      </div>
    </div>
  )
}
