import { describe, expect, it } from 'vitest';
import { isTarget2BusinessDay } from '../src/core/calendar.js';
import { isoDateSchema, isoMonthSchema } from '../src/types/schemas.js';

// `Date.parse` / `new Date()` roll impossible dates over (2024-02-30 -> 2024-03-01)
// instead of failing, so a NaN check alone lets them through.
const impossibleDates = [
  '2024-02-30',
  '2023-02-29',
  '2024-04-31',
  '2024-13-01',
  '2024-00-10',
  '2024-01-00',
  '2024-01-32',
];

describe('isoDateSchema', () => {
  it.each(impossibleDates)('rejects %s', (date) => {
    const result = isoDateSchema.safeParse(date);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Invalid calendar date');
  });

  it.each(['2024-02-29', '2023-02-28', '2024-04-30', '2024-12-31', '2000-02-29'])(
    'accepts %s',
    (date) => {
      expect(isoDateSchema.safeParse(date).success).toBe(true);
    },
  );
});

describe('isoMonthSchema', () => {
  it.each(['2024-00', '2024-13'])('rejects %s', (month) => {
    const result = isoMonthSchema.safeParse(month);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Invalid calendar month');
  });

  it.each(['2024-01', '2024-12'])('accepts %s', (month) => {
    expect(isoMonthSchema.safeParse(month).success).toBe(true);
  });
});

describe('calendar', () => {
  it.each(impossibleDates)('throws on %s', (date) => {
    expect(() => isTarget2BusinessDay(date)).toThrow(/Invalid calendar date/);
  });
});
