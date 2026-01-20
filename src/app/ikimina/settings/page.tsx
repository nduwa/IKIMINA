import { Metadata } from "next"
import IkiminaSettingsClient from "./IkiminaSettingsClient"

export const metadata: Metadata = {
  title: "User Settings - IKIMINA",
  description: "Configure your personal preferences and settings",
}

export default function IkiminaSettingsPage() {
  return <IkiminaSettingsClient />
}
