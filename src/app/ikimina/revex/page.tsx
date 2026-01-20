import { Metadata } from "next"
import RevexClient from "./RevexClient"

export const metadata: Metadata = {
  title: "Revex - Revenue & Expenses | IKIMINA PACE",
  description: "Record and manage revenue and expenses",
}

export default function RevexPage() {
  return <RevexClient />
}
