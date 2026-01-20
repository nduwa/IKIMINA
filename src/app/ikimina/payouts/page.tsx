import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import PayoutsClient from "./PayoutsClient"

export default async function PayoutsPage() {
  const session = await getServerSession(authOptions)

  if (!session || session.user.scope !== "IKIMINA") {
    redirect("/login")
  }

  return <PayoutsClient />
}
