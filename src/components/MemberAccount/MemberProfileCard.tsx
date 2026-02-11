interface MemberProfile {
  id: string
  fullName: string
  email: string | null
  phone: string
  nid: string | null
  pid: string | null
  address: string | null
  isActive: boolean
  joinedAt: string
  ikiminaName: string
}

interface MemberProfileCardProps {
  memberProfile: MemberProfile | null
}

export default function MemberProfileCard({ memberProfile }: MemberProfileCardProps) {
  if (!memberProfile) return null

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-200">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-gray-900">Member Information</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600 mb-1">Full Name</p>
          <p className="text-gray-900 font-semibold">{memberProfile.fullName}</p>
        </div>
        <div className="p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600 mb-1">Phone Number</p>
          <p className="text-gray-900 font-semibold">{memberProfile.phone}</p>
        </div>
        {memberProfile.email && (
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Email</p>
            <p className="text-gray-900 font-semibold">{memberProfile.email}</p>
          </div>
        )}
        {memberProfile.nid && (
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">National ID</p>
            <p className="text-gray-900 font-semibold">{memberProfile.nid}</p>
          </div>
        )}
        {memberProfile.address && (
          <div className="p-4 bg-gray-50 rounded-lg md:col-span-2">
            <p className="text-sm text-gray-600 mb-1">Address</p>
            <p className="text-gray-900 font-semibold">{memberProfile.address}</p>
          </div>
        )}
        <div className="p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600 mb-1">Member Since</p>
          <p className="text-gray-900 font-semibold">{new Date(memberProfile.joinedAt).toLocaleDateString()}</p>
        </div>
        <div className="p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600 mb-1">Status</p>
          <span className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold ${memberProfile.isActive
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
            }`}>
            {memberProfile.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>
    </div>
  )
}
