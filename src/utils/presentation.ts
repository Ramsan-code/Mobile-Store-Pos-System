const lkr = new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const colomboDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' });

export const money = (amount: number) => lkr.format(amount);
export const dayInColombo = (date: Date | string) => colomboDate.format(typeof date === 'string' ? new Date(date) : date);
