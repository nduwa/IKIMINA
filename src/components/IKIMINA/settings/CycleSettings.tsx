import React from 'react'

interface Cycle {
  id: string
  cycleNumber: number
  name?: string
  startDate: string
  endDate: string
  isActive: boolean
  isCompleted: boolean
  bankBalance?: number
  totalWeeks?: number
  totalMonths?: number
  _count: {
    weeks: number
    contributions: number
    payouts: number
  }
}

interface CurrentCycle {
  cycleNumber: number
  startDate: string
  endDate: string
  isActive: boolean
  name?: string
  bankBalance?: number
}

interface CurrentWeek {
  weekNumber: number
  startDate: string
  endDate: string
}

export interface CycleSettingsProps {
  currentCycle: CurrentCycle | null
  currentWeek: CurrentWeek | null
  cycleFrequency: 'WEEKLY' | 'MONTHLY'
  allCycles: Cycle[]
  loading: boolean
  setShowNewCycleModal: (show: boolean) => void
  cycleFilter: 'all' | 'active' | 'completed' | 'inactive'
  setCycleFilter: (filter: 'all' | 'active' | 'completed' | 'inactive') => void
  cycleSearchTerm: string
  setCycleSearchTerm: (term: string) => void
  getFilteredCycles: () => Cycle[]
  setEditingCycle: (cycle: Cycle | null) => void
  setEditCycleName: (name: string) => void
  setEditCycleStartDate: (date: string) => void
  setEditCycleEndDate: (date: string) => void
  setShowEditCycleModal: (show: boolean) => void
  toggleCycleStatus: (id: string, currentStatus: boolean) => Promise<void>
}

export const CycleSettings: React.FC<CycleSettingsProps> = ({
  currentCycle,
  currentWeek,
  cycleFrequency,
  allCycles,
  loading,
  setShowNewCycleModal,
  cycleFilter,
  setCycleFilter,
  cycleSearchTerm,
  setCycleSearchTerm,
  getFilteredCycles,
  setEditingCycle,
  setEditCycleName,
  setEditCycleStartDate,
  setEditCycleEndDate,
  setShowEditCycleModal,
  toggleCycleStatus,
}) => {
  return (
    <div className="space-y-8">
      {/* Current Cycle Overview Card */}
      {currentCycle && (
        <div className="relative overflow-hidden bg-gradient-to-br from-green-500 via-emerald-600 to-teal-700 rounded-2xl shadow-2xl">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2"></div>
          
          <div className="relative p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <div className="text-sm text-green-100 font-medium">Active Cycle</div>
                  <div className="text-3xl font-bold text-white">Cycle #{currentCycle.cycleNumber}</div>
                </div>
              </div>
              
              {/* Current Week/Month Indicator */}
              {currentWeek && (
                <div className="bg-white/20 backdrop-blur-md rounded-xl px-6 py-3 border border-white/30">
                  <div className="text-xs text-green-100 font-medium uppercase tracking-wide">
                    {cycleFrequency === 'WEEKLY' ? 'Current Week' : 'Current Month'}
                  </div>
                  <div className="text-2xl font-bold text-white mt-1">
                    {cycleFrequency === 'WEEKLY' ? `Week ${currentWeek.weekNumber}` : `Month ${currentWeek.weekNumber}`}
                  </div>
                  <div className="text-xs text-green-100 mt-1">
                    {new Date(currentWeek.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(currentWeek.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </div>
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
                <div className="text-xs text-green-100 mb-1">Period</div>
                <div className="text-lg font-bold text-white">
                  {new Date(currentCycle.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(currentCycle.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
                <div className="text-xs text-green-100 mb-1">Frequency</div>
                <div className="text-lg font-bold text-white">
                  {cycleFrequency === 'WEEKLY' ? 'Weekly (Tue-Mon)' : 'Monthly'}
                </div>
              </div>
              {currentCycle.name && (
                <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
                  <div className="text-xs text-green-100 mb-1">Name</div>
                  <div className="text-lg font-bold text-white">{currentCycle.name}</div>
                </div>
              )}
              {currentCycle.bankBalance !== undefined && (
                <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
                  <div className="text-xs text-green-100 mb-1">Bank Balance</div>
                  <div className="text-lg font-bold text-white">{currentCycle.bankBalance.toLocaleString()} RWF</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header Section */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-6">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Cycle Management</h2>
                <p className="text-sm text-indigo-100">
                  Create and manage your cycle periods
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowNewCycleModal(true)}
              className="px-6 py-3 bg-white text-indigo-600 rounded-xl hover:bg-indigo-50 flex items-center gap-2 shadow-lg hover:shadow-xl transition-all font-bold"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Cycle
            </button>
          </div>
        </div>
        
        {/* Search and Filter Bar */}
        <div className="p-6 bg-gray-50 border-b border-gray-200">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search by cycle number or name..."
                value={cycleSearchTerm}
                onChange={(e) => setCycleSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 shadow-sm"
              />
              <svg className="w-5 h-5 text-gray-400 absolute left-4 top-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setCycleFilter('all')}
                className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
                  cycleFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-lg scale-105'
                    : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-indigo-300 hover:bg-indigo-50'
                }`}
              >
                All ({allCycles.length})
              </button>
              <button
                onClick={() => setCycleFilter('active')}
                className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
                  cycleFilter === 'active'
                    ? 'bg-green-600 text-white shadow-lg scale-105'
                    : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-green-300 hover:bg-green-50'
                }`}
              >
                Active ({allCycles.filter(c => c.isActive).length})
              </button>
              <button
                onClick={() => setCycleFilter('completed')}
                className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
                  cycleFilter === 'completed'
                    ? 'bg-blue-600 text-white shadow-lg scale-105'
                    : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                }`}
              >
                Completed ({allCycles.filter(c => c.isCompleted).length})
              </button>
              <button
                onClick={() => setCycleFilter('inactive')}
                className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
                  cycleFilter === 'inactive'
                    ? 'bg-gray-600 text-white shadow-lg scale-105'
                    : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                Inactive ({allCycles.filter(c => !c.isActive && !c.isCompleted).length})
              </button>
            </div>
          </div>
        </div>

        {/* Cycles List */}
        <div className="p-6">
          {getFilteredCycles().length === 0 ? (
            <div className="text-center py-16 px-4">
              <div className="w-20 h-20 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No cycles found</h3>
              <p className="text-gray-500 mb-6 max-w-md mx-auto">
                {cycleSearchTerm || cycleFilter !== 'all' 
                  ? 'Try adjusting your search or filters'
                  : 'Get started by creating your first cycle period'}
              </p>
              {!cycleSearchTerm && cycleFilter === 'all' && (
                <button
                  onClick={() => setShowNewCycleModal(true)}
                  className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 inline-flex items-center gap-2 shadow-lg hover:shadow-xl transition-all font-semibold"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Create First Cycle
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {getFilteredCycles().map((cycle) => (
                <div
                  key={cycle.id}
                  className={`group relative overflow-hidden rounded-2xl border-2 transition-all duration-300 hover:shadow-xl ${
                    cycle.isActive 
                      ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-300 hover:border-green-400' 
                      : cycle.isCompleted
                      ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-300 hover:border-blue-400'
                      : 'bg-white border-gray-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                          cycle.isActive 
                            ? 'bg-green-500 shadow-lg shadow-green-200' 
                            : cycle.isCompleted
                            ? 'bg-blue-500 shadow-lg shadow-blue-200'
                            : 'bg-gray-400'
                        }`}>
                          <span className="text-2xl font-bold text-white">#{cycle.cycleNumber}</span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-xl font-bold text-gray-900">
                              {cycle.name || `Cycle ${cycle.cycleNumber}`}
                            </h3>
                            {cycle.isActive && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-600 text-white text-xs font-bold rounded-full shadow-md">
                                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                                ACTIVE
                              </span>
                            )}
                            {cycle.isCompleted && !cycle.isActive && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-full shadow-md">
                                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                                COMPLETED
                              </span>
                            )}
                            {!cycle.isActive && !cycle.isCompleted && (
                              <span className="px-3 py-1 bg-gray-300 text-gray-700 text-xs font-bold rounded-full">
                                INACTIVE
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-600">
                            <div className="flex items-center gap-2">
                              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span className="font-medium">
                                {new Date(cycle.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                {' → '}
                                {new Date(cycle.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                            </div>
                            {cycle.bankBalance !== undefined && (
                              <div className="flex items-center gap-2">
                                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span className="font-semibold text-gray-900">{cycle.bankBalance.toLocaleString()} RWF</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditingCycle(cycle)
                            setEditCycleName(cycle.name || '')
                            setEditCycleStartDate(cycle.startDate.split('T')[0])
                            setEditCycleEndDate(cycle.endDate.split('T')[0])
                            setShowEditCycleModal(true)
                          }}
                          className="p-3 bg-white border-2 border-gray-200 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 rounded-xl transition-all shadow-sm hover:shadow-md"
                          title="Edit Cycle"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => toggleCycleStatus(cycle.id, cycle.isActive)}
                          disabled={loading}
                          className={`p-3 border-2 rounded-xl transition-all shadow-sm hover:shadow-md ${
                            cycle.isActive
                              ? 'bg-white border-gray-200 text-orange-600 hover:bg-orange-50 hover:border-orange-300'
                              : 'bg-white border-gray-200 text-green-600 hover:bg-green-50 hover:border-green-300'
                          } disabled:opacity-50 disabled:cursor-not-allowed`}
                          title={cycle.isActive ? 'Deactivate Cycle' : 'Activate Cycle'}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {cycle.isActive ? (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                            ) : (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            )}
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
