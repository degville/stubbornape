import {
  CALENDAR_WEEKDAYS,
  buildArchiveCalendar,
  shiftYm,
  type CalendarEdition,
} from '../utils/calendar';

interface ArchiveEdition extends CalendarEdition {
  strap?: string;
  topicCount: number;
}

interface SearchItem {
  msgStr: string;
  title: string;
  excerpt?: string;
  boardId: string;
  boardTitle: string;
  handle: string;
  publishedAt: string;
  readTime: string;
  editionStr?: string;
  primaryTag?: string;
  tags?: string[];
  searchBlob: string;
}

function esc(str: unknown): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pluralPosts(n: number): string {
  return `${n} ${n === 1 ? 'post' : 'posts'}`;
}

/* --- Interactive 3-month Release Calendar --- */
const calDataEl = document.getElementById('cal-data');
const calMonthsEl = document.getElementById('cal-months');
const calPrevBtn = document.getElementById('cal-prev');
const calNextBtn = document.getElementById('cal-next');
const calResetBtn = document.getElementById('cal-reset');
const editionsHeadingEl = document.getElementById('editions');
const editionsCountEl = document.getElementById('editions-count');
const editionsBodyEl = document.getElementById('editions-body');

if (calDataEl && calMonthsEl && editionsHeadingEl && editionsCountEl && editionsBodyEl) {
  const data = JSON.parse(calDataEl.textContent || '{}') as {
    editions?: ArchiveEdition[];
    defaultYm: string;
    initialYm?: string;
    todayIso?: string;
  };
  const allEditions: ArchiveEdition[] = Array.isArray(data.editions) ? data.editions : [];
  const defaultYm = data.defaultYm;
  const liveTodayIso = new Date().toISOString().slice(0, 10);
  const todayIso = liveTodayIso > (data.todayIso || '') ? liveTodayIso : data.todayIso || '';
  let activeYm = data.initialYm || defaultYm;

  const renderCalendar = (centerYm: string): void => {
    activeYm = centerYm;
    const months = buildArchiveCalendar(allEditions, centerYm, todayIso);

    calMonthsEl.innerHTML = months
      .map((month) => {
        const titleHtml = month.isCurrent
          ? `[${esc(month.label)}]`
          : `<button class="cal-title-btn" type="button" data-ym="${esc(month.ym)}" title="Jump to ${esc(
              month.label
            )}">${esc(month.label)}</button>`;

        const weekdaysHtml = CALENDAR_WEEKDAYS.map((wd) => `<span>${wd}</span>`).join('');

        const daysHtml = month.cells
          .map((cell) => {
            if (cell.day === null) {
              return '<span class="cal-day cal-day--empty" aria-hidden="true"></span>';
            }
            if (cell.edition) {
              return (
                `<a class="cal-day cal-day--release" href="/e/${esc(cell.edition.editionStr)}"` +
                ` title="Edition #${esc(cell.edition.editionStr)}: ${esc(cell.edition.title)} (${esc(cell.iso)})"` +
                ` aria-label="Edition #${esc(cell.edition.editionStr)}, ${esc(cell.edition.title)}, delivered ${esc(cell.iso)}">` +
                `${cell.day}</a>`
              );
            }
            if (cell.isUpcoming) {
              return `<span class="cal-day cal-day--upcoming" title="Next Wednesday edition due (${esc(cell.iso)})">${cell.day}</span>`;
            }
            return `<span class="cal-day">${cell.day}</span>`;
          })
          .join('');

        return (
          `<div class="cal-month${month.isCurrent ? ' cal-month--active' : ''}">` +
          `<div class="cal-title">${titleHtml}</div>` +
          `<div class="cal-weekdays" aria-hidden="true">${weekdaysHtml}</div>` +
          `<div class="cal-days">${daysHtml}</div>` +
          `</div>`
        );
      })
      .join('');

    const activeMonth = months[1];
    const matchingEditions = allEditions.filter((ed) => ed.deliveredAt.startsWith(centerYm));

    editionsHeadingEl.innerHTML = `Editions &mdash; ${esc(activeMonth.label)}`;

    if (matchingEditions.length > 0) {
      editionsCountEl.textContent = `${matchingEditions.length} delivered`;
      editionsBodyEl.innerHTML =
        '<ul class="editions-ledger">' +
        matchingEditions
          .map((ed) => {
            const strapHtml = ed.strap ? `<p class="edition-row-strap">${esc(ed.strap)}</p>` : '';
            return (
              '<li class="edition-row">' +
              '<div class="edition-gutter">' +
              `<a class="board-code" href="/e/${esc(ed.editionStr)}">#${esc(ed.editionStr)}</a>` +
              `<span class="edition-gutter-date">${esc(ed.deliveredAt)}</span>` +
              '</div>' +
              '<div class="edition-row-main">' +
              '<div class="edition-row-head">' +
              `<a class="edition-row-title" href="/e/${esc(ed.editionStr)}">${esc(ed.title)}</a>` +
              `<span class="board-count">${pluralPosts(ed.topicCount)}</span>` +
              '</div>' +
              strapHtml +
              '</div>' +
              '</li>'
            );
          })
          .join('') +
        '</ul>';
    } else if (centerYm > defaultYm) {
      const wedLabel = activeMonth.upcomingCount === 1 ? 'wednesday' : 'wednesdays';
      editionsCountEl.textContent = `${activeMonth.upcomingCount} upcoming ${wedLabel}`;
      editionsBodyEl.innerHTML =
        `<p class="empty-state">Upcoming month &mdash; scheduled for every Wednesday (` +
        `${activeMonth.upcomingCount} Wednesdays in ${esc(activeMonth.label)}).</p>`;
    } else {
      editionsCountEl.textContent = '0 delivered';
      editionsBodyEl.innerHTML = `<p class="empty-state">No editions delivered in ${esc(activeMonth.label)}.</p>`;
    }

    if (calResetBtn) {
      calResetBtn.hidden = centerYm === defaultYm;
    }
  };

  calPrevBtn?.addEventListener('click', () => renderCalendar(shiftYm(activeYm, -1)));
  calNextBtn?.addEventListener('click', () => renderCalendar(shiftYm(activeYm, 1)));
  calResetBtn?.addEventListener('click', () => renderCalendar(defaultYm));
  calMonthsEl.addEventListener('click', (e) => {
    const target = e.target as Element | null;
    const btn = target?.closest('.cal-title-btn');
    if (!btn) return;
    const targetYm = btn.getAttribute('data-ym');
    if (targetYm) renderCalendar(targetYm);
  });

  if (liveTodayIso > (data.todayIso || '')) {
    renderCalendar(activeYm);
  }
}

/* --- Global Search --- */
const queryInput = document.getElementById('filter-query') as HTMLInputElement | null;
const boardSelect = document.getElementById('filter-board') as HTMLSelectElement | null;
const tagSelect = document.getElementById('filter-tag') as HTMLSelectElement | null;
const ledgerEl = document.getElementById('topic-ledger');
const countEl = document.getElementById('archive-count');
const hintEl = document.getElementById('search-hint');
const emptyEl = document.getElementById('archive-empty');

let indexPromise: Promise<SearchItem[]> | null = null;
let cachedItems: SearchItem[] | null = null;

function loadIndex(): Promise<SearchItem[]> {
  if (cachedItems) return Promise.resolve(cachedItems);
  if (!indexPromise) {
    indexPromise = fetch('/search.json')
      .then((r) => r.json())
      .then((items) => {
        cachedItems = Array.isArray(items) ? (items as SearchItem[]) : [];
        return cachedItems;
      });
  }
  return indexPromise;
}

function renderRows(items: SearchItem[]): void {
  if (!ledgerEl) return;
  ledgerEl.innerHTML = items
    .map((item) => {
      const edLink = item.editionStr
        ? `<a href="/e/${esc(item.editionStr)}">ed. #${esc(item.editionStr)}</a>`
        : '';
      const excerptHtml = item.excerpt ? `<p class="ledger-excerpt">${esc(item.excerpt)}</p>` : '';
      const primaryTag = item.primaryTag || 'dispatch';
      return (
        '<li class="ledger-row">' +
        `<span class="ledger-id">#${esc(item.msgStr)}</span>` +
        '<div class="ledger-main">' +
        `<a class="ledger-title" href="/t/${esc(item.msgStr)}">${esc(item.title)}</a>` +
        excerptHtml +
        '<div class="ledger-meta">' +
        `<a href="/b/${esc(item.boardId)}">${esc(item.boardTitle)}</a>` +
        `<a href="/~${esc(item.handle)}">~${esc(item.handle)}</a>` +
        `<span>posted <time datetime="${esc(item.publishedAt)}">${esc(item.publishedAt)}</time></span>` +
        `<span>${esc(item.readTime)}</span>` +
        edLink +
        '</div></div>' +
        `<div class="ledger-aside"><a class="status-tag" href="/tag/${esc(primaryTag)}">[${esc(primaryTag)}]</a></div>` +
        '</li>'
      );
    })
    .join('');
}

function applySearch(): void {
  const q = (queryInput?.value || '').trim().toLowerCase();
  const board = boardSelect ? boardSelect.value : '';
  const tag = tagSelect ? tagSelect.value : '';
  const active = Boolean(q || board || tag);

  if (!active) {
    if (ledgerEl) {
      ledgerEl.hidden = true;
      ledgerEl.innerHTML = '';
    }
    if (hintEl) hintEl.hidden = false;
    if (emptyEl) emptyEl.hidden = true;
    if (countEl && cachedItems) {
      countEl.textContent = `${cachedItems.length} posts indexed`;
    }
    return;
  }

  if (hintEl) hintEl.hidden = true;
  loadIndex().then((items) => {
    const matches = items.filter((item) => {
      const matchQ = !q || item.searchBlob.includes(q);
      const matchBoard = !board || item.boardId === board;
      const matchTag = !tag || (Array.isArray(item.tags) && item.tags.includes(tag));
      return matchQ && matchBoard && matchTag;
    });
    if (countEl) {
      countEl.textContent = `${matches.length} of ${items.length} shown`;
    }
    if (ledgerEl) {
      if (matches.length > 0) {
        renderRows(matches);
        ledgerEl.hidden = false;
      } else {
        ledgerEl.hidden = true;
        ledgerEl.innerHTML = '';
      }
    }
    if (emptyEl) emptyEl.hidden = matches.length > 0;
  });
}

queryInput?.addEventListener('input', applySearch);
boardSelect?.addEventListener('change', applySearch);
tagSelect?.addEventListener('change', applySearch);

document.addEventListener('keydown', (e) => {
  if (
    e.key === '/' &&
    document.activeElement &&
    !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)
  ) {
    e.preventDefault();
    queryInput?.focus();
  }
});

const params = new URLSearchParams(window.location.search);
const initialQ = params.get('q');
const initialTag = params.get('tag');
if (initialQ && queryInput) queryInput.value = initialQ;
if (initialTag && tagSelect) tagSelect.value = initialTag;
if (initialQ || initialTag) applySearch();
