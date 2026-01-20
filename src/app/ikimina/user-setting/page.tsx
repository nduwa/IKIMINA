import { Metadata } from "next"
import UserSettingClient from "./UserSettingClient"

export const metadata: Metadata = {
  title: "User Settings - IKIMINA",
  description: "Configure your personal preferences and settings",
}

export default function UserSettingPage() {
  return <UserSettingClient />
}
