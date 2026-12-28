```text
  .---.
d(\o o/)b   stubborn ape // craft, tools & culture
 /(===)\    new post every wednesday - nothing in between
```

# stubborn ape (`stubbornape.com`)

**stubborn ape** is an Astro 5 static publication inspired by late-1980s/1990s bulletin board systems (like The WELL), FidoNet mail runs, and print broadsheets, paired with modern readability and zero tracking.

Everyone can read. Only contributors with commit access to the repository can publish. There are no user accounts, no live comment boxes, no analytics, and no recommendation algorithms.

---

## Guiding Principles

The site keeps constraints that **actively improve writing, reading, and community**, while avoiding retro limitations that get in the way of reading:

### Kept Constraints
1. **Batching Over Streaming (Wednesday Editions)** — New writing is compiled and **delivered** once a week every **Wednesday at 02:00 UTC**, with nothing changed in between drops so readers aren't tempted to refresh a stream.
2. **Git as Roster** — Only repository contributors post. Readers can browse freely without logins, accounts, or paywalls.
3. **Unified Curated Tags** — Posts carry schema-enforced form/subject tags (`[essay]`, `[dispatch]`, `[oped]`, `[interview]`, `[reply]`, plus subjects like `music`, `linux`, `terminal`) and dated updates rather than pretending every note is finished or final.
4. **Slow Correspondence (`/letters`)** — Instead of live comment threads, reader mail sent to `letters@stubbornape.com` is queued in Git and selectively printed with editorial replies on Wednesday edition syncs.
5. **No Attention Traps** — Zero analytics, zero cookies beyond local theme/font preferences (`bbs-theme`, `bbs-prose`), and zero infinite scroll.

### Avoided Friction
- **Monospace default, switchable prose**: The site defaults to monospace across both BBS identity chrome and body prose (`~65ch` measure) for an authentic bulletin board feel, with instant `[mono/serif/sans]` and `[light/dark]` toggles for long-form proportional reading.
- **No blind clicking**: Board lists and Back Issues search include excerpts, reading times, and instant filtering.
- **Accessibility & parity**: Semantic landmarks, `.sr-only` text parity for ASCII drop caps, responsive mobile collapse, `/raw/<id>.txt` plain-text endpoints, and full-text `/rss.xml`.

---

## What We Have So Far

- **Broadsheet Front Page (`/`)**: Opens directly on the latest edition (`Edition #042`), framed by an indented top `8< - - -` scissors rule under the nav and a right-leaning bottom scissors rule above a quiet 5-row **Explore** strip (`Subscribe`, `Editions`, `Letters`, `Boards`, `Writers`). Includes:
  - A static P3 amber CRT phosphor persistence bar paused two-thirds across.
  - A dateline folio (`EDITION #042 · DELIVERED ... · 3 STORIES`) and editor's note.
  - An asymmetric two-column broadsheet spread featuring **1 Lead post** (with 3-line Unicode half-block ASCII drop cap and a right-floated 1980s 3D wireframe SVG illustration) balanced programmatically against **up to 2 companion posts** separated by a `· · ·` dinkus, plus an `Also in Edition #...` overflow strip when 4+ posts appear.
- **Back Issues (`/archive` & `/archive/[ym]`)**: Uses the centered `65ch` reading column with left-gutter `#NNN` edition numbers and dates. Avoids infinite scroll with a `Prev | [Current] | Next` interactive Unix `cal`-style 3-month release calendar (`[←]`, `[→]`, `[now]`), highlighting delivered edition dates in amber and upcoming Wednesday releases with subtle amber underlines, paired with monthly edition lists and lazy static `/search.json` global search.
- **Boards Directory (`/boards` & `/b/[board]`)**: Standard `<h1>` heading matching Letters and Colophon, paired with a dashed intro strip, left-gutter `#NNN` message IDs, and the latest 3 dispatches per board with hover lightbar selection across **`craft`**, **`tools`**, and **`culture`**, plus a cross-board **Subject Tags** index (`/tag/[tag]`) with dedicated per-tag RSS feeds (`/tag/[tag]/rss.xml`).
- **Newsprint Letters (`/letters`)**: Queued correspondence page (`publishedAt` gating in frontmatter) with left-gutter `MAIL #NNN` / `└── #NNN` thread connectors, reader sign-offs, optional `└── ~handle replies:` editorial replies, and our preserved **night owl** house mark.
- **Colophon (`/colophon`)**: Restyled as a 1990s BBS `SYSTEM.INFO` spec sheet with a wide node header ledger, numbered `[01]`–`[03]` sections, and an 88×31 ASCII badge grid.
- **Article Reader (`/t/[id]`) & Archival Plates**: Post header ledger, optional standfirst strap, block drop cap, right-floated 3D wireframe SVG, crisp text-width `FIG. 042.01` image plates (`src/assets/topics/`) with edition-scoped clickable figure IDs in the left margin gutter linking to the full-size image, inline `>8|` end-of-post tombstone, optional word-only review verdict (`SKIP` / `MIXED` / `RECOMMENDED` / `ESSENTIAL`), `.sig` block (with `~handle` linking to the writer's `.plan` and posts page), letter tie-backs, and serial navigation.
- **Unified Reading Column & Gutter Layout**: All non-home pages (`/letters`, `/archive`, `/boards`, `/b/[board]`, `/tag/[tag]`, `/colophon`, `/subscribe`, `/t/[id]`, `/~[handle]`, `/404`, and `/e/[edition]` / `/latest` footers) share the centered `65ch` `.reading-column` with left-margin IDs/metadata collapsing cleanly below `900px`.
- **Unix `fortune` Footer**: Static `%`-delimited `src/data/fortunes.txt` exposed via `/fortunes.json` and rotated above `[EOF · stubborn ape]` on refresh.

---

## Architecture

- **Framework**: [Astro 5](https://astro.build/) configured with `output: 'static'` in [astro.config.mjs](astro.config.mjs) (`site: 'https://stubbornape.com'`).
- **Styling**: Plain handcrafted CSS ([bbs.css](src/styles/bbs.css)) with CSS custom properties for `paper` and `terminal` ANSI palettes and zero UI frameworks.
- **Content Collections**: Type-safe Markdown collections with Zod schemas defined in [content.config.ts](src/content.config.ts).

### Directory Layout

```text
.
├── DESIGN.md                        # Design rationale & UI notes
├── EDITORIAL.md                     # Complete authoring guide (editions, tags, figures, pull quotes, letters)
├── README.md                        # Project overview & workflow
├── astro.config.mjs                 # Static Astro config (site: https://stubbornape.com)
├── package.json
├── public/
│   ├── _headers                     # Cloudflare static-asset headers (immutable cache for /_astro/*)
│   ├── favicon.svg                  # Retro terminal >8| emoticon favicon
│   ├── favicon-32x32.png            # 32x32 PNG favicon fallback
│   └── apple-touch-icon.png         # 180x180 square touch icon
├── scripts/
│   ├── audit-dist.mjs               # Serves dist/ via `astro preview` and runs the layout audit against it
│   ├── check-content.mjs            # Cross-file content integrity checker (IDs, dates, refs, tags, lead)
│   ├── layout-audit.mjs             # Headless Chrome CDP layout audit (360px, 390px, 1280px)
│   └── newsletter-push.mjs          # Zero-dep Buttondown API draft/schedule script (reads dist/e/NNN.txt)
└── src/
    ├── assets/topics/               # Article images optimized to WebP at build time
    ├── content.config.ts            # Zod schemas: members, areas, topics, editions, letters
    ├── content/
    │   ├── areas/                   # 3 Boards (craft, tools, culture)
    │   ├── editions/                # Edition metadata & straps (039.md .. 042.md)
    │   ├── letters/                 # Queued reader letters & optional editorial replies
    │   ├── members/                 # Writer profiles (.plan, role, .sig): graham, shane, andreia
    │   └── topics/                  # Numbered articles (001-mbse-bbs.md .. 014-chess-tui.md)
    ├── data/
    │   ├── fortunes.txt             # Standard %-delimited BSD fortune cookie file
    │   ├── tags.ts                  # Curated cross-board subject tag allowlist & metadata
    │   └── vectors/                 # Plain-text `.vec` wireframe & ASCII-graph recipes
    ├── dev/
    │   └── VectorStudio.astro       # Dev-only /_vectors workbench (injected only in `astro dev`)
    ├── components/
    │   ├── BackIssuesView.astro     # 3-month interactive calendar, monthly editions, global search
    │   ├── DropCapProse.astro       # Injects figure plates, pull quotes, floated ASCII art, drop caps, and >8| end mark
    │   ├── EditionComplete.astro    # Complete full-text edition view with TOC (no Read more)
    │   ├── EditionNewsletter.astro  # Front Page broadsheet layout & dynamic Lead/column balancing
    │   ├── SubscribeForm.astro      # Pure-HTML utilitarian newsletter signup form
    │   ├── SubscribeStrip.astro     # One-line subscribe strip used on /e/[edition] and /latest
    │   ├── TopicRow.astro           # Shared ledger row for /b/[board], /tag/[tag], and /~[handle]
    │   └── VerdictLine.astro        # Optional end-of-review word-only verdict tearline
    ├── layouts/
    │   └── BaseLayout.astro         # Masthead, nav, theme/font/meta, scissors rule, fortune EOF footer
    ├── pages/
    │   ├── index.astro              # Front Page (Latest Edition broadsheet + Explore strip)
    │   ├── latest.astro             # Permalink view of the latest edition
    │   ├── boards.astro             # BBS boards directory (latest 3 per board + tags index)
    │   ├── letters.astro            # Newsprint Letters to the Editor column
    │   ├── colophon.astro           # SYSTEM.INFO spec sheet & 88x31 ASCII badge grid
    │   ├── subscribe.astro          # Plain-text Wednesday newsletter details & signup
    │   ├── 404.astro                # Custom "No carrier" 404 page
    │   ├── fortunes.json.ts         # Static fortune cookie JSON array
    │   ├── search.json.ts           # Static global search index across all topics
    │   ├── rss.xml.ts               # Full-text RSS 2.0 feed
    │   ├── archive.astro            # Default Back Issues view (current month)
    │   ├── archive/[ym].astro       # Static month archive pages (/archive/YYYY-MM)
    │   ├── ~[handle].astro          # Unix finger-style writer .plan page
    │   ├── b/[board].astro          # Individual board ledger (amber > prompt + gutter IDs)
    │   ├── tag/[tag].astro          # Cross-board subject tag ledger (amber # + gutter IDs)
    │   ├── tag/[tag]/rss.xml.ts     # Per-tag RSS 2.0 feed (/tag/<tag>/rss.xml)
    │   ├── e/[edition].astro        # Complete full-text edition view with TOC & Prev/Next links
    │   ├── e/[edition].txt.ts       # Plain-text edition digest (ready for newsletter delivery)
    │   ├── t/[id].astro             # Full topic reader + figure plates + letters tie-back
    │   └── raw/[id].txt.ts          # Plain-text UTF-8 endpoint for each topic
    ├── styles/
    │   └── bbs.css                  # Paper & Terminal themes, broadsheet grid, calendar, plates, BBS scan
    └── utils/
        ├── asciiArt.ts              # Night owl house mark, 88x31 badges, art key resolver
        ├── vectorArt.ts             # Loads and compiles src/data/vectors/*.vec via vectorCompiler
        ├── vectorCompiler.ts        # Shared plain-text .vec compiler (3D meshes, 2D graphs, ASCII modes)
        ├── calendar.ts              # Monday-first 3-month calendar builder
        ├── dropCap.ts               # 36-glyph (A-Z, 0-9) 3-line Unicode half-block font
        ├── figures.ts               # Automated FIG. XXX.YY archival plates & raw/RSS image handling
        ├── fortunes.ts              # BSD % fortune parser
        ├── poll.ts                  # NODE_NAME, NODE_STRAP, Wednesday scheduler, preview truncation
        ├── pullQuotes.ts            # > [!pull] left-gutter pull quotes & raw/RSS ASCII rule formatting
        └── rss.ts                   # Shared RSS 2.0 XML builder (site & per-tag feeds)
```

---

## Publishing & Mail Run Workflow

1. **Add a post**: Create `src/content/topics/NNN-slug.md`:

   ```markdown
   ---
   msgId: 15
   title: "Post Title"
   excerpt: "One-line broadsheet deck / summary."
   edition: 43
   lead: true          # optional: force as the edition's Lead story
   art: "editorial"    # optional: 'owl' / 'editorial' / 'graph' / etc.
   author: graham
   area: craft
   tags: ["essay", "writing", "linux"] # first tag is the lead badge (e.g. essay, dispatch, oped, interview, reply)
   publishedAt: "2026-12-23"
   ---

   Body prose in Markdown...
   ```

2. **Add screenshots / images**: Place images in `src/assets/topics/` and embed with plain Markdown (`![alt](../../assets/topics/file.jpg "Caption")`). They are automatically optimized to WebP and numbered sequentially across each edition as `FIG. NNN.01`, `FIG. NNN.02`, … in HTML and `[FIG. NNN.01: Caption]` in `/raw/<id>.txt`, `/e/<edition>.txt`, and RSS (falling back to `FIG. 01` if a post has no `edition`).
3. **Add pull quotes (sparingly)**: Prefix a Markdown blockquote with `[!pull]` (with an optional `-- Attribution` line at the end) to render a left-gutter ASCII double-quote pull quote on the post page and an ASCII-ruled quote in `/raw/<id>.txt` and RSS:

   ```markdown
   > [!pull]
   > Granular synthesis is the audio equivalent of blasting pixels onto a blank canvas.
   > -- ~graham
   ```
4. **Publish letters**: Add incoming reader mail to `src/content/letters/NNN-slug.md` without `publishedAt` while queued; add `reply` (if responding) and `publishedAt` when ready for the next Wednesday sync.
5. **Cut a new edition**: Create `src/content/editions/NNN.md` with `edition`, `title`, `deliveredAt`, and a Markdown body below `---` for the editorial intro/strap (rendered on `/`, `/e/NNN`, `/latest`, `/e/NNN.txt`, and `/archive`). The Front Page, `/latest`, and Colophon automatically pick up the highest-numbered edition.

For the full reference — all frontmatter fields, board tie-breakers, curated tags & restart notes, `art:` woodcut keys, `FIG. XXX.YY` image captions, `> [!pull]` pull quotes, letters queuing, and fortunes — see **[EDITORIAL.md](EDITORIAL.md)**.

---

## Local Development

```sh
npm install
npm run dev                   # local dev server (http://localhost:4321)
npm run dev -- --host 0.0.0.0 # accessible on local LAN
npm run build                 # outputs static site to ./dist
npm run preview               # preview the built ./dist directory
npm run check                 # runs check:content && build && audit:dist (audits the built dist/ via astro preview)
npm run check:content         # validates uniqueness, dates, cross-refs, tags, and lead flags
npm run audit:layout          # headless Chrome audit against the running dev server (360px, 390px, 1280px)
npm run audit:dist            # same audit against a fresh `astro preview` of ./dist
npm run newsletter:draft -- --dry-run # preview Buttondown email from built dist/e/NNN.txt
```

See [EDITORIAL.md](EDITORIAL.md) for the complete authoring & formatting guide and [DESIGN.md](DESIGN.md) for the design rationale and UI trade-offs.

---

## License

- **Source code & documentation:** GNU AGPL-3.0-or-later ([LICENSES/AGPL-3.0.txt](LICENSES/AGPL-3.0.txt))
- **Editorial content:** Creative Commons BY-NC-SA 4.0
- **Reader letters & third-party material:** Remain with their respective authors and projects

See [LICENSE.md](LICENSE.md) for exact paths and exclusions.
