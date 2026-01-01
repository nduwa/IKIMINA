import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import ContributionsPayoutsClient from "./ContributionsPayoutsClient"

export default async function ContributionsPayoutsPage() {
  const session = await getServerSession(authOptions)

  if (!session || session.user.scope !== "IKIMINA") {
    redirect("/login")
  }

  return <ContributionsPayoutsClient />
}
