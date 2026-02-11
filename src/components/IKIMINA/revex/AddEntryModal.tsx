"use client"

import { useState } from "react"

export interface AddEntryModalProps {
  isOpen: boolean
  onClose: () => void
  onAddEntry: (entryData: EntryFormData) => Promise<void>
  loading?: boolean
}

export interface EntryFormData {
  type: "INCOME" | "EXPENSE"
  amount: number
  category: string
  description: string
  date: string
}

export default function AddEntryModal({
  isOpen,
  onClose,
  onAddEntry,
  loading = false
}: AddEntryModalProps) {
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE")
  const [amount, setAmount] = useState<number>(0)
  const [category, setCategory] = useState<string>("")
  const [description, setDescription] = useState<string>("")
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0])

  const resetForm = () => {
    setType("EXPENSE")
    setAmount(0)
    setCategory("")
    setDescription("")
    setDate(new Date().toISOString().split('T')[0])
  }

  const handleSubmit = async () => {
    await onAddEntry({
      type,
      amount,
      category,
      description,
      date
    })
    resetForm()
  }

  const handleClose = () => {
    onClose()
    resetForm()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 flex items-center justify-center">
            <span className="text-white text-xl">📝</span>
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-800">Add Entry</h3>
            <p className="text-sm text-gray-500">Record income or expense</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type *
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "INCOME" | "EXPENSE")}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
              disabled={loading}
            >
              <option value="EXPENSE">💸 Expense</option>
              <option value="INCOME">💰 Income</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Amount (RWF) *
            </label>
            <input
              type="number"
              value={amount || ''}
              onChange={(e) => setAmount(Number(e.target.value))}
              placeholder="e.g., 50000"
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category *
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g., Office Supplies, Member Fees"
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date *
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (Optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Additional details..."
              rows={3}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900 resize-none"
              disabled={loading}
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={handleClose}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || amount <= 0 || !category}
            className="flex-1 px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Adding...' : 'Add Entry'}
          </button>
        </div>
      </div>
    </div>
  )
}
