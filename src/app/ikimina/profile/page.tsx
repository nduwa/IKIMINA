import { Metadata } from "next"
import IkiminaProfileClient from "./IkiminaProfileClient"

export const metadata: Metadata = {
  title: "My Profile - IKIMINA",
  description: "View and manage your IKIMINA profile",
}

export default function IkiminaProfilePage() {
  return <IkiminaProfileClient />
}
