import { Metadata } from "next"
import ModuleActivationClient from "./ModuleActivationClient"

export const metadata: Metadata = {
  title: "Module Activation - PACE Admin",
  description: "Manage module activation for IKIMINA groups",
}

export default function ModuleActivationPage() {
  return <ModuleActivationClient />
}
