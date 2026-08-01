const WINDOW_DAYS = 10;

export function parseDate(dateStr: string): Date {
  return new Date(`${dateStr}T12:00:00`);
}

export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isActiveWindow(nextOpenDate: string, today: Date): boolean {
  const start = parseDate(nextOpenDate);
  const end = new Date(start);
  end.setDate(end.getDate() + WINDOW_DAYS - 1);
  const day = new Date(formatDate(today) + "T12:00:00");
  return day >= start && day <= end;
}

export function isDayAfterWindow(nextOpenDate: string, today: Date): boolean {
  const start = parseDate(nextOpenDate);
  const farewellDay = new Date(start);
  farewellDay.setDate(farewellDay.getDate() + WINDOW_DAYS);
  return formatDate(today) === formatDate(farewellDay);
}

export function addTwoMonths(dateStr: string): string {
  const d = parseDate(dateStr);
  d.setMonth(d.getMonth() + 2);
  return formatDate(d);
}

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export function monthName(dateStr: string): string {
  const d = parseDate(dateStr);
  return MESES[d.getMonth()];
}
