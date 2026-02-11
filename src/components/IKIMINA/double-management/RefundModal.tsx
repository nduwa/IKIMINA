"use client"

import { useState } from "react"

interface RefundModalProps {
  isOpen: boolean
  onClose: () => void
  loading: boolean
  onSubmit: (reason: string) => Promise<void>
  referenceNumber?: string | null
}

export default function RefundModal({
  isOpen,
  onClose,
  loading,
  onSubmit,
  referenceNumber
}: RefundModalProps) {
  const [refundReason, setRefundReason] = useState("")

  const handleClose = () => {
    setRefundReason("")
    onClose()
  }

  const handleSubmit = async () => {
    await onSubmit(refundReason)
    setRefundReason("")
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-auto relative">
        <div className="sticky top-0 z-10 bg-gradient-to-r from-amber-600 to-amber-700 px-6 py-4 rounded-t-2xl border-b border-amber-800 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">Refund Payout</h2>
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
          <p className="text-gray-700">
            {referenceNumber
              ? `Are you sure you want to refund all payouts for reference number ${referenceNumber}?`
              : 'Are you sure you want to refund this payout?'}
          </p>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Refund Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              rows={4}
              placeholder="Enter reason for refund..."
            />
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
            disabled={loading || !refundReason.trim()}
            className="px-5 py-2 bg-gradient-to-r from-amber-600 to-amber-700 text-white rounded-lg hover:from-amber-700 hover:to-amber-800 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {loading ? 'Processing...' : 'Confirm Refund'}
          </button>
        </div>
      </div>
    </div>
  )
}
