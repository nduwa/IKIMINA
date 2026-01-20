import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import ReportsClient from "./ReportsClient"

export default async function ReportsPage() {
  const session = await getServerSession(authOptions)

  if (!session || session.user.scope !== "IKIMINA") {
    redirect("/login")
  }

  return <ReportsClient />
}
