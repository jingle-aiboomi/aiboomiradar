# AIRadar Weekly — deploy notes

Generated 10 Nov 2026. This repo is the AIRadar Weekly redesign on top of the
existing 160-company archive.

## Files changed since what is live now

| File | Change |
|---|---|
| `index.html` | AIRadar Weekly section, ONE '27 ticker, reordered sections, compressed Milestone 100, credit line removed |
| `styles.css` | styles for the ticker, the weekly dispatch section, the weekly pill and the modal edition footer |
| `app.js` | weekly renderer, series filter, edition-aware sort, edition footer in the company modal |
| `data/companies.json` | 160 → 165. Adds #161–165 and the `edition` / `edition_pos` fields |
| `data/content.json` | hero and section copy rewritten for Weekly, em dashes removed |
| `data/editions.json` | **new file.** One record per weekly edition |
| `scripts/sync-content.js` | adds a `SKIP_CONTENT_SYNC` escape hatch (see below) |

Nothing else changed. `netlify.toml`, `package.json`, the other scripts and all
six files in `assets/` are untouched.

## Netlify environment variables

Both of these must be set before the first deploy.

    SKIP_NOTION_SYNC=true
    SKIP_CONTENT_SYNC=true

The build chain still runs `sync-notion.js` and `sync-content.js`. Without these
two flags the build pulls from Notion and overwrites `data/companies.json` and
`data/content.json`, which would wipe #161–165, the edition fields and all of the
new page copy. `SKIP_CONTENT_SYNC` did not exist before today and is added here.

Notion has been frozen at #146 since it hit its free block limit, so it is not a
usable source for these files right now.

## Adding next week's edition

Two edits, no code changes:

1. `data/editions.json` — bump `n`, set `date` / `iso`, set `url` to the post,
   list the five `seq` numbers. Leave `theme` and `hook` as `""` unless you have a
   genuine theme that week; the page writes its own headline from the five
   companies when they are empty.
2. `data/companies.json` — append the five companies with the next `seq` numbers,
   each carrying `"edition": <n>` and `"edition_pos": 1..5`.

## Local check

    python3 -m http.server 8899

The page needs to be served over HTTP, not opened as a file, because it fetches
the three JSON files at runtime.

---

# Update — 11 Nov 2026

Three files changed since the deploy that is currently live. No data files
changed, so nothing about the 165 companies or the edition moves.

| File | Change |
|---|---|
| `index.html` | section renamed to "On the Radar"; reveal control added under the grid; palette and empty-state wording |
| `styles.css` | custom chevron on the filter dropdowns; styles for the reveal control |
| `app.js` | progressive reveal; "signals" renamed to "companies" in the counts |

The environment variables are unchanged: `SKIP_NOTION_SYNC=true` and
`SKIP_CONTENT_SYNC=true` both stay set.

## What changed, in detail

**Filter dropdowns.** The native select arrow sat hard against the right edge.
The selects now use `appearance:none` with an inline SVG chevron, 12px in from the
edge, with 32px of right padding so the label never runs into it.

**Progressive reveal.** Unfiltered, the grid opens on eight full rows and
`+ Show 24 more` reveals the next batch, with a line underneath saying how many
are left. The batch is sized from the live column count, so it is 32 cards at
1440px and above, 24 at desktop, 16 on a tablet and 8 on a phone, and the last
row is never ragged. Any filter, search, sector chip, year or series shows the
whole result at once and the control disappears entirely, because narrowing is a
deliberate browse. Changing a filter resets the batch. The Milestone, About and
Get Featured sections below the grid are reachable again.

Note for anyone editing `styles.css`: `.more-wrap` sets `display:flex`, which
beats the browser's `[hidden]{display:none}`. The `.more-wrap[hidden]` rule is
what actually hides the control. Removing it brings back a dead button that sits
under filtered results.

**Naming.** "The Signals" is now "On the Radar" everywhere a reader sees it: the
section heading, the count line ("showing 9 of 165 companies"), the command
palette, and both empty states. The brand line "Not noise. Not hype. Just signal."
is kept, since that is the other sense of the word. The `#signals` anchor id and
the `signals_title` / `signals_sub` CMS keys are unchanged, so existing links and
your Notion rows keep working.

---

# Update 2 — 11 Nov 2026

## The build was reverting every copy change

Symptom: the live page kept showing "The Signals" and the old Monday-to-Friday
hero, even though both were corrected in this repo and deployed.

Cause: the build command ran `sync-content.js`, which pulls the Site Copy table
out of Notion and overwrites `data/content.json`. Notion has been frozen at #146
since it hit its free block limit, so it still holds the pre-Weekly copy. Every
build quietly replaced ten committed values:

    meta_title, hero_lede1, hero_lede2, hero_cta1_label,
    signals_title, signals_sub, about_1_body, about_2_body,
    about_3_body, band_body

It was easy to miss because the headings are written by JavaScript at page load.
Anything that reads the HTML without running JS (curl, a link preview, view
source) shows the correct fallback text, while a real browser shows the Notion
value. The two disagreed for days.

`sync-notion.js` did not cause damage only because `SKIP_NOTION_SYNC=true` was
set. `SKIP_CONTENT_SYNC` was added to the script but never set in Netlify, so
the content sync ran every time.

## The fix

`netlify.toml` no longer calls any sync step:

    command = "npm install"

The committed `data/*.json` files are now the source of truth and nothing can
overwrite them at build time. This needs no environment variables, so it cannot
break again by someone forgetting one. The two `SKIP_*` variables are now
harmless either way; leave them set or remove them.

To hand control back to Notion once that workspace is unfrozen, restore the long
build command recorded in the comment inside `netlify.toml`, and bring every
Notion row up to date first, because it will win.

## Also in this round

**Gap above the reveal control.** It sat 20px under the last card. Now 48px of
clearance plus a hairline rule across the grid, so it reads as the end of a
batch rather than a floating button.

**`#signals` anchor renamed to `#radar`.** It was the last visible trace of the
old name, showing in the address bar whenever someone jumped to the directory.
Any old link ending `#signals` still loads the page, it just will not scroll to
the directory.

## 13 Nov: nav matches aiboomi.org

- "Events" and "Programs" are now one "Events & Programs" item, in the desktop nav and in the mobile/tablet menu. It links to https://aiboomi.org/events/ (swap the href in both places in index.html if the main site uses a different page).
- Nav links no longer wrap on small laptops and landscape tablets (961 to 1240px); the search box narrows instead.
- Files changed: index.html, styles.css.

## 13 Nov: footer matches aiboomi.org

- Footer columns and links rebuilt from the live aiboomi.org footer (read in the browser on 13 Nov). SuperBryn (#83) founding year corrected to 2025.
- Files changed: index.html, data/companies.json.

## 13 Nov: no more stale numbers on open

- The hero numbers used to be hard-coded in index.html (114 / 240) and corrected by the script once the data arrived. They are now written into index.html by `scripts/bake.js`, which Netlify runs on every deploy, so they are right from the first paint.
- The three data files are preloaded and fetched together, and the browser may reuse its cached copy on repeat visits.
- Files changed: index.html, app.js, netlify.toml, scripts/bake.js (new).

## 18 Nov: Edition 02 (#166 to #170)

- Prescera Labs, FinStocks AI, Lucio, Kello and UptimeAI added as Edition 02, dated 18 Nov 2026.
- Weekly companies can carry an optional short label in `area` (e.g. "Cybersecurity"). The weekly section shows it instead of the broad sector, and uses it in the auto-written line under the headline.
- Files changed: data/companies.json, data/editions.json, app.js, index.html (counts, rewritten by bake.js on deploy anyway).

## 25 Nov: Edition 03 (#171 to #175)

- Fold, Cloudphysician, Mitigata, Humyn Labs and Mstack added as Edition 03, dated 25 Nov 2026.
- Files changed: data/companies.json, data/editions.json, index.html (counts).

## 25 Nov: AIRadar lists (Anchor 25)

- New section between "This week, #OnTheRadar" and "On the Radar", with the Anchor 25 stamp, intro, criteria and 25 rows that open in place.
- All list content lives in `data/lists.json`. Each list has a `status`:
  - `live`: shown as a tab in the section (the switcher appears once two are live)
  - `soon`: only shown in the hero as a "Soon" chip
  - `hidden`: not shown anywhere
- To launch Emerging 25 or DeepTech 25: add its companies and set `status` to `live`.
- Rows with a `profile` number link to that company's AIRadar write-up.
- New files: lists.js, data/lists.json. Changed: index.html, styles.css, app.js.

## Lists: website link (25 Nov)
Opened rows now show "Visit <domain> ↗" (new tab) before the AIRadar profile link. Changed: lists.js, styles.css, data/lists.json (new `site` field per company).

## Lists: aiboomi.org slider controls (25 Nov)
Square 34x40 arrow buttons with the aiboomi.org arrow icon, and bar indicators (active bar widens) in place of the 01 / 03 counter. Changed: index.html, lists.js, styles.css.

## Cards: quieter edition tag (25 Nov)
"WEEKLY E03" green pill is now a small grey "E03" outline next to the post number (hover: Weekly edition 03). Changed: app.js, styles.css.

## Anchor 25 update (29 Nov)
Synced to sheet v2: in Deccan AI, Hyphenate, Maxim, Oolka, Simplismart; out Atlan, CodeRabbit, DevRev, Pixis, Rocket.new. Nurix AI shown as NuPlay AI (rebranded Aug 2026). Intro says "almost all" have a Series A (Maxim is seed). Changed: data/lists.json only.

## Launch prep for Anchor 25 (30 Nov)
- Gnani.ai founders now include Bharath Shankar. Anchor 25 criteria line reads "Series A or later in almost every case".
- Phones and tablets (up to 960px): the hero leads with AIRadar, the "Anchor 25 · New" chip and the headline; the radar follows.
- Touch screens: bigger "How we choose" toggle, filter chips and hero list chips.
- Speed: bake.js now also writes the page copy (content.json) and the hero list chips into index.html at build, so the hero never repaints or shifts. Preconnects for the font hosts. Logo wall served as WebP (56 KB on phones, was 245 KB JPG). Images under /assets cached for a week (netlify.toml).
- Contrast fixes on small grey labels.
- Changed: index.html, styles.css, app.js, lists.js, scripts/bake.js, netlify.toml, data/lists.json. New: assets/logo-wall-100.webp, assets/logo-wall-100-800.webp.

## Hero flash fix (30 Nov, evening)
bake.js now also draws the radar rings and legend into index.html, so the desktop radar no longer jumps ~60px when lists.json arrives. lists.js reuses the baked rings and only wires up clicks. Changed: scripts/bake.js, lists.js.

## 2 Dec: Anchor 30 and Edition 04 (#176 to #180)

- Anchor 25 is now Anchor 30: Arintra, Dashverse, Presentations.AI, SPRY and Spyne added (A to Z, 30 rows). Emerging 25 and DeepTech 25 renamed Emerging 30 and DeepTech 30 (still "soon").
- List ids are now anchor-30, emerging-30, deeptech-30. Old #lists/anchor-25 links still open the right list.
- Stamp, hero chips ("THE 30 LISTS"), the "Explore Anchor 30" button and the radar rings (30 marks per ring) all follow.
- Edition 04, dated 2 Dec 2026: Presentations.AI, NeoSapien, Mandrake Bio, SpeakX, Matiks.
- Files changed: data/lists.json, data/companies.json, data/editions.json, lists.js, scripts/bake.js, index.html, styles.css.
- Top ticker updated from one.aiboomi.org: 27 Feb to 5 Mar 2027, Bengaluru; Startup Weekend, Developer Day, Bootcamps; Early Bird passes open. It now links to one.aiboomi.org/#programmes. The old "2-5 March", "Bootcamp + Conference" and "25 companies showcased" items are gone. Changed: index.html.

## 9 Dec: Edition 05 (#181 to #185)

- Mythik, SpotDraft, Pinaca, Pathnovo, SuperLiving, dated 09 Dec 2026.
- Pinaca and Pathnovo have no public founding year, so their cards show no "Est." tag.
- Files changed: data/companies.json, data/editions.json.
