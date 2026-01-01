import { Metadata } from "next"
import SettingsClient from "./SettingsClient"

export const metadata: Metadata = {
  title: "Settings - PACE",
  description: "Configure your application settings and preferences",
}

export default function SettingsPage() {
  return <SettingsClient />
}
