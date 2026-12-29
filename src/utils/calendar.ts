export interface CalendarEdition {
  edition: number;
  editionStr: string;
  title: string;
  deliveredAt: string;
}

export interface CalendarCell {
  day: number | null;
  iso?: string;
  edition?: CalendarEdition;
  isUpcoming?: boolean;
}

export interface CalendarMonth {
  ym: string;
  label: string;
  isCurrent: boolean;
  hasArchivePage: boolean;
  upcomingCount: number;
  cells: CalendarCell[];
}

export function shiftYm(ym: string, delta: number): string {
  const parts = ym.split('-');
  const d = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

const MONTH_NAMES = [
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

export const CALENDAR_WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export function formatMonthLabel(ym: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!m) return ym;
  const idx = Number(m[2]) - 1;
  return `${MONTH_NAMES[idx] ?? m[2]} ${m[1]}`;
}

export function getEditionMonths(editions: CalendarEdition[]): string[] {
  const set = new Set<string>();
  for (const ed of editions) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(ed.deliveredAt)) {
      set.add(ed.deliveredAt.slice(0, 7));
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function getDefaultAnchorYm(editions: CalendarEdition[]): string {
  let latestDeliveredIso = '';
  for (const ed of editions) {
    if (ed.deliveredAt > latestDeliveredIso) {
      latestDeliveredIso = ed.deliveredAt;
    }
  }
  const todayYm = new Date().toISOString().slice(0, 7);
  const latestYm = /^\d{4}-\d{2}-\d{2}$/.test(latestDeliveredIso)
    ? latestDeliveredIso.slice(0, 7)
    : todayYm;
  return latestYm > todayYm ? latestYm : todayYm;
}

/**
 * Builds a Monday-first 3-month calendar centered on `anchorYm`
 * (`Prev | Current | Next`), highlighting delivered release dates and upcoming Wednesdays.
 */
export function buildArchiveCalendar(
  editions: CalendarEdition[],
  anchorYm?: string,
  todayIsoOverride?: string
): CalendarMonth[] {
  const byDate = new Map<string, CalendarEdition>();
  const archiveMonths = new Set<string>();
  let latestDeliveredIso = '';

  for (const ed of editions) {
    if (!byDate.has(ed.deliveredAt)) {
      byDate.set(ed.deliveredAt, ed);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(ed.deliveredAt)) {
      archiveMonths.add(ed.deliveredAt.slice(0, 7));
      if (ed.deliveredAt > latestDeliveredIso) {
        latestDeliveredIso = ed.deliveredAt;
      }
    }
  }

  const todayIso = todayIsoOverride ?? new Date().toISOString().slice(0, 10);
  const resolvedAnchor =
    anchorYm && /^\d{4}-\d{2}$/.test(anchorYm)
      ? anchorYm
      : getDefaultAnchorYm(editions);

  const [anchorYearStr, anchorMonthStr] = resolvedAnchor.split('-');
  const anchorYear = Number(anchorYearStr);
  const anchorMonth = Number(anchorMonthStr) - 1;

  const months: CalendarMonth[] = [];
  for (const offset of [-1, 0, 1]) {
    const first = new Date(Date.UTC(anchorYear, anchorMonth + offset, 1));
    const y = first.getUTCFullYear();
    const m = first.getUTCMonth();
    const ym = `${y}-${String(m + 1).padStart(2, '0')}`;
    const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const leadingBlanks = (first.getUTCDay() + 6) % 7;

    const cells: CalendarCell[] = [];
    let upcomingCount = 0;
    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${ym}-${String(d).padStart(2, '0')}`;
      const edition = byDate.get(iso);
      const utcDay = new Date(Date.UTC(y, m, d)).getUTCDay();
      const isUpcoming =
        !edition &&
        utcDay === 3 &&
        iso >= todayIso &&
        (!latestDeliveredIso || iso > latestDeliveredIso);

      if (isUpcoming) upcomingCount++;
      cells.push({
        day: d,
        iso,
        edition,
        isUpcoming,
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null });
    }

    months.push({
      ym,
      label: `${MONTH_NAMES[m]} ${y}`,
      isCurrent: offset === 0,
      hasArchivePage: archiveMonths.has(ym),
      upcomingCount,
      cells,
    });
  }

  return months;
}
