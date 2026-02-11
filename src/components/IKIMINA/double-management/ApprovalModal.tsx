"use client"

import { useState, useEffect } from "react"

interface DoubleRate {
  name: string
  amount: number
}

interface ApprovalModalProps {
  isOpen: boolean
  onClose: () => void
  loading: boolean
  onSubmit: (doubleRate: string) => Promise<void>
  mode: 'single' | 'bulk'
  referenceNumber?: string | null
  doublePurchaseRates: DoubleRate[]
}

export default function ApprovalModal({
  isOpen,
  onClose,
  loading,
  onSubmit,
  mode,
  referenceNumber,
  doublePurchaseRates
}: ApprovalModalProps) {
  const [selectedDoubleRate, setSelectedDoubleRate] = useState("")

  useEffect(() => {
    if (isOpen) {
      setSelectedDoubleRate("")
    }
  }, [isOpen])

  const handleClose = () => {
    setSelectedDoubleRate("")
    onClose()
  }

  const handleSubmit = async () => {
    await onSubmit(selectedDoubleRate)
    setSelectedDoubleRate("")
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-auto relative">
        <div className="sticky top-0 z-10 bg-gradient-to-r from-green-600 to-green-700 px-6 py-4 rounded-t-2xl border-b border-green-800 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">Approve Request</h2>
          <button
            onClick={handleClose}
            className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-gray-700 text-base font-medium">
            {mode === 'single' 
              ? 'Are you sure you want to approve this double purchase request?' 
              : `Are you sure you want to approve all requests with reference number ${referenceNumber}?`}
          </p>

          <div>
            <label className="block text-sm font-bold text-gray-800 mb-2">
              Double Rate <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedDoubleRate}
              onChange={(e) => setSelectedDoubleRate(e.target.value)}
              className="w-full px-4 py-3 text-base font-semibold text-gray-900 bg-white border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
              style={{ minHeight: '44px' }}
            >
              <option value="" className="text-gray-500">Select double rate</option>
              {doublePurchaseRates.map((rate) => (
                <option key={rate.name} value={JSON.stringify(rate)} className="text-gray-900 font-semibold">
                  {rate.name} - {rate.amount.toLocaleString()} RWF
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={handleClose}
            className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !selectedDoubleRate}
            className="px-5 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {loading ? 'Approving...' : 'Approve'}
          </button>
        </div>
      </div>
    </div>
  )
}
