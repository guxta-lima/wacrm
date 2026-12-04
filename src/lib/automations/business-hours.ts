import { isValidTimeZone, isWithinTimeWindow } from './time-of-day'

/**
 * "Business hours" condition: true when `now` falls on an open weekday,
 * inside the open time window, and not on a holiday, all evaluated in
 * the condition's own timezone.
 *
 * Weekdays use ISO numbering: 1 = Monday … 7 = Sunday.
 */
export interface BusinessHoursConfig {
  /** Open window "HH:mm-HH:mm" (same format as time_of_day). */
  operand?: string
  timezone?: string
  /** Open ISO weekdays. Missing or empty means Monday to Friday. */
  days?: number[]
  /** Extra closed dates, "YYYY-MM-DD" (local holidays, office closures). */
  holidays?: string[]
  /** Also treat Brazil national holidays as closed. */
  national_holidays_br?: boolean
}

export const DEFAULT_OPEN_DAYS = [1, 2, 3, 4, 5]

/** Local calendar date ("YYYY-MM-DD") and ISO weekday of `now` in `timeZone`. */
export function localDateParts(now: Date, timeZone: string): { date: string; weekday: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    weekday: names.indexOf(get('weekday')) + 1,
  }
}

/** Easter Sunday (Gregorian, anonymous algorithm) as "YYYY-MM-DD". */
export function easterSunday(year: number): string {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function shiftDate(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * Brazil national holidays plus the Easter-based days most offices
 * close on (Carnival Monday/Tuesday, Good Friday, Corpus Christi).
 */
export function brazilNationalHolidays(year: number): string[] {
  const fixed = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25']
  const easter = easterSunday(year)
  return [
    ...fixed.map((md) => `${year}-${md}`),
    shiftDate(easter, -48), // Carnival Monday
    shiftDate(easter, -47), // Carnival Tuesday
    shiftDate(easter, -2), // Good Friday
    shiftDate(easter, 60), // Corpus Christi
  ]
}

export function isWithinBusinessHours(cfg: BusinessHoursConfig, now: Date): boolean {
  const zone = cfg.timezone
  if (!zone || !isValidTimeZone(zone)) return false
  const { date, weekday } = localDateParts(now, zone)
  const days = Array.isArray(cfg.days) && cfg.days.length > 0 ? cfg.days : DEFAULT_OPEN_DAYS
  if (!days.includes(weekday)) return false
  if ((cfg.holidays ?? []).includes(date)) return false
  if (cfg.national_holidays_br && brazilNationalHolidays(Number(date.slice(0, 4))).includes(date)) {
    return false
  }
  return isWithinTimeWindow(cfg.operand, now, zone)
}

/** Parse a free-text holiday list ("25/12/2026, 2026-12-31") into ISO dates. */
export function parseHolidayList(text: string): string[] {
  const out: string[] = []
  for (const raw of text.split(/[\s,;]+/)) {
    const s = raw.trim()
    if (!s) continue
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (m) {
      out.push(`${m[1]}-${m[2]}-${m[3]}`)
      continue
    }
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
    if (m) out.push(`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`)
  }
  return [...new Set(out)]
}
