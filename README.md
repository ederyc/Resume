# Eder Yepez Cuevas — Portfolio

Hosted on GitHub Pages from `main`. The link-preview tags assume it lives at
https://ederyc.github.io/Resume/ (see below).

No build step, no dependencies. Plain HTML, CSS, and JS.

## What's here

**Landing page** (`index.html`, the cream "paper" theme):

- **Hero:** an animated desk-by-the-window scene (from Elaborate Backgrounds) with the
  intro on the sunlit wall: an eyebrow line, "Hey, I'm Eder.", one sentence, and links to
  the work and the resume. The portrait is commented out; bringing it back would need a
  new spot in this layout.
- **Bio and sections shelf:** 3D voxel objects on a wooden shelf, one per section (two while
  Creative Coding is hidden).
  Clicking one tosses it down the page onto that section's pedestal (`js/shelf.js`).
- **Game Design:** the MageTender feature card, with its tossable 3D ingredients
  (`js/magetender.js`).
- **UX/UI:** Elaborate Backgrounds, in a "slab" window that plays a live preview when it
  scrolls into view.
- **Creative Coding:** hidden (commented out in `index.html`, with its nav link and shelf slot) until Lil Music Guy has its preview clip and page.
- Each section header has its shelf object standing on a small wooden plinth, drawn in
  3D with the same models as the shelf (`js/shelf.js`). It sways, turns a little as you
  scroll and hops when clicked; a thrown object lands on it.

**Cartoon cursor** (`js/cursor.js`, `css/cursor.css`, on every page but the 404): a soft 3D
arrowhead and a rubber-hose glove, drawn in SVG and shaded with SVG lighting filters, with
springs for stretch, lean, squash and the morph between poses. The glove points over links (including the shelf's section objects) and opens over things
you can push around (the pedestal objects and the MageTender sign), closing while you hold. Links that
leave the page get a paper tag ("Steam ↗", "Resume ↗", "View"; override with
`data-cursor-label`), short text links shrink it, clicks leave an ink burst, and it idles
with a little loop when left still. The tip
always sits exactly on the real pointer. It stays off (the system cursor stays) on touch
and pen, with reduced motion, forced colours or increased contrast, over text fields and
iframes, and when `localStorage.cursor` is `"system"`.

**Case-study pages** (dark theme, `css/case-study.css`): `magetender.html` and
`elaborate-backgrounds.html`. Each one's next-project link goes to the other.

Shared on every case study (`js/project.js`): each screenshot enlarges in a dialog on click or
Enter (`.cs-lightbox`), and short clips in `.cs-video` play muted while on screen, keep their
controls, stay paused once someone pauses them, and never autoplay with reduced motion. Each page
opens with an "at a glance" list (`.cs-glance`) for reviewers skimming in a minute or two, and the
footer writes the email address out as text.

**MageTender's combat section** (`#combat`): a 7-second fight clip cut from the Steam teaser
(`assets/images/magetender/combat.mp4`), the fight's rules, and a tuning table built from Eder's
commits to the team repo.

**MageTender's music section** (`#music`): a two-track player for the title theme and the fight
theme (`assets/audio/`). `js/soundtrack.js` draws each track's waveform from peaks stored in the
page (`data-peaks`, made with `tools/audio/peaks.py`), fills it as the track plays, seeks on click,
drag or the arrow keys, and pulses the play button with the bass. With reduced motion the pulse
and bounce are off. Without JavaScript the plain audio controls show.

The "Let's chat" footer buttons get animated icons (envelope opens, LinkedIn badge flips,
GitHub cat peeks, resume page writes itself) from `data-icon`, added by `js/project.js`.

**MageTender page extras** (`js/mt-page.js`): the game's sign hangs from the top of the hero
(CSS), the key art stands as a tilted slab with the 3D ingredients drifting around it (voxel
models from `js/voxel.js`), and a small pixel mood graph acts out the playtest fix, the X
turning into the customer's head.

**Homepage motion** (`js/app.js`): sections rise and settle in as they arrive, and the project
windows and pedestals drift against the scroll for depth. The headline's letter wave also
sweeps through once on its own when the page opens (`js/hero-fx.js`).

**About page** (`about.html`, same dark theme): the guitar photo stands on the right of the
hero and fades into the page (`.cs-hero--portrait`), then three sections: how I got here,
how I work, and outside of work. Every "About" link in the site's navigation points here.

**404 page** (`404.html`): GitHub Pages shows it for any missing address. A bubble floats,
pops, and drops the Game Design controller onto the floor; clicking the controller blows a
new bubble. It's self-contained (styles and script inline) and resolves its links from the
site root, because it can be served at any depth. The local server doesn't use it for
missing pages, so preview it at `http://localhost:8000/404.html`.

## Run it locally

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Adding a project

- **UX/UI:** copy an `<article class="project-row">` in `#ux-ui`. The `.slab` is the
  preview window; give it a poster image and a video, or a live page with `data-live`.
- **Game Design:** the MageTender card is one of a kind; a second game would need a
  `project-row` like the UX/UI ones, or its own card.
- **A case-study page:** copy an existing one, then update its `<title>`, description and
  link-preview tags (below).

## Link previews and icons

Every page has Open Graph tags, so a link pasted into LinkedIn, Slack or iMessage shows a
card. The cards are in `assets/share/`, generated by `tools/share-cards/make.sh` (macOS:
Swift + AppKit, fetches the site's fonts the first time). The icons in `assets/icons/` are
the kid from the hero's sketchbook, redrawn from the scene's own strokes by
`tools/site-icon/make.js` (`node tools/site-icon/make.js && sh tools/site-icon/png.sh`). To add a project, add a line to that script, run it, and copy the `og:` tags from
another case-study page.

The tags need absolute URLs. If the site moves (a custom domain, a renamed repo), replace
`https://ederyc.github.io/Resume/` in every page.

## QA and review agents

`sh tools/qa/run.sh` serves the site and checks every page at 390, 768 and 1440 px wide in
headless Chrome: script errors, missing files and anchors, sideways scrolling, images and clips
that fail, links that open new tabs, the email written out on every page, the lightbox, and the
404. Add `--external` to check outside links too. Screenshots land in `tools/qa/out/` (ignored).
It needs Google Chrome and Node; `puppeteer-core` installs into `tools/qa/` on first run.

`.claude/agents/` holds review agents for Claude Code: `portfolio-qa` (technical QA),
three hiring managers (`hiring-manager-game-design`, `hiring-manager-ux`,
`hiring-manager-ai-engineer`), `portfolio-checklist-review` (scores the site against
`tools/qa/portfolio-checklist.md`) and `claims-auditor` (fact-checks the site and resume against
each other and the source projects). They read `tools/qa/review-notes.md` first, which lists what's
already decided. Update that file when a decision changes.

## Before you publish

- **Resume:** the "Resume" links point to `assets/resume.pdf`. It's built from
  `~/Projects/JobHunt/resume/resume-portfolio.html` with JobHunt's `scripts/build.sh` (which
  checks it's one page); replace the file (same name) to update it.
- **Contact info:** email (written out as text), LinkedIn, GitHub and Steam are in the footers. The phone number
  is deliberately left off the public site to cut down on scraping and spam.
- **Fonts:** Fraunces, IBM Plex Sans and IBM Plex Mono load from Google Fonts, so they
  need a connection.
