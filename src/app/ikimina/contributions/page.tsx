import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import ContributionsClient from "./ContributionsClient"

export default async function ContributionsPage() {
  const session = await getServerSession(authOptions)

  if (!session || session.user.scope !== "IKIMINA") {
    redirect("/login")
  }

  return <ContributionsClient />
}
