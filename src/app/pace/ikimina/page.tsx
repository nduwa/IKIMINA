import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import IKIMINAManagementClient from "./IKIMINAManagementClient"

export default async function IKIMINAManagementPage() {
  const session = await getServerSession(authOptions)

  if (!session || session.user.scope !== "PACE") {
    redirect("/login")
  }

  return <IKIMINAManagementClient />
}
