import { Metadata } from "next"
import SharesManagementClient from "./SharesManagementClient"

export const metadata: Metadata = {
  title: "Shares Management - IKIMINA Settings",
  description: "Manage IKIMINA shares",
}

export default async function SharesManagementPage() {
  return <SharesManagementClient />
}
