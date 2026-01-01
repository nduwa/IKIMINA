import { getServerSession } from "next-auth/next"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"

export default async function HomePage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect("/login")
  }

  // Redirect based on user scope
  if (session.user.scope === "PACE") {
    redirect("/pace/dashboard")
  } else {
    redirect("/ikimina/dashboard")
  }
}
