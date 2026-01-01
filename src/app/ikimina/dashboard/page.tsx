import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import IkiminaDashboardClient from "./IkiminaDashboardClient"

export default async function IkiminaDashboard() {
  const session = await getServerSession(authOptions)

  if (!session || session.user.scope !== "IKIMINA") {
    redirect("/login")
  }

  return <IkiminaDashboardClient />
}
