# Design Document: Stubborn Ape (`stubbornape.com`)

## 1. Core Concept

A small, invite-only static publication (`stubborn ape // craft, tools & culture`) that pairs the **calm, batched, human-scaled culture** of late-1980s/1990s BBSes (specifically The WELL) and **FidoNet** with **modern readability, accessibility, and newspaper broadsheet structure**.

Everyone can read. Only contributors with commit access to the repository can publish. There are no user accounts, no live comment boxes, no algorithms, and no tracking.

---

## 2. Meaningful Constraints vs. Artificial Limitations

Every constraint we keep should **actively improve writing, reading, or community**—never exist purely to make the site harder to use for nostalgia's sake.

### Keep (Beneficial Constraints)
1. **Batching Over Streaming (Wednesday Editions)**
   - The site rebuilds and publishes once a week (**Wednesday at 02:00 UTC**), with nothing modified in between drops.
   - *Benefit*: Removes the pressure of real-time publishing and compulsive refreshing. What's there is there—delivered as a finite edition you can finish reading.
2. **Curated Membership (Git as Roster)**
   - Only repository contributors publish (`graham`, `shane`, `andreia`), using Unix `~handle (Full Name)` identity across the site.
   - *Benefit*: High signal, real accountability, and zero account/moderation overhead.
3. **Unified Curated Tags & Dated Updates**
   - Topics carry schema-enforced form/subject tags (`[essay]`, `[dispatch]`, `[oped]`, `[interview]`, `[reply]`, plus curated subjects) and dated addenda.
   - *Benefit*: Clear editorial framing while keeping room for honest updates and follow-ups.
4. **Slow Correspondence (`/letters`)**
   - Instead of reflexive live comments, readers write to `letters@stubbornape.com`. Letters sit queued in Git without `publishedAt` until an editor sets `publishedAt` (with an optional selective reply) for a Wednesday edition sync.
   - *Benefit*: Thoughtful newsprint correspondence without comment-box noise.
5. **No Attention Traps**
   - No infinite scroll, no analytics, no popups, no engagement metrics, no algorithmic "recommended" feeds.

### Avoid (Artificial Limitations)
- **Monospace default with proportional options**: Default to monospace across both the *BBS identity layer* (masthead, metadata headers, message IDs, timestamps, `.sig` blocks, calendar, hairline rules) and article prose for an authentic bulletin board feel, with instant `[mono/serif/sans]` and `[light/dark]` toggles in the header for readers who prefer serif or sans on longer essays.
- **No artificially narrow everything**: Keep long-form prose at an ergonomically optimal `~65ch` measure, while letting broadsheet spreads, board scan tables, and the 3-month archive calendar breathe across `.shell` (`54rem`).
- **No blind clicking**: Show short excerpts, reading times, and clear metadata in topic lists so readers can browse effortlessly.
- **No illegible image filters**: Technical screenshots render crisp and full-colour inside `1px` archival plate frames (`FIG. 042.01`), paired with dashed monospace captions and left-gutter links rather than destructive dithering.

---

## 3. UI & Visual Language

- **Card-Free Web 1.0 Layout**: Zero shaded cards, rounded panels, or pill boxes. Structure comes from open typography, whitespace, dashed rules, and `8< - - -` tear-off scissors framing the active edition.
- **Dual House Marks**:
  - **Stubborn Ape** (`d(\o o/)b`) anchors the masthead alongside `stubborn ape // craft, tools & culture`, `"new edition every wednesday - nothing in between"`, and `"next edition arrives wed ..."`. The matching sideways brow **`>8|`** serves as both the `16×16` browser-tab favicon and a quiet inline end-of-story tombstone tucked after the final sentence of article prose.
  - **Night Owl** (`(o,o)`) is preserved as a house emblem on the newsprint `/letters` page and for `art: editorial` / `art: owl` posts.
- **Plain-Text `.vec` Vector Illustrations**: Post spot illustrations are authored in Git-diffable plain-text files (`src/data/vectors/*.vec`) supporting 3D primitives (`box`, `loft`, `ring`, `poly`, `line`, `arc`, `quad`), 2D `node`/`link` graphs, and handmade `ascii-graph` / `ascii-terrain` blocks. One shared compiler ([src/utils/vectorCompiler.ts](src/utils/vectorCompiler.ts)) enforces the house style (`180×120` viewBox, `non-scaling-stroke`, ANSI theme tokens, zero fills) across the whole site. A dev-only workbench at `/_vectors` provides live camera sliders and drag-to-edit graph nodes without shipping anything to `dist/`.
- **Broadsheet Front-Page Edition (`/`)**: Opens with the centered dateline folio and editor's note directly beneath the top `8<` scissors rule above a two-column spread: 1 Lead post (with Unicode half-block drop cap and right-floated `.vec` wireframe SVG) paired with companion post previews separated by a `· · ·` dinkus (on 5+ post editions, overflow companions spill beneath the lead in the left column), plus a 5-row `Explore` strip (`Subscribe`, `Editions`, `Letters`, `Boards`, `Writers`) below the bottom scissors.
- **Archive Without Infinite Scroll (`/archive`)**: Centered `65ch` reading column with left-gutter `#NNN` edition numbers/dates and an interactive 3-month `cal` calendar (`Prev | [Current] | Next`) showing delivered amber dates and amber-underlined upcoming Wednesdays, scoping the Editions ledger strictly to the selected middle month, paired with lazy static `/search.json` global search.
- **Boards Directory & Curated Tags (`/boards`, `/b/[board]`, `/tag/[tag]`)**: Standard `<h1>` heading matching Letters and Colophon with a dashed intro strip, left-gutter `#NNN` message IDs, and latest-3-posts terminal scan blocks across the three boards (**`craft`**, **`tools`**, **`culture`**), plus a schema-enforced curated subject tag index (`/tag/[tag]`) with per-tag RSS feeds (`/tag/[tag]/rss.xml`). Keep tags off the Front Page broadsheet.
- **Archival Figure Plates & Pull Quotes (`/t/[id]`)**: Plain Markdown images optimize to WebP and automatically wrap into text-width `<figure class="plate">` frames with clickable left-gutter `FIG. XXX.YY` (edition.image) labels linking to the full-size image, dashed caption dividers, and `[FIG. XXX.YY: ...]` parity in `/raw/<id>.txt`, `/e/<edition>.txt`, and `/rss.xml`. Sparing `> [!pull]` pull quotes share the same left-gutter geometry with an opening half-block `“`, inline tucked `”`, and ASCII-ruled parity in raw text and RSS.
- **Unified Curated Tags**: Replaces a separate status field with schema-enforced `tags` covering both form (`essay`, `dispatch`, `oped`, `interview`, `reply`) and subject (`music`, `small-web`, `bbs`, `terminal`, `writing`, `games`, `linux`, `hardware`). `tags[0]` acts as the green lead badge on the Front Page and ledgers, while all other tags stay off the Front Page.
- **Optional Review Verdict (`verdict:`)**: Reviews may include an optional word-only Verdict tearline (`skip` → `SKIP`, `mixed` → `MIXED`, `recommended` → `RECOMMENDED`, `essential` → `ESSENTIAL`, plus an optional one-line `note`) cleanly at the end of `/t/[id]` above the author `.sig`, on complete editions, and in `/raw/<id>.txt`, `/e/<edition>.txt`, and RSS—kept off the Front Page so readers finish the piece before the verdict.
- **Fortune EOF Footer**: Static `%`-delimited `src/data/fortunes.txt` cookies served via `/fortunes.json` and rotated quietly above `[EOF · stubborn ape]`.

---

## 4. Information Architecture & Routes

| Route | Purpose |
| :--- | :--- |
| `/` | **Front Page**: Single-screen two-column **Latest Edition** broadsheet + quiet 5-row **Explore** strip. |
| `/latest` | **Latest Edition (Complete)**: Full-text readable copy of the latest edition (no `Read more`) with TOC, `/e/[edition].txt` link, and canonical URL pointing to `/e/[edition]`. |
| `/e/[edition]` & `/e/[edition].txt` | **Complete Edition & Plain-Text Digest**: Full-text web edition (`#039`–`#042`) with `Prev / Next` navigation, plus a plain-text UTF-8 edition digest ready for newsletter delivery. |
| `/archive` & `/archive/[ym]` | **Back Issues**: Centered `65ch` column with left-gutter `#NNN` edition numbers, interactive 3-month `cal` release calendar, monthly editions with straps, lazy `/search.json` search, and Writers roster. |
| `/boards` | **Boards Directory**: BBS-styled message rooms matching Letters/Colophon column width and heading, showing the latest 3 dispatches per board with left-gutter `#NNN` IDs. |
| `/b/[board]` | **Board Ledger**: Centered `65ch` column, amber `>` prompt heading, description, and all posted topics with left-gutter `#NNN` IDs. |
| `/tag/[tag]` & `/tag/[tag]/rss.xml` | **Tag Ledger & Feed**: Centered `65ch` column, amber `#` heading, cross-board curated tag view (`#music`, `#small-web`, `#bbs`, etc.) with left-gutter `#NNN` IDs, and dedicated RSS 2.0 feed. |
| `/t/[id]` | **Post Reader**: Optional standfirst strap, 1-line byline, right-straddling margin dossier card (`KIND`, shortened `LINK ↗`, `#NNN` `RE`, `TAGS`), drop cap, left-floated paragraph-2 `.vec` wireframe SVG, `FIG. XXX.YY` image plates, inline `>8|` tombstone, optional word-only verdict, `.sig`, letter tie-backs, and serial nav. |
| `/letters` | **Letters to the Editor**: Newsprint correspondence column with owl house mark and left-gutter `MAIL #NNN` / `└── #NNN` thread connectors, queued until published on Wednesday syncs. |
| `/~[handle]` | **Member `.plan` Page**: Unix `finger`-inspired profile (`~graham`, `~shane`, `~andreia`) with `.plan`, `.sig`, and authored topics. |
| `/raw/[id].txt` | **Plain-Text Endpoint**: Clean ASCII/UTF-8 text version of each topic. |
| `/colophon` | **Colophon**: 1990s BBS `SYSTEM.INFO` spec sheet, Wednesday schedule, and 88×31 ASCII badge grid. |
| `/subscribe` | **Subscribe**: Weekly plain-text newsletter contract (Wednesday `02:00 UTC`, zero tracking), sample `.txt` link, and RSS alternative. |
| `/404` | **Not Found**: Custom `No carrier` recovery page (`noindex, nofollow`) linking back to Front page, Back issues, Boards, and Letters. |
| `/_vectors` *(dev only)* | **Vector Studio**: Local gallery and live `.vec` editor with 3D camera sliders, drag-to-edit 2D graph nodes, ASCII starters, and `[save file]` (`Cmd/Ctrl+S`) overwriting `src/data/vectors/*.vec` via dev-only middleware (excluded from production `dist/`). |
| `/rss.xml` | **RSS 2.0 Feed**: Full-text static XML feed updated on each Wednesday edition. |
