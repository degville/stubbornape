const root = document.documentElement;
const themeBtn = document.getElementById('theme-toggle');
const proseBtn = document.getElementById('prose-toggle');
const fonts = ['mono', 'slab'] as const;
type FontMode = (typeof fonts)[number];

function getActiveProse(): FontMode {
  return root.getAttribute('data-prose') === 'slab' ? 'slab' : 'mono';
}

function syncLabels(): void {
  const isTerm = root.getAttribute('data-theme') === 'terminal';
  if (themeBtn) themeBtn.textContent = isTerm ? '[dark]' : '[light]';
  if (proseBtn) proseBtn.textContent = `[${getActiveProse()}]`;
}

themeBtn?.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'terminal' ? 'paper' : 'terminal';
  root.setAttribute('data-theme', next);
  try {
    localStorage.setItem('bbs-theme', next);
  } catch {
    // ignore storage failures in private browsing
  }
  syncLabels();
});

proseBtn?.addEventListener('click', () => {
  const current = getActiveProse();
  const next = fonts[(fonts.indexOf(current) + 1) % fonts.length];
  root.setAttribute('data-prose', next);
  try {
    localStorage.setItem('bbs-prose', next);
  } catch {
    // ignore storage failures in private browsing
  }
  syncLabels();
});

syncLabels();

const nextRunEl = document.getElementById('next-mail-run');
if (nextRunEl) {
  const now = new Date();
  const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset, 2, 0, 0)
    );
    if (candidate.getUTCDay() === 3 && candidate.getTime() > now.getTime()) {
      nextRunEl.textContent = `${dayNames[candidate.getUTCDay()]} ${candidate
        .toISOString()
        .slice(0, 10)} 02:00 utc`;
      break;
    }
  }
}

const fortuneEl = document.getElementById('eof-fortune');
if (fortuneEl) {
  const pickFortune = (list: unknown): void => {
    if (!Array.isArray(list) || list.length === 0) return;
    let last = NaN;
    try {
      last = Number(sessionStorage.getItem('bbs-fortune-last'));
    } catch {
      // ignore storage failures
    }
    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === last) {
      idx = (idx + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    }
    try {
      sessionStorage.setItem('bbs-fortune-last', String(idx));
    } catch {
      // ignore storage failures
    }
    fortuneEl.textContent = String(list[idx]);
  };

  let cached: string | null = null;
  try {
    cached = sessionStorage.getItem('bbs-fortunes-v1');
  } catch {
    // ignore storage failures
  }

  if (cached) {
    try {
      pickFortune(JSON.parse(cached));
    } catch {
      // ignore corrupt cache
    }
  } else {
    fetch('/fortunes.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((list) => {
        if (!Array.isArray(list) || list.length === 0) return;
        try {
          sessionStorage.setItem('bbs-fortunes-v1', JSON.stringify(list));
        } catch {
          // ignore storage failures
        }
        pickFortune(list);
      })
      .catch(() => {});
  }
}
