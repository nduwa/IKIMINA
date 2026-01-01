import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import PaceDashboardClient from "./PaceDashboardClient"

export default async function PaceDashboard() {
  const session = await getServerSession(authOptions)

  if (!session || session.user.scope !== "PACE") {
    redirect("/login")
  }

  return <PaceDashboardClient />
}
