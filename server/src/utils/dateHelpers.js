export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function getYearMonth(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;
  return {
    date: safeDate,
    year: safeDate.getFullYear(),
    month: MONTHS[safeDate.getMonth()],
    monthIndex: safeDate.getMonth(),
  };
}
