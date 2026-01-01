import { Metadata } from "next"
import ProfileClient from "./ProfileClient"

export const metadata: Metadata = {
  title: "My Profile - PACE",
  description: "View and manage your user profile",
}

export default function ProfilePage() {
  return <ProfileClient />
}
