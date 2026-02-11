import React from 'react'

interface CreateCycleModalProps {
  show: boolean
  onClose: () => void
  newCycleName: string
  setNewCycleName: (name: string) => void
  newCycleStartDate: string
  setNewCycleStartDate: (date: string) => void
  newCycleEndDate: string
  setNewCycleEndDate: (date: string) => void
  newCycleFrequency: 'WEEKLY' | 'MONTHLY'
  setNewCycleFrequency: (frequency: 'WEEKLY' | 'MONTHLY') => void
  newCycleWeekStartDay: string
  setNewCycleWeekStartDay: (day: string) => void
  newCycleWeekEndDay: string
  setNewCycleWeekEndDay: (day: string) => void
  newCycleMonthStartDate: number
  setNewCycleMonthStartDate: (date: number) => void
  newCycleMonthEndDate: number
  setNewCycleMonthEndDate: (date: number) => void
  loading: boolean
  handleCreateCycle: () => void
}

export const CreateCycleModal: React.FC<CreateCycleModalProps> = ({
  show,
  onClose,
  newCycleName,
  setNewCycleName,
  newCycleStartDate,
  setNewCycleStartDate,
  newCycleEndDate,
  setNewCycleEndDate,
  newCycleFrequency,
  setNewCycleFrequency,
  newCycleWeekStartDay,
  setNewCycleWeekStartDay,
  newCycleWeekEndDay,
  setNewCycleWeekEndDay,
  newCycleMonthStartDate,
  setNewCycleMonthStartDate,
  newCycleMonthEndDate,
  setNewCycleMonthEndDate,
  loading,
  handleCreateCycle,
}) => {
  if (!show) return null

  const handleClose = () => {
    onClose()
    setNewCycleName('')
    setNewCycleStartDate('')
    setNewCycleEndDate('')
    setNewCycleFrequency('WEEKLY')
    setNewCycleWeekStartDay('Tuesday')
    setNewCycleWeekEndDay('Monday')
    setNewCycleMonthStartDate(1)
    setNewCycleMonthEndDate(31)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">Create New Cycle</h3>
              <p className="text-sm text-gray-500">Set up a new cycle period</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-2">
          {/* Cycle Name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Cycle Name (Optional)
            </label>
            <input
              type="text"
              value={newCycleName}
              onChange={(e) => setNewCycleName(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
              placeholder="e.g., 2026 Main Cycle"
            />
          </div>

          {/* Cycle Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Start Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={newCycleStartDate}
                onChange={(e) => setNewCycleStartDate(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                End Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={newCycleEndDate}
                onChange={(e) => setNewCycleEndDate(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
              />
            </div>
          </div>

          {/* Cycle Frequency */}
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-4 border border-indigo-200">
            <h4 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Cycle Frequency Configuration
            </h4>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Frequency Type <span className="text-red-500">*</span>
              </label>
              <select
                value={newCycleFrequency}
                onChange={(e) => setNewCycleFrequency(e.target.value as 'WEEKLY' | 'MONTHLY')}
                className="w-full px-4 py-2.5 border-2 border-indigo-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 font-medium"
              >
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </div>

            {/* Weekly Configuration */}
            {newCycleFrequency === 'WEEKLY' && (
              <div className="mt-4 space-y-3">
                <div className="bg-white rounded-lg p-3 border border-indigo-200">
                  <p className="text-xs text-indigo-700 font-medium mb-3">Weekly Period Configuration</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Week Start Day
                      </label>
                      <select
                        value={newCycleWeekStartDay}
                        onChange={(e) => setNewCycleWeekStartDay(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 text-sm"
                      >
                        <option value="Monday">Monday</option>
                        <option value="Tuesday">Tuesday</option>
                        <option value="Wednesday">Wednesday</option>
                        <option value="Thursday">Thursday</option>
                        <option value="Friday">Friday</option>
                        <option value="Saturday">Saturday</option>
                        <option value="Sunday">Sunday</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Week End Day
                      </label>
                      <select
                        value={newCycleWeekEndDay}
                        onChange={(e) => setNewCycleWeekEndDay(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 text-sm"
                      >
                        <option value="Monday">Monday</option>
                        <option value="Tuesday">Tuesday</option>
                        <option value="Wednesday">Wednesday</option>
                        <option value="Thursday">Thursday</option>
                        <option value="Friday">Friday</option>
                        <option value="Saturday">Saturday</option>
                        <option value="Sunday">Sunday</option>
                      </select>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Week runs from {newCycleWeekStartDay} to {newCycleWeekEndDay}</p>
                </div>
              </div>
            )}

            {/* Monthly Configuration */}
            {newCycleFrequency === 'MONTHLY' && (
              <div className="mt-4 space-y-3">
                <div className="bg-white rounded-lg p-3 border border-indigo-200">
                  <p className="text-xs text-indigo-700 font-medium mb-3">Monthly Period Configuration</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Month Start Date
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        value={newCycleMonthStartDate}
                        onChange={(e) => setNewCycleMonthStartDate(Number(e.target.value) || 1)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 text-sm"
                        placeholder="1-31"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Month End Date
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        value={newCycleMonthEndDate}
                        onChange={(e) => setNewCycleMonthEndDate(Number(e.target.value) || 31)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 text-sm"
                        placeholder="1-31"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Month runs from day {newCycleMonthStartDate} to day {newCycleMonthEndDate}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Info Section */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-blue-800">
                {newCycleFrequency === 'WEEKLY' 
                  ? `Contributions will be tracked weekly from ${newCycleWeekStartDay} to ${newCycleWeekEndDay}.`
                  : `Contributions will be tracked monthly from day ${newCycleMonthStartDate} to day ${newCycleMonthEndDate}.`
                }
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6 pt-4 border-t border-gray-200">
          <button
            onClick={handleClose}
            disabled={loading}
            className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleCreateCycle}
            disabled={loading || !newCycleStartDate || !newCycleEndDate}
            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-lg hover:from-indigo-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating...' : 'Create Cycle'}
          </button>
        </div>
      </div>
    </div>
  )
}
