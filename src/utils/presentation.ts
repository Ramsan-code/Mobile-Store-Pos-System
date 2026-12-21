export const LKR_PREFIX = 'Rs.';

const lkr = new Intl.NumberFormat('en-LK', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: true,
});
const colomboDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' });

export function formatLKR(amount: number | null | undefined): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '—';
  return `${LKR_PREFIX} ${lkr.format(Object.is(amount, -0) ? 0 : amount)}`;
}

export const money = formatLKR;
export const dayInColombo = (date: Date | string) => colomboDate.format(typeof date === 'string' ? new Date(date) : date);
