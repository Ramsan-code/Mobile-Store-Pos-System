const dayLength = 86400000;
const colombo = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' });

export function colomboRepairDay(date = new Date()) {
  return colombo.format(date);
}

export function validRepairDay(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const parsed = new Date(day + 'T00:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().startsWith(day);
}

export function collectionDeadline(day) {
  return validRepairDay(day) ? new Date(+new Date(day) + 15 * dayLength).toISOString().slice(0, 10) : '';
}

export function collectionDaysLeft(deadline, today = colomboRepairDay()) {
  return (Date.parse(deadline) - Date.parse(today)) / dayLength;
}
