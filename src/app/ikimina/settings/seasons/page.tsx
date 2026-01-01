import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import SeasonManagementClient from "./SeasonManagementClient"

export default async function SeasonManagementPage() {
    const session = await getServerSession(authOptions)

    if (!session) {
        redirect("/login")
    }

    if (session.user.scope !== "IKIMINA") {
        redirect("/pace/dashboard")
    }

    return <SeasonManagementClient />
}
