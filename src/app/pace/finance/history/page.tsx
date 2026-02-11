"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/DashboardLayout"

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

export default function PaymentHistoryPage() {
  const { data: session, status } = useSession()
  const [loading, setLoading] = useState(true)
  const [payments, setPayments] = useState<IkiminaPayment[]>([])
  const [selectedIkimina, setSelectedIkimina] = useState("")
  const [ikiminas, setIkiminas] = useState<{ id: string; name: string }[]>([])
  const [dateRange, setDateRange] = useState<"ALL" | "MONTH" | "QUARTER" | "YEAR">("ALL")

  useEffect(() => {
    if (status === "authenticated") {
      fetchData()
    }
  }, [status])

  const fetchData = async () => {
    try {
      setLoading(true)
      
      const [paymentsRes, ikiminasRes] = await Promise.all([
        fetch("/api/ikimina-payments"),
        fetch("/api/ikimina"),
      ])
      
      if (paymentsRes.ok) {
        const data = await paymentsRes.json()
        setPayments(data)
      }

      if (ikiminasRes.ok) {
        const data = await ikiminasRes.json()
        setIkiminas(data.map((i: any) => ({ id: i.id, name: i.name })))
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setLoading(false)
    }
  }

  const getFilteredPayments = () => {
    let filtered = [...payments]
    
    // Filter by IKIMINA
    if (selectedIkimina) {
      filtered = filtered.filter(p => p.ikimina?.id === selectedIkimina)
    }
    
    // Filter by date range
    const now = new Date()
    if (dateRange === "MONTH") {
      const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
      filtered = filtered.filter(p => p.paidAt && new Date(p.paidAt) >= monthAgo)
    } else if (dateRange === "QUARTER") {
      const quarterAgo = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate())
      filtered = filtered.filter(p => p.paidAt && new Date(p.paidAt) >= quarterAgo)
    } else if (dateRange === "YEAR") {
      const yearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())
      filtered = filtered.filter(p => p.paidAt && new Date(p.paidAt) >= yearAgo)
    }
    
    return filtered.sort((a, b) => 
      new Date(b.paidAt || b.createdAt).getTime() - new Date(a.paidAt || a.createdAt).getTime()
    )
  }

  const filteredPayments = getFilteredPayments()
  const totalAmount = filteredPayments.filter(p => p.status === "PAID").reduce((sum, p) => sum + p.amount, 0)

  // Group payments by month for chart
  const monthlyData = filteredPayments.reduce((acc, payment) => {
    if (payment.paidAt) {
      const month = new Date(payment.paidAt).toLocaleDateString("en-US", { year: "numeric", month: "short" })
      if (!acc[month]) {
        acc[month] = 0
      }
      if (payment.status === "PAID") {
        acc[month] += payment.amount
      }
    }
    return acc
  }, {} as Record<string, number>)

  const chartData = Object.entries(monthlyData).slice(-6).reverse()
  const maxValue = Math.max(...Object.values(monthlyData), 1)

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
            Payment History
          </h1>
          <p className="text-gray-600 mt-1">View historical IKIMINA payments and trends</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
          <div className="flex flex-wrap gap-4 items-center">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">IKIMINA</label>
              <select
                value={selectedIkimina}
                onChange={(e) => setSelectedIkimina(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">All IKIMINAs</option>
                {ikiminas.map((ikimina) => (
                  <option key={ikimina.id} value={ikimina.id}>
                    {ikimina.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Time Period</label>
              <div className="flex gap-2">
                {[
                  { value: "ALL", label: "All Time" },
                  { value: "MONTH", label: "Last Month" },
                  { value: "QUARTER", label: "Last Quarter" },
                  { value: "YEAR", label: "Last Year" },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setDateRange(option.value as any)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      dateRange === option.value
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Summary Card */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg p-6 mb-6 text-white">
          <div className="flex justify-between items-center">
            <div>
              <div className="text-sm font-medium text-indigo-100">Total Revenue</div>
              <div className="text-3xl font-bold">{totalAmount.toLocaleString()} RWF</div>
              <div className="text-sm text-indigo-200 mt-1">
                From {filteredPayments.filter(p => p.status === "PAID").length} payments
              </div>
            </div>
            <div className="bg-white/20 rounded-full p-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Simple Bar Chart */}
        {chartData.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Revenue</h3>
            <div className="flex items-end gap-4 h-40">
              {chartData.map(([month, amount]) => (
                <div key={month} className="flex-1 flex flex-col items-center">
                  <div 
                    className="w-full bg-gradient-to-t from-indigo-500 to-purple-500 rounded-t-lg transition-all duration-500"
                    style={{ height: `${(amount / maxValue) * 100}%`, minHeight: amount > 0 ? "8px" : "0" }}
                  ></div>
                  <div className="text-xs text-gray-600 mt-2 text-center">{month}</div>
                  <div className="text-xs font-medium text-gray-900">{(amount / 1000).toFixed(0)}K</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Payment History Table */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Payment Records</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">IKIMINA</th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Method</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      No payments found for the selected filters
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {payment.paidAt 
                          ? new Date(payment.paidAt).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            })
                          : "-"
                        }
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{payment.ikimina?.name}</div>
                        <div className="text-sm text-gray-500">{payment.ikimina?.phone}</div>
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
                        <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${
                          payment.status === "PAID" 
                            ? "bg-green-100 text-green-800" 
                            : payment.status === "OVERDUE"
                            ? "bg-red-100 text-red-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}>
                          {payment.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
