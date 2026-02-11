/**
 * Week Calculation Utilities
 * 
 * The system uses Tuesday-Monday weeks (7 full days)
 * For monthly cycles, the period is 1st to 30th (30 days)
 */

export type CycleFrequencyType = "WEEKLY" | "MONTHLY"

/**
 * Get the start date of a week (Tuesday)
 * @param date - Any date within the week
 * @returns The Tuesday of that week
 */
export function getWeekStartDate(date: Date = new Date()): Date {
  const d = new Date(date)
  const day = d.getDay()
  // Calculate days since Tuesday (Tuesday = 2)
  // If today is Sunday (0), we need to go back 5 days
  // If today is Monday (1), we need to go back 6 days
  // If today is Tuesday (2), we stay at 0
  // If today is Wednesday (3), we go back 1 day, etc.
  const daysSinceTuesday = (day + 5) % 7
  d.setDate(d.getDate() - daysSinceTuesday)
  d.setHours(0, 0, 0, 0)
  return d
}

/**
 * Get the end date of a week (Monday)
 * @param date - Any date within the week
 * @returns The Monday of that week (end of week)
 */
export function getWeekEndDate(date: Date = new Date()): Date {
  const startDate = getWeekStartDate(date)
  const endDate = new Date(startDate)
  endDate.setDate(endDate.getDate() + 6) // Add 6 days to get to Monday
  endDate.setHours(23, 59, 59, 999)
  return endDate
}

/**
 * Get the current week period (Tuesday to Monday)
 * @returns Object with startDate and endDate
 */
export function getCurrentWeekPeriod(): { startDate: Date; endDate: Date } {
  const now = new Date()
  return {
    startDate: getWeekStartDate(now),
    endDate: getWeekEndDate(now),
  }
}

/**
 * Get the month period (1st to 30th)
 * @param date - Any date within the month
 * @returns Object with startDate and endDate
 */
export function getMonthPeriod(date: Date = new Date()): { startDate: Date; endDate: Date } {
  const year = date.getFullYear()
  const month = date.getMonth()
  
  const startDate = new Date(year, month, 1, 0, 0, 0, 0)
  // Use 30th or last day of month, whichever is smaller
  const lastDay = new Date(year, month + 1, 0).getDate()
  const endDay = Math.min(30, lastDay)
  const endDate = new Date(year, month, endDay, 23, 59, 59, 999)
  
  return { startDate, endDate }
}

/**
 * Get the current period based on cycle frequency
 * @param frequency - WEEKLY or MONTHLY
 * @returns Object with startDate and endDate
 */
export function getCurrentPeriod(frequency: CycleFrequencyType): { startDate: Date; endDate: Date } {
  if (frequency === "MONTHLY") {
    return getMonthPeriod()
  }
  return getCurrentWeekPeriod()
}

/**
 * Calculate the number of weeks between two dates
 * @param startDate - Start date
 * @param endDate - End date
 * @returns Number of full weeks
 */
export function calculateWeeksBetweenDates(startDate: Date, endDate: Date): number {
  const start = getWeekStartDate(startDate)
  const end = new Date(endDate)
  const diffTime = Math.abs(end.getTime() - start.getTime())
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return Math.ceil(diffDays / 7)
}

/**
 * Calculate the number of months between two dates
 * @param startDate - Start date
 * @param endDate - End date
 * @returns Number of months
 */
export function calculateMonthsBetweenDates(startDate: Date, endDate: Date): number {
  const start = new Date(startDate)
  const end = new Date(endDate)
  
  let months = (end.getFullYear() - start.getFullYear()) * 12
  months += end.getMonth() - start.getMonth()
  
  // Add 1 to include both start and end months
  return months + 1
}

/**
 * Calculate cycle duration based on frequency
 * @param startDate - Cycle start date
 * @param endDate - Cycle end date
 * @param frequency - WEEKLY or MONTHLY
 * @returns Object with weeks and months count
 */
export function calculateCycleDuration(
  startDate: Date,
  endDate: Date,
  frequency: CycleFrequencyType
): { weeks: number; months: number } {
  const weeks = calculateWeeksBetweenDates(startDate, endDate)
  const months = calculateMonthsBetweenDates(startDate, endDate)
  
  return { weeks, months }
}

/**
 * Get the week number for a specific date within a cycle
 * @param date - The date to check
 * @param cycleStartDate - The start date of the cycle
 * @returns The week number (1-based)
 */
export function getWeekNumberInCycle(date: Date, cycleStartDate: Date): number {
  const start = getWeekStartDate(cycleStartDate)
  const target = getWeekStartDate(date)
  
  const diffTime = target.getTime() - start.getTime()
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
  
  return Math.floor(diffDays / 7) + 1
}

/**
 * Get the payout schedule for a share
 * @param shareNumber - The share number
 * @param cycleStartDate - The start date of the cycle
 * @param totalWeeks - Total weeks in the cycle
 * @returns Object with payout week and payout date
 */
export function getPayoutScheduleForShare(
  shareNumber: number,
  cycleStartDate: Date,
  totalWeeks: number = 52
): { payoutWeek: number; payoutDate: Date } {
  // Share number determines the payout week
  const payoutWeek = shareNumber <= totalWeeks ? shareNumber : shareNumber % totalWeeks || totalWeeks
  
  // Calculate the payout date
  const start = getWeekStartDate(cycleStartDate)
  const payoutDate = new Date(start)
  // Payout happens on the last day of the week (Monday) for that share's week
  payoutDate.setDate(payoutDate.getDate() + (payoutWeek - 1) * 7 + 6)
  
  return { payoutWeek, payoutDate }
}

/**
 * Check if a date is within the current week
 * @param date - The date to check
 * @returns boolean
 */
export function isInCurrentWeek(date: Date): boolean {
  const { startDate, endDate } = getCurrentWeekPeriod()
  const checkDate = new Date(date)
  return checkDate >= startDate && checkDate <= endDate
}

/**
 * Check if a date is within the current month period
 * @param date - The date to check
 * @returns boolean
 */
export function isInCurrentMonth(date: Date): boolean {
  const { startDate, endDate } = getMonthPeriod()
  const checkDate = new Date(date)
  return checkDate >= startDate && checkDate <= endDate
}

/**
 * Format a week period as a string
 * @param startDate - Start date
 * @param endDate - End date
 * @returns Formatted string like "Tue, Jan 14 - Mon, Jan 20"
 */
export function formatWeekPeriod(startDate: Date, endDate: Date): string {
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }
  const startStr = startDate.toLocaleDateString('en-US', options)
  const endStr = endDate.toLocaleDateString('en-US', options)
  return `${startStr} - ${endStr}`
}

/**
 * Get all weeks for a cycle
 * @param cycleStartDate - Cycle start date
 * @param cycleEndDate - Cycle end date
 * @returns Array of week objects
 */
export function getWeeksForCycle(
  cycleStartDate: Date,
  cycleEndDate: Date
): Array<{ weekNumber: number; startDate: Date; endDate: Date; isCurrent: boolean }> {
  const weeks: Array<{ weekNumber: number; startDate: Date; endDate: Date; isCurrent: boolean }> = []
  const { startDate: currentWeekStart, endDate: currentWeekEnd } = getCurrentWeekPeriod()
  
  let weekStart = getWeekStartDate(cycleStartDate)
  let weekNumber = 1
  
  while (weekStart <= cycleEndDate) {
    const weekEnd = getWeekEndDate(weekStart)
    
    weeks.push({
      weekNumber,
      startDate: new Date(weekStart),
      endDate: new Date(weekEnd),
      isCurrent: weekStart.getTime() === currentWeekStart.getTime(),
    })
    
    // Move to next week
    weekStart = new Date(weekStart)
    weekStart.setDate(weekStart.getDate() + 7)
    weekNumber++
  }
  
  return weeks
}

/**
 * Check if refund is allowed based on the 5-day rule
 * @param payoutDate - The date when payout was made
 * @param isAdmin - Whether the current user is an admin
 * @returns boolean indicating if refund is allowed
 */
export function isRefundAllowed(payoutDate: Date, isAdmin: boolean): boolean {
  if (isAdmin) return true
  
  const now = new Date()
  const payout = new Date(payoutDate)
  const diffTime = now.getTime() - payout.getTime()
  const diffDays = diffTime / (1000 * 60 * 60 * 24)
  
  // Refund allowed only within 5 days for non-admin users
  return diffDays <= 5
}
