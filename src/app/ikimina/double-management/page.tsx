import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import DoubleManagementClient from "./DoubleManagementClient"

export default async function DoubleManagementPage() {
  const session = await getServerSession(authOptions)

  if (!session || session.user.scope !== "IKIMINA") {
    redirect("/login")
  }

  return <DoubleManagementClient />
}
