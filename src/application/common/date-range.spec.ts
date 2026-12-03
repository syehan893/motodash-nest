import { ValidationError } from '../../domain/errors/domain.error';
import { resolveDateRange } from './date-range';

describe('resolveDateRange', () => {
  it('defaults to today', () => {
    const range = resolveDateRange({});
    expect(range.preset).toBe('today');
    expect(range.to.getTime() - range.from.getTime()).toBe(24 * 60 * 60 * 1000);
  });

  it('supports 7d and 30d windows ending tomorrow local midnight', () => {
    const week = resolveDateRange({ preset: '7d' });
    expect(week.preset).toBe('7d');
    expect(week.to.getTime() - week.from.getTime()).toBe(7 * 24 * 60 * 60 * 1000);

    const month = resolveDateRange({ preset: '30d' });
    expect(month.to.getTime() - month.from.getTime()).toBe(
      30 * 24 * 60 * 60 * 1000,
    );
  });

  it('requires from/to for custom', () => {
    expect(() => resolveDateRange({ preset: 'custom' })).toThrow(
      ValidationError,
    );
  });
});
