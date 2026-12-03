import { ValidationError } from '../../domain/errors/domain.error';

export type DatePreset = 'today' | '7d' | '30d' | 'custom';

export function resolveDateRange(input: {
  preset?: DatePreset;
  from?: string;
  to?: string;
  timezone?: string;
}): { from: Date; to: Date; preset: DatePreset } {
  const timezone = input.timezone ?? 'Asia/Jakarta';
  const preset = input.preset ?? (input.from || input.to ? 'custom' : 'today');

  if (preset === 'custom') {
    if (!input.from || !input.to) {
      throw new ValidationError(
        'from and to are required for custom date range (ISO-8601)',
      );
    }
    const from = new Date(input.from);
    const to = new Date(input.to);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new ValidationError('Invalid from/to datetime');
    }
    if (to.getTime() <= from.getTime()) {
      throw new ValidationError('to must be after from');
    }
    return { from, to, preset };
  }

  const { startUtc: todayStart } = dayBoundsInTimezone(timezone, new Date());
  if (preset === 'today') {
    return {
      from: todayStart,
      to: new Date(todayStart.getTime() + 24 * 60 * 60 * 1000),
      preset,
    };
  }

  const days = preset === '7d' ? 7 : 30;
  const from = new Date(todayStart.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  const to = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
  return { from, to, preset };
}

export function dayBoundsInTimezone(
  timezone: string,
  now: Date,
): { startUtc: Date; endUtc: Date } {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const localDate = fmt.format(now);
  const offsetHours = timezone === 'Asia/Jakarta' ? 7 : 7;
  const startUtc = new Date(`${localDate}T00:00:00+0${offsetHours}:00`);
  const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);
  return { startUtc, endUtc };
}
