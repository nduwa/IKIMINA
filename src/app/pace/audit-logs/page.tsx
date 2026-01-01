import { Metadata } from "next"
import AuditLogsClient from "./AuditLogsClient"

export const metadata: Metadata = {
  title: "Audit Logs - PACE Admin",
  description: "View system audit logs and activity history",
}

export default function AuditLogsPage() {
  return <AuditLogsClient />
}
