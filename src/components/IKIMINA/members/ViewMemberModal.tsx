"use client"

import { MemberRole } from "@/lib/permissions"

interface Share {
  id: string
  shareNumber: number
  isActive: boolean
  isPaid: boolean
}

interface Member {
  id: string
  fullName: string
  email: string | null
  phone: string
  nid: string | null
  pid: string | null
  address: string | null
  role: MemberRole
  isActive: boolean
  isSuspended: boolean
  joinedAt: string
  ikimina: {
    id: string
    name: string
    location: string
  }
  shares: Share[]
  _count: {
    loans: number
    penalties: number
  }
}

interface ViewMemberModalProps {
  showModal: boolean
  onClose: () => void
  member: Member | null
}

export default function ViewMemberModal({
  showModal,
  onClose,
  member,
}: ViewMemberModalProps) {
  if (!showModal || !member) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <h3 className="text-xl font-semibold text-gray-900">Member Details</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <div className="text-gray-900">{member.fullName}</div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <div className="text-gray-900">{member.phone}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="text-gray-900">{member.email || "Not provided"}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  National ID
                </label>
                <div className="text-gray-900">{member.nid || "Not provided"}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Passport ID
                </label>
                <div className="text-gray-900">{member.pid || "Not provided"}</div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <div className="text-gray-900">{member.address || "Not provided"}</div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <span
                className={`inline-block px-3 py-1 text-sm font-semibold rounded-full ${
                  member.isActive
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {member.isActive ? "Active" : "Inactive"}
              </span>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Shares</label>
              <div className="flex flex-wrap gap-2">
                {member.shares.map((share) => (
                  <span
                    key={share.id}
                    className={`px-3 py-1 text-sm rounded-lg ${
                      share.isActive
                        ? "bg-blue-100 text-blue-800"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    Share #{share.shareNumber}
                    {share.isPaid && " ✓"}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Total Loans
                </label>
                <div className="text-2xl font-bold text-gray-900">
                  {member._count.loans}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Penalties
                </label>
                <div className="text-2xl font-bold text-gray-900">
                  {member._count.penalties}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Joined
                </label>
                <div className="text-sm text-gray-900">
                  {new Date(member.joinedAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
