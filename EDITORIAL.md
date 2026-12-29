# Editorial & Authoring Guide

This guide documents how content, editions, images, pull quotes, tags, letters, and writer profiles are authored for **stubborn ape** (`https://stubbornape.com`). All schemas are enforced at build time in [src/content.config.ts](src/content.config.ts).

---

## 1. Editions (`src/content/editions/NNN.md`)

Each Wednesday issue lives in `src/content/editions/NNN.md` (zero-padded to 3 digits for readability, e.g. `042.md`).

```markdown
---
edition: 42
title: "Linked Markdown, Granular Sound & SSH Chess"
deliveredAt: "2026-12-16"
---

Three dispatches from Wednesday's mail run: local Markdown graphs in `Obsidian`, granular sound design in `EmissionControl2`, and terminal `Chess-TUI`.
```

### Fields & behavior
- **`edition`** *(number, required)*: Issue number. The **Front Page** (`/`), `/latest`, and `/colophon` automatically pick the highest-numbered edition — no constants to edit.
- **`title`** *(string, required)*: Headline displayed beneath the edition folio.
- **`deliveredAt`** *(string, `YYYY-MM-DD`, required)*: Delivery date shown in the edition folio and highlighted in amber on the Back Issues 3-month `cal` calendar.
- **Markdown body (editorial intro / strap)**: Everything below the closing `---` is rendered automatically in four places:
  1. **Front Page (`/`)**: Full Markdown above the two-column spread (`.broadsheet-intro`).
  2. **Complete Edition (`/e/NNN` & `/latest`)**: Full Markdown above the table of contents.
  3. **Plain-text digest (`/e/NNN.txt`)**: Printed verbatim beneath the issue header (ready for plain-text email newsletters).
  4. **Back Issues (`/archive`)**: Collapsed to a single plain-text strap line beneath the edition title (inline backticks stripped).

### Lead story selection
On both the Front Page broadsheet and the Complete Edition view, stories are ordered with the Lead story first, chosen in this order:
1. First topic in the edition with `lead: true`.
2. Otherwise, first topic whose primary tag (`tags[0]`) is `"essay"`.
3. Otherwise, longest topic by body word count (excluding images and pull quotes).

On `/`, the Lead story gets the Unicode half-block drop cap and right-floated `.vec` wireframe SVG, paired with companion post previews in the right column (on 5+ post editions, overflow companions flow beneath the lead in the left column). On `/e/NNN` and `/latest`, every story renders in full with no `Read more` truncation.

---

## 2. Posts (`src/content/topics/NNN-slug.md`)

```markdown
---
msgId: 15
title: "Post Title"
excerpt: "One-line broadsheet deck / summary."
category: "Knowledge editor"          # optional: shown as KIND in the /t/<id> margin dossier card & raw .txt
projectUrl: "https://example.org"     # optional: shown as a shortened LINK ↗ in the /t/<id> dossier card, /e/<ed> byline & raw .txt
edition: 43                           # optional: assigns post to an edition
lead: true                            # optional: force as the edition's Lead story
art: "editorial"                      # optional: override the .vec wireframe illustration (or 'owl' / 'editorial')
author: graham                        # matches src/content/members/<id>.md
area: craft                           # craft | tools | culture
tags: ["essay", "writing", "linux"]   # 1–4 curated tags; first tag is the lead badge
publishedAt: "2026-12-23"             # YYYY-MM-DD
updatedAt: "2026-12-24"               # optional: shown as "(upd. YYYY-MM-DD)" on /t/<id>
inResponseTo: 6                       # optional: links RE #<id> in the /t/<id> dossier card and "Letters & responses"
replies:                              # optional inline margin notes on /t/<id>
  - from: "~graham"
    date: "2026-12-23 (margin note)"
    body: "Short follow-up note."
---

Body prose in Markdown...
```

### The three Boards (`area`)
Matches the masthead strap **`craft, tools & culture`**:
- **`craft`** (`01`): Techniques, workflows, making, synthesis methods, and how good work gets built.
- **`tools`** (`02`): Software, hardware, instruments, terminal utilities, and durable things built to be used.
- **`culture`** (`03`): Books, music, games, small-web history, and how we live and think alongside our tools.

*Tie-breaker:* about the object itself → `tools`; about the method or making → `craft`; about works, ideas, or life around them → `culture`.

### Curated Tags (`tags`)
Tags are enforced against the allowlist in [src/data/tags.ts](src/data/tags.ts) (**1 to 4 tags per post**):
- **Form tags** (`group: 'form'`): `essay`, `dispatch`, `oped`, `interview`, `reply`
- **Subject tags** (`group: 'subject'`): `music`, `small-web`, `bbs`, `terminal`, `writing`, `games`, `linux`, `hardware`

**Conventions:**
- Put the **form tag first** (`tags[0]`). `tags[0]` is displayed as the single green monospace badge (`[essay]`, `[dispatch]`, `[reply]`, etc.) on the Front Page, `/boards`, `/b/[board]`, `/tag/[tag]`, `/~[handle]`, and as the green first tag on `/t/[id]`.
- Secondary tags stay **off the Front Page** to keep the broadsheet quiet.
- Every tag automatically generates a cross-board ledger at `/tag/<tag>` and an RSS 2.0 feed at `/tag/<tag>/rss.xml` (only populated tags are listed on `/boards` and in Back Issues' `All tags` dropdown).
- **Adding a new tag:** Add it to `TAG_IDS` and `TAG_META` in [src/data/tags.ts](src/data/tags.ts). Because `src/content.config.ts` imports `TAG_IDS`, **restart `npm run dev`** after editing `src/data/tags.ts` so Astro reloads the updated Zod schema cleanly.

### Optional wireframe vector illustrations (`art` & `.vec` files)
By default, posts display a stark 1980s wireframe SVG compiled from plain-text recipes in **`src/data/vectors/<key>.vec`** by the shared house-style compiler [src/utils/vectorCompiler.ts](src/utils/vectorCompiler.ts) (fixed `180×120` canvas, `non-scaling-stroke`, theme ANSI classes `amber`, `cyan`, `green`, `magenta`). You can override a post's illustration with `art:` using any filename stem in `src/data/vectors/`:

`graph`, `granular`, `chess`, `wad`, `radar`, `bbs`, `modular`, `diskgraph`, `gopher`, `arcade`, `manuscript`, `rss`, `sysex`, `bookmarks`, `engine`, `ansi-draw`, `craft`, `tools`, `culture`, `default`.

*(The ASCII **night owl** mark is preserved for `art: "owl"` / `art: "editorial"` and the `/letters` page header; the main site ape mark and 88×31 badges also stay ASCII.)*

#### `.vec` file syntax
Each file is plain, Git-diffable text with comments (`# ...`) and any mix of directives:

- **Header**: `label <accessible text>`, `camera rx=<n> ry=<n> rz=<n> dist=<n> scale=<n> cx=<n> cy=<n>`
- **3D primitives** (optional trailing color `amber|cyan|green|magenta`):
  - `v <id> x,y,z` and `e <id1> <id2> [color]` — named vertices and edges
  - `box cx,cy,cz hw,hh,hd [color]` — wireframe rectangular prism
  - `line x1,y1,z1 -> x2,y2,z2 [color]` — single 3D segment
  - `poly p1 p2 ... [closed] [color]` — 3D polyline / polygon
  - `ring cx,cy,cz radius sides [phase=] [plane=xz|xy|yz] [color]`
  - `loft r1@y1 r2@y2 ... [sides=4|6|8] [cx=] [cz=] [phase=] [color]` — stacked coaxial rings with struts
  - `diamond <id|x,y,z> [r=3.5] [color]`, `quad <p1> -> <p2> [droop=30] [color]`, `arc <id|x,y,z> r=<px> [from=-55] [to=55] [color]`
- **2D node graphs**: `node <id> <x> <y> [r=2.4] [color]` and `link <id1> <id2> [color]`
- **ASCII block modes** (closed by `end`):
  - `ascii-graph` — draw nodes with `a/A` (amber), `c/C` (cyan), `g/G` (green), `m/M` (magenta); uppercase makes a larger hub dot; connect neighbouring nodes with `-`, `|`, `/`, `\`.
  - `ascii-terrain [zspan=2.0] [xspan=4.0] [height=1.4] [color=amber]` — rows of digits `0`–`9` (or `.`) projected as receding 3D wireframe wave ridges.

```text
label ASCII terrain sketch
camera rx=0.45 ry=-0.25 dist=4.2 scale=165 cx=90 cy=78

ascii-terrain zspan=2.0 xspan=4.0 height=1.4 color=amber
0012310
0248520
0136210
end
```

#### Local `/_vectors` workbench (dev only)
Run `npm run dev` and open **`http://localhost:4321/_vectors`** (substitute your port if using `--port`, e.g. `4322`) to browse every `.vec` file side by side, tweak 3D `camera` angles with live sliders, **click-and-drag 2D graph nodes** (like `graph.vec`), load ASCII graph/terrain starters, and click **`[save file]`** (or press **`Cmd/Ctrl+S`**) to overwrite `src/data/vectors/<key>.vec` directly via the dev-only `POST /__vec-save` middleware (or rename the filename input to save a new one). You can also `[copy .vec]` or `[download]`. The `/_vectors` route and save endpoint are dev-only and excluded from production `dist/` builds.

---

## 3. Images & Archival Figure Plates (`FIG. XXX.YY`)

1. Place source images inside **`src/assets/topics/`** (e.g. `src/assets/topics/012-obsidian-workspace.jpg`).
2. Embed each image as a **standalone Markdown paragraph** with relative path, alt text, and optional quoted title caption:

   ```markdown
   ![Obsidian desktop workspace showing the vault file tree](../../assets/topics/012-obsidian-workspace.jpg "Obsidian's three-pane workspace showing local Markdown files and outgoing links.")
   ```

### What happens automatically
- **Optimization**: Astro's built-in image pipeline optimizes local assets to WebP in `dist/_astro/`.
- **Numbering**: Standalone image paragraphs are wrapped in `<figure class="plate">` and numbered sequentially across each edition in story order (Lead first, then remaining stories by `msgId` ascending) as **`FIG. 042.01`**, **`FIG. 042.02`**, etc. (handled by [src/utils/figures.ts](src/utils/figures.ts)). Posts without an `edition` fall back to `FIG. 01`, `FIG. 02`, ….
- **Caption**: Uses the Markdown `"title"` string if present, falling back to `alt` text (HTML entities are normalized cleanly and duplicate `title` attributes are stripped from `<img>`).
- **Layout**: Image fills the `65ch` reading column inside a crisp frame with a dashed caption divider below. On desktop (`> 960px`), `FIG. 042.01` sits in the **left gutter** and links directly to the full-size image; on screens `<= 960px`, it collapses above the image.
- **Plain-text & RSS parity**: In `/raw/<id>.txt`, `/e/<ed>.txt`, `/rss.xml`, and `/tag/<tag>/rss.xml`, images become `[FIG. 042.01: Caption]`. Standalone image lines are stripped from Front Page previews and reading-time word counts.

---

## 4. Pull Quotes (`> [!pull]`)

Use pull quotes **sparingly** to highlight a sharp sentence on individual story pages and complete editions. Prefix a Markdown blockquote with `[!pull]` (with an optional `-- Attribution` line at the end):

```markdown
> [!pull]
> Granular synthesis is the audio equivalent of copying a group of closely positioned pixels in a video, mixing their relative locations up, changing their color, and blasting them onto a blank canvas.
> -- ~graham
```

- **Opening & closing marks**: Renders an unboxed serif quote between dashed top/bottom rules, with a 3-line amber half-block opening quote (`“`) in the **left gutter** (collapsing above the text below `960px`) and a matching 180°-rotated closing quote (`”`) tucked inline right after the final word.
- **Standard blockquotes**: Any `>` blockquote *without* `[!pull]` continues to render as a regular italic left-bordered blockquote.
- **Plain-text & RSS parity**: In `/raw/<id>.txt`, `/e/<ed>.txt`, and RSS feeds, `> [!pull]` becomes a `- - -` ASCII-ruled quote (with `  -- Attribution` if provided) without leaking `[!pull]` ([src/utils/pullQuotes.ts](src/utils/pullQuotes.ts)).
- **Previews & reading time**: `> [!pull]` blocks are automatically stripped from excerpts, Front Page previews, and reading-time word counts so quoted words are never double-counted.

### Optional Review Verdict (`verdict:`)
For reviews, add an optional **Verdict** tearline at the end of the post (kept off the Front Page and omitted entirely when unset):

```yaml
verdict:
  rating: "essential"   # "skip" | "mixed" | "recommended" | "essential"
  note: "Local Markdown plus a live link graph—worth a permanent slot." # optional
```

| `rating` | Rendered label | Meaning |
| :--- | :--- | :--- |
| `skip` | `SKIP` | Skip — not worth your time (coral) |
| `mixed` | `MIXED` | Mixed — interesting with caveats (cyan) |
| `recommended` | `RECOMMENDED` | Recommended (green) |
| `essential` | `ESSENTIAL` | Essential (amber) |

Renders cleanly at the end of the review above the author `.sig` on `/t/[id]` (and above the story footer on `/e/[edition]` and `/latest`), with matching `- - -` ASCII-ruled parity in `/raw/<id>.txt`, `/e/<edition>.txt`, and RSS ([src/utils/verdict.ts](src/utils/verdict.ts)).

---

## 5. Letters to the Editor (`src/content/letters/NNN-slug.md`)

Reader correspondence sent to `letters@stubbornape.com` is stored as Markdown in `src/content/letters/`:

```markdown
---
letterId: 4
subject: "Short subject line"
from: "Reader Name"
location: "City"          # optional
receivedAt: "2026-12-17"
publishedAt: "2026-12-23" # omit while queued; add when publishing on a Wednesday sync
inResponseTo: 12          # optional: ties letter back to /t/012
reply:                    # optional selective editorial reply
  by: graham              # writer handle, or "eds" for "Eds. reply:"
  body: |
    Reply prose (blank lines create separate paragraphs).
---

Letter body in Markdown...
```

- Leave `publishedAt` out to hold a letter in the repository queue until the next Wednesday edition sync.
- Letters with `inResponseTo` automatically appear under *Letters & Responses* on the corresponding `/t/<id>` page.

---

## 6. Writers (`src/content/members/<handle>.md`) & Fortunes

- **Writers**: Each contributor has a handle file in `src/content/members/` powering `/~<handle>` (Unix `finger`-style `.plan` page), bylines, and `.sig` footers:
  ```markdown
  ---
  handle: graham
  name: Graham Morrison
  joined: "2026-10-01"
  role: "sysop"
  sig: |
    Graham Morrison (~graham)
    short signature lines here
  ---

  Markdown body rendered as `.plan`...
  ```
- **Fortunes**: Quotes printed quietly above `[EOF · stubborn ape]` come from standard `%`-delimited entries in [src/data/fortunes.txt](src/data/fortunes.txt), served via `/fortunes.json` and rotated on each page refresh from `sessionStorage`.

---

## 7. Pre-Publish Checklist

```sh
npm run check        # runs check:content && build && audit:dist (audits the built dist/ via astro preview)
npm run check:content # validates unique IDs, YYYY-MM-DD dates, cross-refs, tags, and lead flags
npm run build        # validates Zod schemas, optimizes images, builds static site + .txt/RSS feeds
npm run audit:layout # checks overflow, clipping, overlaps, images, and active nav at 360px, 390px, 920px, and 1280px (against the running dev server)
npm run newsletter:draft -- --dry-run # previews latest edition email for Buttondown (no API call)
npm run newsletter:draft              # pushes latest edition as a Buttondown draft (requires BUTTONDOWN_API_KEY)
```

### Buttondown Newsletter Automation
Add `BUTTONDOWN_API_KEY=<your-key>` to a local gitignored `.env` file (or export it in your shell), build the site with `npm run build`, and run:

- `npm run newsletter:draft -- 042 --dry-run` — preview exact subject, status, and body locally.
- `npm run newsletter:draft -- 042` — create a **draft** in Buttondown (default; checks for duplicate subjects first).
- `npm run newsletter:draft -- 042 --schedule` — schedule send for the edition's `deliveredAt` date at `02:00:00Z` (refuses past dates).
- `npm run newsletter:draft -- 042 --raw` — send `dist/e/042.txt` verbatim instead of the default fixed-width inline-styled HTML.

*(Note: After editing `src/content.config.ts` or `src/data/tags.ts`, restart `npm run dev` so the dev server picks up the new schema.)*
