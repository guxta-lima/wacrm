import { describe, expect, it } from 'vitest'
import {
  brazilNationalHolidays,
  easterSunday,
  isWithinBusinessHours,
  localDateParts,
  parseHolidayList,
} from './business-hours'

const SP = 'America/Sao_Paulo'
// São Paulo is UTC-3 all year (no DST since 2019).
const at = (localIso: string) => new Date(`${localIso}-03:00`)
const office = { operand: '08:00-18:00', timezone: SP, days: [1, 2, 3, 4, 5] }

describe('business hours', () => {
  it('reads the local weekday and date', () => {
    expect(localDateParts(at('2026-12-04T10:00:00'), SP)).toEqual({ date: '2026-12-04', weekday: 5 })
    // 23:30 local on Friday is already Saturday in UTC
    expect(localDateParts(at('2026-12-04T23:30:00'), SP).weekday).toBe(5)
  })

  it('is open on a weekday inside the window', () => {
    expect(isWithinBusinessHours(office, at('2026-12-04T10:00:00'))).toBe(true)
  })

  it('is closed outside the window and on weekends', () => {
    expect(isWithinBusinessHours(office, at('2026-12-04T18:00:00'))).toBe(false)
    expect(isWithinBusinessHours(office, at('2026-12-04T07:59:00'))).toBe(false)
    expect(isWithinBusinessHours(office, at('2026-12-05T10:00:00'))).toBe(false) // Saturday
  })

  it('defaults to Monday to Friday when no days are set', () => {
    const cfg = { operand: '08:00-18:00', timezone: SP }
    expect(isWithinBusinessHours(cfg, at('2026-12-07T09:00:00'))).toBe(true) // Monday
    expect(isWithinBusinessHours(cfg, at('2026-12-06T09:00:00'))).toBe(false) // Sunday
  })

  it('is closed on listed holidays and, when enabled, on national ones', () => {
    expect(
      isWithinBusinessHours({ ...office, holidays: ['2026-12-04'] }, at('2026-12-04T10:00:00')),
    ).toBe(false)
    // 2026-12-25 is a Friday
    expect(isWithinBusinessHours(office, at('2026-12-25T10:00:00'))).toBe(true)
    expect(
      isWithinBusinessHours({ ...office, national_holidays_br: true }, at('2026-12-25T10:00:00')),
    ).toBe(false)
  })

  it('fails closed on a missing or invalid timezone', () => {
    expect(isWithinBusinessHours({ operand: '08:00-18:00' }, at('2026-12-04T10:00:00'))).toBe(false)
    expect(isWithinBusinessHours({ ...office, timezone: 'Nope/Zone' }, at('2026-12-04T10:00:00'))).toBe(
      false,
    )
  })

  it('computes Easter and the movable Brazilian holidays', () => {
    expect(easterSunday(2026)).toBe('2026-04-05')
    expect(easterSunday(2027)).toBe('2027-03-28')
    const h = brazilNationalHolidays(2026)
    expect(h).toContain('2026-02-16') // Carnival Monday
    expect(h).toContain('2026-02-17') // Carnival Tuesday
    expect(h).toContain('2026-04-03') // Good Friday
    expect(h).toContain('2026-06-04') // Corpus Christi
    expect(h).toContain('2026-11-20') // Consciência Negra
  })

  it('parses Brazilian and ISO dates from free text', () => {
    expect(parseHolidayList('25/12/2026, 2026-12-31; 1/1/2027 lixo')).toEqual([
      '2026-12-25',
      '2026-12-31',
      '2027-01-01',
    ])
  })
})
