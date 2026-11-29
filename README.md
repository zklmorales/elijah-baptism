# Elijah's Baptism — Invitation, RSVP & Gift Registry

A single-page, mobile-first baptism invitation with a warm nursery feel. Guests
open an envelope, read the invitation, reply, and — only after replying — see
the gift registry.

Everything is free and static:

- **Frontend:** plain HTML, CSS and JavaScript, hosted on Vercel (free plan). No build step.
- **Backend:** a Google Sheet plus a Google Apps Script web app (free).
- **No accounts, no payments, no secrets.** Responses are read directly in the Sheet.

```
index.html                 the page
css/styles.css             all styling
js/config.js               ← the only file you normally edit
js/app.js                  behaviour (RSVP, registry, music, countdown)
assets/photos/             the six photographs (baby-01…05, church)
assets/art/                11 gouache illustrations + 2 painted envelope surfaces (WebP)
assets/art/source/         the original generated images (JPG)
assets/og-image.jpg        link preview, 1200 × 630
apps-script/Code.gs        backend, pasted into Google Apps Script
scripts/prepare-art.mjs    regenerates the WebP artwork, envelope textures + OG image
optimize-photos.mjs        optional: makes 480/900/1600 px WebP photo variants
vercel.json                cache headers
screenshots/               final full-page captures at 390 and 1440 px
```

The two screenshots show the current build with the supplied photographs and
the painted envelope cover.

---

## 1. The design at a glance

The page is deliberately **blue-led**, soft and nursery-like rather than formal:

- Pale blue and steel blue carry most sections; deep blue appears on the RSVP
  and footer bands. Warm white is now only for cards and breathing room, and
  sand/caramel is used for warm accents and the reception.
- **Fraunces** (variable, soft axis at maximum) for headings, **Nunito** for
  body and UI, **Kalam** for short handwritten accents. No tracked caps labels.
- Rounded 28–36 px cards, pill buttons and inputs, filled colour blocks, soft
  blue-tinted shadows, and scalloped section joins. No hairline rules, ledger
  rows or dotted leaders.
- Six photo slots and 11 gouache accents; there is intentionally **no gallery**.
- Every section alternates background colour and can stand on its own if the
  artwork files are removed.

### Palette tokens

All values live at the top of `css/styles.css`.

| Token | Hex | Role |
|---|---|---|
| `--steel` | `#88A8CC` | Client steel blue — countdown, godparents sections |
| `--pale` | `#ACC3DB` | Client pale blue — hero, dress code, registry |
| `--sand` | `#C9AB84` | Client sand — reception band, warm accents |
| `--caramel` | `#BF9669` | Client caramel — dots, small warm details |
| `--white` | `#FFFFFF` | Photo borders only |
| `--ink` | `#24334C` | Derived deep blue — body text, headings, dark bands |
| `--brown` | `#3F2C1B` | Derived deep brown — text on sand/caramel |
| `--warm` | `#FAF6EF` | Warm white — cards, form surface, breather sections |
| `--pale-soft` | `#DCE8F2` | Light pale-blue tint — frames, placeholders |
| `--pale-mist` | `#EAF1F7` | Light pale-blue tint — inputs, info blocks |
| `--sand-soft` | `#E4D2BA` | Sand tint — quiet warm surfaces |
| `--sand-mist` | `#F1E6D5` | Sand tint — notices, claimed states |

Contrast is checked for normal text: the lowest pairing used is deep brown on
caramel at **4.90:1**; everything else is 5.15:1 or higher. White/warm white is
never placed on steel blue, pale blue or caramel — only on the deep bands.

---

## 2. Try it first (no setup)

Open `index.html`, or run a tiny local server:

```bash
npx serve .
```

While `backendUrl` is empty in `js/config.js`, the site runs in **Mock mode**.
A small "Preview mode" note appears, and RSVPs/reservations are stored in that
browser's `localStorage` instead of the Sheet. The whole flow works, including
the 3-per-item cap. To start over, open your browser dev tools → Application →
Local Storage → delete keys starting with `elijahBaptism.`.

> Mock mode data is per browser and per device — it is not shared between guests.
> Connect the Google Sheet before sending the link out.

---

## 3. Photographs

**Five baby photographs and one church photograph** are included in
`assets/photos/`:

| File | Slot | Where it appears | Shape | Dimensions |
|---|---|---|---|---|
| `baby-01.png` | `hero` | Largest photo, beside the name | Big arch | 1368 × 912 |
| `baby-02.png` | `envelope` | Round seal on the closed envelope | Circle | 1368 × 912 |
| `church.jpg` | `ceremony` | The church section | Rounded arch | 2048 × 1365 |
| `baby-03.png` | `rsvp` | Beside / overlapping the RSVP form card | Circle | 1368 × 912 |
| `baby-04.jpg` | `godparents` | Framed portrait beside the godparents | Rounded square, 2° tilt | 3744 × 2496 |
| `baby-05.png` | `footer` | Arch peeking into the closing band | Arch | 1368 × 912 |

All six are landscape originals, so the tall shapes crop them. `focalPoint` in
`config.js` keeps each baby's face inside the arch or circle. If a file is
missing, that slot falls back to a soft palette-tinted placeholder with a small
"E" instead of a broken image.

### Reassigning a slot

Each entry in `photos` has a `slot`. Change the slot name to move an image:

```js
{
  slot: "hero",                       // hero | envelope | ceremony | rsvp | godparents | footer
  src: "assets/photos/baby-01.png",
  width: 1368, height: 912,
  alt: "Elijah looking toward the camera.",
  focalPoint: "50% 38%"               // keeps the face inside the shape
}
```

- Only one photo is used per slot. A file is never repeated in two slots.
- `width`/`height` are the real pixel dimensions; they reserve space and prevent
  layout shift. Update them if the client's files have a different ratio.
- `focalPoint` is an `object-position` value. Check 360–430 px widths and adjust
  so faces stay inside the arch or circle.
- `alt` should be a short human description. The envelope seal uses `alt: ""`
  because the envelope itself is labelled and the seal is decorative.

### Better photo performance (optional)

The config points `srcset` at `-480` and `-900` WebP variants, plus `-1600` where
the original is large enough. Generate them once after adding the originals:

```bash
npm install --no-save sharp
node optimize-photos.mjs
```

The script reads the six originals (`.jpg`, `.jpeg` or `.png`), respects EXIF
rotation, and writes the variants next to them. It skips widths larger than the
source, so the 1368-wide photos get 480 and 900, while `baby-04` and `church`
also get 1600. If a variant is missing, the `<img>` quietly falls back to the
main `src`, so the page still works without this step. The hero uses
`fetchpriority="high"` and eager loading; the other photos are lazy.

---

## 4. Gouache nursery illustrations

Eleven painted accents are included in `assets/art/`. They are transparent WebP
files, 720 × 720, **16–50 KB each**. The originals are kept in
`assets/art/source/` so they can be re-cropped or replaced.

Two more files, `envelope-blue.webp` and `envelope-pale.webp`, are edge-to-edge
painted paper textures used as CSS backgrounds on the envelope body and flap.
They are not in the `illustrations` array; the envelope falls back to its steel
and pale blue colours if they are removed.

| File | Placement | Where it sits |
|---|---|---|
| `balloon.webp` | `hero` | Tucked above the hero arch |
| `cloud-a.webp` | `hero` | Below the hero arch (desktop) |
| `moon-stars.webp` | `envelope` | Top-right of the envelope cover |
| `cloud-a.webp` | `envelope` | Top-left of the envelope cover |
| `cloud-b.webp` | `envelope` | Lower-left of the envelope cover |
| `booties.webp` | `envelope` | Lower-right of the envelope cover |
| `carousel-horse.webp` | `countdown` | Right margin of the countdown |
| `dove.webp` | `ceremony` | Near the church photo |
| `booties.webp` | `reception` | Left edge of the reception band |
| `blocks.webp` | `dress` | Lower-right of the dress code |
| `teddy.webp` | `rsvp` | Beside the RSVP form band |
| `rocking-horse.webp` | `registry` | Right margin of the registry |
| `cloud-b.webp` | `registry` | Lower-left of the registry |
| `shell.webp` | `footer` | Top-right of the footer |
| `moon-stars.webp` (reused) | `footer` | Top-left of the footer |

They are decorative: the slots are `aria-hidden`, `alt=""`, lazy-loaded, and a
missing file is removed on error with no gap left behind. On narrow screens the
less important ones (horse, booties, blocks, teddy, shell) are hidden so they
never crowd text. The page still looks finished with every file deleted.

The cover's `moon-stars.webp` and both envelope textures are preloaded in
`index.html` so they do not become late LCP candidates. The cover props
(`cloud-a`, `cloud-b`, `booties`) are added to the same slot but are not
preloaded; they load after the preloaded art. If you rename or remove
any of those files, update the preload links too.

### Reassigning an illustration

`illustrations` in `js/config.js` is an array of:

```js
{ id: "balloon", src: "assets/art/balloon.webp", placement: "hero", size: "md", alt: "" }
```

Change `placement` to any `data-art-slot` on the page (`envelope`, `hero`,
`countdown`, `ceremony`, `reception`, `dress`, `rsvp`, `registry`, `footer`).
`id` also drives its position class in `styles.css`; add a rule there if you
introduce a new id. Keep to one or two accents per section.

### Regenerating or replacing the artwork

The images were generated in one consistent batch with this shared prompt:

> Gouache illustration for a baby nursery, in the style of a children's picture
> book. Matte opaque paint, visible soft brush strokes, gentle rounded forms,
> subtle paper grain. Limited palette: dusty steel blue #88A8CC, pale sky blue
> #ACC3DB, sand tan #C9AB84, caramel brown #BF9669, and white. Single centered
> subject, soft edges, no hard outlines, no text, no letters, no extra objects,
> no heavy shadows. Plain pure white background with generous empty margin.
> Square composition.

Subjects: hot-air balloon with striped envelope and caramel basket; carousel
horse; teddy with a blue bow tie; crescent moon and three stars; a wide cloud; a
smaller round cloud; baby booties with caramel ribbons; wooden rocking horse;
three toy blocks with stars/dots and no letters; white dove with an olive branch;
scallop baptismal shell.

If you generate new source files, put them in `assets/art/source/` using the same
names, then rebuild the transparent exports:

```bash
npm install --no-save sharp
node scripts/prepare-art.mjs
```

The script flood-fills the flat white background from the edges (so white paint
inside a cloud or dove survives), trims the margin, pads back to a square, and
exports 720 px WebP at quality 80. It crops the cream border off
`source/envelope-blue.jpg`, exports the blue surface, derives a paler variant for
the flap, then rebuilds `assets/og-image.jpg` with the current name/date. The
generated images had flat white backgrounds; simply exporting them without this
step would leave pale squares on the deep blue bands.

---

## 5. Set up the Google Sheet backend

### 5.1 Create the spreadsheet

1. Go to [sheets.new](https://sheets.new) and name it something like
   **Elijah Baptism RSVPs**.
2. Rename the first tab to `RSVPs` (the script also creates it if missing).

### 5.2 Paste the script

1. In the Sheet: **Extensions → Apps Script**.
2. Delete the sample `myFunction` code.
3. Open `apps-script/Code.gs` from this project, copy everything, and paste it
   into the editor.
4. Click **Save** (the disk icon), name the project "Baptism RSVP".
5. Optional but recommended: in the function dropdown choose **setup** and click
   **Run** once. Approve the permissions prompt. This creates the `RSVPs` and
   `Reservations` tabs with their headers.

### 5.3 Deploy as a web app

1. Click **Deploy → New deployment**.
2. Gear icon → **Web app**.
3. Set:
   - **Description:** `Baptism RSVP v1`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy**, approve access if asked.
5. Copy the **Web app URL**. It looks like:
   `https://script.google.com/macros/s/AKfy.../exec`

> Use the `/exec` URL, not the `/dev` one. The `/dev` URL only works for you.

### 5.4 Connect the site

Paste the URL into `js/config.js`:

```js
backendUrl: "https://script.google.com/macros/s/AKfy.../exec",
```

Redeploy the site (or refresh locally). The "Preview mode" banner disappears and
replies start landing in the Sheet.

### 5.5 If you edit Code.gs later

Apps Script deployments do not update automatically:

**Deploy → Manage deployments → pencil icon → Version: New version → Deploy.**

The URL stays the same.

---

## 6. Edit the invitation content

Everything visible is in **`js/config.js`**. After editing, redeploy (push to
GitHub or run `vercel --prod`).

| What | Where |
|---|---|
| Baby's name, parents line, tagline | `babyName`, `parentsLine`, `heroTagline` |
| Date, time, timezone, ceremony venue | `event` |
| Reception venue/time/notes | `reception` |
| Dress code sentence + swatches | `dressCode` |
| Godparents (empty array hides the section) | `godparents` |
| The six photo slots | `photos` |
| The 11 illustration placements | `illustrations` |
| RSVP deadline + max guests | `rsvp` |
| Gifts | `gifts` |
| Music | `music` |
| Sheet web app URL | `backendUrl` |
| Link preview text/image | `share` |
| Every heading, caption, label and message | `copy` |

Fields marked `// TODO` are sample content. Search the file for `TODO` and
replace each one.

### Dates and timezone

`event.datetime` is the **wall-clock time at the venue**, written
`YYYY-MM-DDTHH:MM:SS`. Do not convert it to UTC. The site uses
`event.timezone` (default `Asia/Manila`) to build the countdown correctly for
guests in other countries.

### The voice

The copy is written as proud parents talking to people they love: short, plain,
first-person sentences. Avoid stationery phrases ("kindly", "request the
pleasure", "cordially") and slang. Keep headings warm and specific — "Where
we'll be", "Afterwards, come eat with us", "Meet Elijah's godparents".

### Music

1. Put an MP3 (or M4A) in `assets/music/`, e.g. `assets/music/lullaby.mp3`.
2. In config:

```js
music: { src: "assets/music/lullaby.mp3", title: "A quiet lullaby" },
```

Music starts only after the envelope tap (browsers block autoplay), loops at
40% volume, pauses when the tab is hidden, and can be muted with the small
button in the corner. Leave `src` empty to hide it completely.

### Gifts

```js
{ id: "swaddle-set", name: "A soft swaddle set", note: "…", type: "item", maxReservations: 3 }
{ id: "first-savings", name: "His first savings", note: "…", type: "money", maxReservations: null }
```

- `item` gifts can be reserved by up to `maxReservations` different guests.
  After that the card shows **Fully claimed**. Set `maxReservations: null` for
  an unlimited number of guests; the card then shows **Available to reserve**.
- `money` gifts have `maxReservations: null` and unlimited reservations. They
  use a distinct sand card. **No bank or payment details are ever shown.**
- `id` must be unique, lowercase, and use letters/numbers/hyphens.
- Keep the list in `apps-script/Code.gs` in sync (next section).

### Keep the server in sync — important

`Code.gs` has its own `GIFTS` constant, because the browser must never be
trusted with limits:

```js
var GIFTS = {
  "tape-large": { name: "EQ/Moosegear Tape (Large)", max: null },
  "water-wipes": { name: "EQ Water Wipes", max: null },
  "barrier-cream": { name: "Mustela 123 Vitamin Barrier Cream", max: null },
  "baby-wash": { name: "Cetaphil Baby Wash & Shampoo", max: null },
  "money": { name: "Monetary gifts", max: null }
};
```

Every time you add, remove, rename or change a limit in `js/config.js`, make the
same change here and deploy a **new version** of the web app. If they disagree:

- an id missing from `Code.gs` returns `GIFT_UNKNOWN` (the guest sees a message
  and the gift cannot be reserved);
- a max that is higher in the Sheet than on the site allows extra claims.

The server also has `MAX_GUESTS = 10`; keep it equal to
`rsvp.maxGuestsPerRsvp`.

---

## 7. Deploy to Vercel (free)

### Option A — GitHub (recommended, auto-deploys on every edit)

1. Create a new repository on GitHub and upload this folder.
2. Go to [vercel.com/new](https://vercel.com/new) and import that repository.
3. Framework preset: **Other**. Build command: leave empty. Output directory:
   leave empty (root).
4. Click **Deploy**. You get a URL like `https://elijah-baptism.vercel.app`.

Every push to the repo redeploys the site automatically.

### Option B — Vercel CLI

```bash
npm i -g vercel
vercel        # first deploy (preview)
vercel --prod # production
```

### After you know your real URL

1. In `index.html`, replace the placeholder domain in the Open Graph/Twitter
   tags (`og:image`, `og:url`) with your real Vercel domain. Messenger, Viber
   and WhatsApp read these tags from the HTML, not from JavaScript.
2. In `js/config.js`, update `share.image` and `share.url` to the same domain.
3. `assets/og-image.jpg` is already 1200×630 with the name and date; rebuild it
   with `node scripts/prepare-art.mjs` if the date changes.
4. Re-share the link. Messengers cache previews — if you change the image later,
   rename the file (e.g. `og-image-2.jpg`) and update the tags.

`assets/*` is cached for a year, so when swapping photos or music, use a new
filename (e.g. `baby-01-v2.jpg`) or the old one may stay cached. `config.js`
is always revalidated, so normal text edits show up immediately after deploy.

---

## 8. How the flow behaves

- **Envelope:** tap/click, Enter, or Space opens it. Tapping anywhere on the cover
  works too. The envelope carries the name, date, and the baby's photo as a round
  seal.
- **RSVP:** name (2–80 characters), Yes/No, guest count (1–10, only when Yes),
  optional message (500 characters, live counter). A hidden honeypot catches bots.
- **Soft deadline:** after `rsvp.deadline` a gentle notice appears, but the form
  keeps working and never blocks a reply.
- **One reply per visit:** once a reply succeeds, the form is replaced by a
  thank-you for the rest of that visit. Nothing is saved in the browser, so a
  refresh gives a fresh form — useful when a second person uses the same phone
  or computer. Duplicate full names are still rejected by the server (case and
  spacing ignored); a different name can reply.
- **Duplicate names:** the server rejects an exact duplicate (case and spacing
  ignored) and returns the original reply, so a returning guest still sees the
  right thank-you and registry access.
- **Registry gating:** hidden until the guest replies **Yes**. A guest who
  replies **No** sees a quiet "I'd still like to send a gift" button. Each item
  has a 3-guest cap enforced by the server; money gifts are unlimited.
- **Race conditions:** if two guests claim the last slot together, the Sheet lock
  settles it. The second guest sees "Someone just claimed the last one, please
  pick another." and the counts refresh.
- **Reduced motion:** the envelope still requires a tap (so music can start) but
  the animation, scroll reveals and smooth scrolling are skipped.
- **No music configured:** the mute button is hidden entirely.

---

## 9. Verification notes

The page was checked in headless Edge at 320, 360, 390, 430, 768, 1024, 1280 and
1440 px: no horizontal scroll, all six supplied photos render with faces inside
their arches and circles, keyboard opening works, reduced motion still requires
the tap, and the full RSVP → registry → reservation → duplicate → full/claimed
flow passes. The past-date path was also tested with a shifted clock: the
countdown switches to "Today is the day", the soft deadline notice appears, and
the form still accepts a reply.

Measured Lighthouse (mobile, final build):

| Category | Score |
|---|---|
| Performance | 90 |
| Accessibility | 100 |
| Best Practices | 100 |
| SEO | 60 |

Two honest limitations:

- **Lighthouse SEO is intentionally 60, not 90+.** The page must remain
  `noindex, nofollow` (it is a private family invitation, and that is a stated
  requirement). Lighthouse's only failing SEO audit is "Page is not indexable";
  every other SEO audit passes. Performance, Accessibility and Best Practices
  are all above 90.
- **The real Apps Script backend could not be exercised from this machine.**
  `config.js` points at the deployment, but the endpoint was unreachable here,
  so the regression flow was run with the backend URL temporarily overridden to
  mock mode at the server; the `config.js` file itself was left untouched. Music
  also remains untested because no audio file is configured.

To re-run the browser flow (needs Edge with remote debugging on port 9222 and a
static server on port 8137):

```bash
node verify.mjs
```

---

## 10. Manual QA checklist

**Cover & motion**

- [ ] Envelope opens by click/tap; Tab reaches it and Enter/Space opens it.
- [ ] Music (if configured) starts only after the envelope is opened.
- [ ] Mute button toggles, remembers the choice after refresh, and pauses when the tab is hidden.
- [ ] With `prefers-reduced-motion` enabled, no animation but the tap is still required.

**Content**

- [ ] Date/time in the hero and details match the config, including the weekday.
- [ ] Countdown counts down; it shows the "today" message once the date passes.
- [ ] Directions buttons open the right Google Maps links.
- [ ] Godparents show as two friendly groups, Ninong and Ninang; emptying the array hides the section.
- [ ] Dress code asks for brown or blue and the six swatches match the palette.
- [ ] Every TODO placeholder in `config.js` is replaced.

**Photos & illustrations**

- [ ] Six photos appear in their assigned slots, with faces inside the shapes at 360–430 px.
- [ ] No photo is repeated; there is no gallery or carousel.
- [ ] The 11 illustrations load on desktop and scale down or hide on narrow screens.
- [ ] Removing every file in `assets/art/` leaves no gaps or broken icons.
- [ ] The page still looks finished with all illustrations removed.

**RSVP**

- [ ] Submitting empty shows field errors and moves focus to the first one.
- [ ] "No" hides the guest count; "Yes" shows it and caps it at the configured max.
- [ ] Message counter updates and stops at 500.
- [ ] Successful reply shows the thank-you; a refresh returns a fresh form.
- [ ] Same name submitted from another browser returns the "already received" path.
- [ ] After the deadline, the notice appears but submission still works.
- [ ] Network failure shows a retry button and keeps every typed value.

**Registry**

- [ ] Hidden after a "No" reply until the opt-in button is pressed.
- [ ] Shown immediately after a "Yes" reply.
- [ ] Availability loading state appears, then real counts.
- [ ] Reserving asks for confirmation, then shows only a thank-you.
- [ ] Reserving the same gift twice is blocked; a full item shows "Fully claimed".
- [ ] Money gifts use the sand card, never show payment details, and stay unlimited.
- [ ] Reserving in one browser updates counts when another browser refreshes.

**Layout & access**

- [ ] No horizontal scrolling at 320, 360, 390, 430, 768, 1024, 1280, 1440 px.
- [ ] All interactive controls are at least 44×44 px and reachable by keyboard.
- [ ] Form fields are 16px+ on mobile (no iOS zoom on focus).
- [ ] Text pairings remain AA; white is never used on pale/steel/caramel.

---

## 11. Troubleshooting

**"Preview mode" still shows** — `backendUrl` is empty, has a trailing space, or
the site was not redeployed after editing `config.js`.

**Replies do not appear in the Sheet** — look in the tab named **`RSVPs`**, not
Sheet1. Check the deployment is "Execute as: Me" and "Who has access: Anyone",
and that you copied the `/exec` URL. If the script is not bound to the Sheet, set
`SHEET_ID` at the top of `Code.gs`. Open the web app URL with `?action=status`; it
should return JSON like `{"ok":true,"counts":{...}}`. Run `setup()` once from the
Apps Script editor, then check **Executions** for the error if a reply still
fails.

**A gift was not saved** — gifts are optional. An RSVP is written to the `RSVPs`
tab on its own; the `Reservations` tab only gets a row when a guest chooses a
gift. If choosing a gift fails, make sure `GIFTS` in `Code.gs` matches the `gifts`
array in `config.js` and deploy a new version. The current lists are in sync.

**Requests fail in the browser** — redeploy a new version of the web app. Apps
Script also occasionally needs a few minutes after a new deployment. The site
sends `Content-Type: text/plain` on purpose so no CORS preflight is triggered.

**A guest says their reply is "already received" wrongly** — duplicate detection
normalizes spaces and capital letters. Two different people with exactly the same
full name cannot both RSVP; ask one to add a middle initial.

**Counts look wrong after changing gifts** — `GIFTS` in `Code.gs` and `gifts` in
`config.js` are out of sync, or the new deployment wasn't published.

**Photos show a blue placeholder** — the file is missing, has a different name,
or has not been added to the right folder. Check `assets/photos/baby-01.png` (or
`.jpg` for `baby-04`/`church`) and that `photos` in `config.js` still points at
those paths.

**Updated photos/music but the old file still shows** — assets are cached for a
year. Rename the file and update the path.

---

## 12. Privacy notes

- The invitation sets `noindex, nofollow`: search engines should not list it.
- The Apps Script URL is public by nature (it is in the page source). It can
  create RSVPs and reservations, but it cannot read the Sheet back — `status`
  only returns reservation counts.
- Guests' names and messages live only in your Google Sheet. The site does not
  store a guest's reply in the browser, so refreshing returns a fresh form and a
  second person can reply on the same device. Duplicate names are checked by the
  server. In preview mode, the mock replies and reservations live in this
  browser's `localStorage` because that is the stand-in backend.
- Never put bank details, private addresses, or anything sensitive in
  `config.js` — everything there is visible to anyone with the link.
