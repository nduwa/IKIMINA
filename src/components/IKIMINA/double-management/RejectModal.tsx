"use client"

import { useState } from "react"

interface RejectModalProps {
  isOpen: boolean
  onClose: () => void
  loading: boolean
  onSubmit: (reason: string) => Promise<void>
  mode: 'single' | 'bulk'
  referenceNumber?: string | null
}

export default function RejectModal({
  isOpen,
  onClose,
  loading,
  onSubmit,
  mode,
  referenceNumber
}: RejectModalProps) {
  const [rejectReason, setRejectReason] = useState("")

  const handleClose = () => {
    setRejectReason("")
    onClose()
  }

  const handleSubmit = async () => {
    await onSubmit(rejectReason)
    setRejectReason("")
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-auto relative">
        <div className="sticky top-0 z-10 bg-gradient-to-r from-red-600 to-red-700 px-6 py-4 rounded-t-2xl border-b border-red-800 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">Reject Request</h2>
          <button
            onClick={handleClose}
            className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Warning Banner */}
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg">
            <div className="flex items-start gap-3">
              <svg className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h4 className="text-red-800 font-bold text-base mb-1">
                  {mode === 'single' ? 'Reject Double Purchase Request' : 'Reject Multiple Requests'}
                </h4>
                <p className="text-red-700 text-sm">
                  {mode === 'single'
                    ? 'You are about to reject this double purchase request. The share will become available for new requests.'
                    : `You are about to reject all pending requests${referenceNumber ? ` with reference number ${referenceNumber}` : ''}. All shares will become available again.`}
                </p>
              </div>
            </div>
          </div>

          {/* Reason Input */}
          <div>
            <label className="block text-lg font-bold text-gray-900 mb-3">
              Rejection Reason <span className="text-red-600 text-xl">*</span>
            </label>
            <div className="relative">
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-5 py-4 border-2 border-gray-400 rounded-xl focus:ring-4 focus:ring-red-200 focus:border-red-500 transition-all text-lg font-medium text-gray-900 shadow-sm bg-white placeholder-gray-400"
                rows={6}
                placeholder="Type the reason for rejection here... (e.g., Insufficient bank balance, Outstanding penalties, Does not meet criteria)"
                maxLength={500}
                autoFocus
              />
              <div className="absolute bottom-3 right-3 text-sm text-gray-500 font-semibold bg-white px-2 py-1 rounded">
                {rejectReason.length}/500
              </div>
            </div>
            {!rejectReason.trim() && (
              <p className="mt-3 text-base text-red-600 font-bold flex items-center gap-2 bg-red-50 px-4 py-2 rounded-lg">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Please type a reason to proceed with rejection
              </p>
            )}
            {rejectReason.trim() && (
              <p className="mt-3 text-base text-green-600 font-bold flex items-center gap-2 bg-green-50 px-4 py-2 rounded-lg">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Ready to proceed with rejection
              </p>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={handleClose}
            disabled={loading}
            className="px-6 py-2.5 bg-white text-gray-700 border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !rejectReason.trim()}
            className="px-6 py-2.5 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold relative group"
            title={!rejectReason.trim() ? 'Please enter a rejection reason first' : ''}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Rejecting...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Confirm Rejection
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
