import { Metadata } from "next"
import MemberManagementClient from "./MemberManagementClient"

export const metadata: Metadata = {
  title: "Member Management - IKIMINA",
  description: "Manage IKIMINA members and their shares",
}

export default function MemberManagementPage() {
  return <MemberManagementClient />
}
