"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import { showSuccess, showError } from "@/lib/toast"

interface IkiminaPayment {
  id: string
  amount: number
  paymentMethod: "MONTHLY" | "ANNUAL"
  status: "PENDING" | "PAID" | "OVERDUE"
  paidAt: string | null
  nextPaymentAt: string | null
  createdAt: string
  ikimina: {
    id: string
    name: string
    phone: string
  }
}

interface Ikimina {
  id: string
  name: string
  phone: string
  isActive: boolean
  createdAt: string
  payments: IkiminaPayment[]
}

export default function IkiminaPaymentsPage() {
  const { data: session, status } = useSession()
  const [loading, setLoading] = useState(true)
  const [ikiminas, setIkiminas] = useState<Ikimina[]>([])
  const [payments, setPayments] = useState<IkiminaPayment[]>([])
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "PAID" | "OVERDUE">("ALL")
  const [showRecordModal, setShowRecordModal] = useState(false)
  const [selectedIkimina, setSelectedIkimina] = useState("")
  const [paymentAmount, setPaymentAmount] = useState<number>(0)
  const [paymentMethod, setPaymentMethod] = useState<"MONTHLY" | "ANNUAL">("MONTHLY")

  useEffect(() => {
    if (status === "authenticated") {
      fetchData()
    }
  }, [status])

  const fetchData = async () => {
    try {
      setLoading(true)
      
      // Fetch all IKIMINAs with their payment info
      const ikiminaRes = await fetch("/api/ikimina")
      if (ikiminaRes.ok) {
        const data = await ikiminaRes.json()
        setIkiminas(data)
      }

      // Fetch all payments
      const paymentsRes = await fetch("/api/ikimina-payments")
      if (paymentsRes.ok) {
        const data = await paymentsRes.json()
        setPayments(data)
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleRecordPayment = async () => {
    try {
      if (!selectedIkimina || paymentAmount <= 0) {
        showError("Please select an IKIMINA and enter a valid amount")
        return
      }

      setLoading(true)

      const response = await fetch("/api/ikimina-payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ikiminaId: selectedIkimina,
          amount: paymentAmount,
          paymentMethod,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to record payment")
      }

      showSuccess("Payment recorded successfully")
      setShowRecordModal(false)
      setSelectedIkimina("")
      setPaymentAmount(0)
      setPaymentMethod("MONTHLY")
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PAID":
        return "bg-green-100 text-green-800"
      case "PENDING":
        return "bg-yellow-100 text-yellow-800"
      case "OVERDUE":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const filteredPayments = payments.filter(p => {
    if (filter === "ALL") return true
    return p.status === filter
  })

  // Calculate summary stats
  const totalPaid = payments.filter(p => p.status === "PAID").reduce((sum, p) => sum + p.amount, 0)
  const totalPending = payments.filter(p => p.status === "PENDING").reduce((sum, p) => sum + p.amount, 0)
  const totalOverdue = payments.filter(p => p.status === "OVERDUE").reduce((sum, p) => sum + p.amount, 0)

  if (status === "loading" || loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            IKIMINA Payments
          </h1>
          <p className="text-gray-600 mt-1">Track and manage IKIMINA subscription payments</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-lg p-4 border-l-4 border-blue-500">
            <div className="text-sm font-medium text-gray-500">Total IKIMINAs</div>
            <div className="text-2xl font-bold text-gray-900">{ikiminas.length}</div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-4 border-l-4 border-green-500">
            <div className="text-sm font-medium text-gray-500">Total Paid</div>
            <div className="text-2xl font-bold text-green-600">{totalPaid.toLocaleString()} RWF</div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-4 border-l-4 border-yellow-500">
            <div className="text-sm font-medium text-gray-500">Pending</div>
            <div className="text-2xl font-bold text-yellow-600">{totalPending.toLocaleString()} RWF</div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-4 border-l-4 border-red-500">
            <div className="text-sm font-medium text-gray-500">Overdue</div>
            <div className="text-2xl font-bold text-red-600">{totalOverdue.toLocaleString()} RWF</div>
          </div>
        </div>

        {/* Actions Bar */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-2">
            {["ALL", "PENDING", "PAID", "OVERDUE"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f as any)}
                className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                  filter === f
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowRecordModal(true)}
            className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium rounded-lg hover:from-indigo-700 hover:to-purple-700 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Record Payment
          </button>
        </div>

        {/* Payments Table */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">IKIMINA</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Phone</th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Method</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Paid At</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Next Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                      No payments found
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">
                        {payment.ikimina?.name || "Unknown"}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {payment.ikimina?.phone || "-"}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-indigo-700">
                        {payment.amount.toLocaleString()} RWF
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          payment.paymentMethod === "ANNUAL" 
                            ? "bg-purple-100 text-purple-800" 
                            : "bg-blue-100 text-blue-800"
                        }`}>
                          {payment.paymentMethod}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${getStatusColor(payment.status)}`}>
                          {payment.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-gray-600">
                        {payment.paidAt ? new Date(payment.paidAt).toLocaleDateString() : "-"}
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-gray-600">
                        {payment.nextPaymentAt ? new Date(payment.nextPaymentAt).toLocaleDateString() : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Record Payment Modal */}
        {showRecordModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Record Payment</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">IKIMINA</label>
                  <select
                    value={selectedIkimina}
                    onChange={(e) => setSelectedIkimina(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Select IKIMINA</option>
                    {ikiminas.map((ikimina) => (
                      <option key={ikimina.id} value={ikimina.id}>
                        {ikimina.name} ({ikimina.phone})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount (RWF)</label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter amount"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        checked={paymentMethod === "MONTHLY"}
                        onChange={() => setPaymentMethod("MONTHLY")}
                        className="text-indigo-600"
                      />
                      <span>Monthly</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        checked={paymentMethod === "ANNUAL"}
                        onChange={() => setPaymentMethod("ANNUAL")}
                        className="text-indigo-600"
                      />
                      <span>Annual</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowRecordModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRecordPayment}
                  disabled={loading}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium rounded-lg hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Record Payment"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
