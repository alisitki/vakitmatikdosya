import release from '../../public/vakit-surumu.json';

export const calendarYear = release.year;
export const pendingLocations = release.total - release.available;

export function initialCalendarDate() {
  const today = new Date();
  if (today.getFullYear() < calendarYear) return new Date(calendarYear, 0, 1);
  if (today.getFullYear() > calendarYear) return new Date(calendarYear, 11, 31);
  return today;
}
