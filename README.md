# Bo Bunlong — Cybot portfolio

A resume-based cybersecurity student portfolio using HTML, CSS and vanilla
JavaScript. It follows the supplied reference's dark palette, angular frames,
large archive heading and labelled icon cards. No framework, build step,
tracker, contact form, external font or runtime library is required.

## Run locally

From this directory:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --protocol HTTP/1.1
```

Open `http://127.0.0.1:8765`. Use HTTP rather than double-clicking the HTML;
JavaScript modules and JSON loading require a local server. Stop with Ctrl+C.
This command needs Python 3.11 or newer. HTTP/1.1 was used for browser verification;
the default HTTP/1.0 preview server caused incomplete image loads in the test browser.
The dashboard is at `/admin.html`. It stays disabled until backend setup is done.

## Structure

```text
index.html             Public profile, education and contact content
admin.html             Owner editor for all four dynamic sections
css/styles.css         Theme, layout, responsive and reduced-motion styles
css/fonts.css          Self-hosted Onest body text and Oxanium display headings
css/cyber.css          Current visual theme: palette, backgrounds and section layouts
css/frames.css         Beveled silhouettes for project, certificate and profile panels
css/motion.css         Hover feedback, sticky navigation and dialog transitions
js/motion.js           One-time scroll reveals and active section navigation
css/skills.css         Reference-matched Core Skills section only
css/projects.css       Three-column project grid and notched card frames
js/projects.js         Project cards, optional thumbnails and Details/Site actions
css/certificates.css   Document gallery frames and on-page certificate reader
js/certificates.js     Certificate previews, page controls and zoom
js/site.js             Safe public rendering and project details
js/admin.js            Owner sign-in, forms and upload workflow
js/api.js              Direct Supabase HTTP integration; no SDK dependency
js/content.js          Link, content and file validation
js/config.js           Public backend connection settings; empty by default
data/profile.json      Initial skills and course certificates
data/certificate-previews.json  Local PDFs mapped to their generated page images
scripts/prepare_certificates.py  Generate certificate preview pages with Poppler
assets/                Supplied icons, photos, logo, certificates and resume
backend/               Setup instructions, SQL policies and initial data
tests/                 Dependency-free Node.js tests
previews/              Desktop/mobile images from local browser verification
CONTENT_REVIEW.md      Evidence review and missing information
```

## Update your content

The Year 2 Cybersecurity specialization at CADT was confirmed by Bo and appears
in the hero, About, Education and page metadata. Update all four when it changes.

Typography uses **Onest** for readable body text and **Oxanium ExtraBold** for
thick, futuristic headings. Edit the variables at the top of `css/cyber.css` to
change the current palette and display font. Section styles set card text sizes. Both fonts are
served locally, so visitors make no font requests to Google or another provider.

The public background combines a 30–42px grid and green/teal lighting. The hero pairs your Cybot logo with
`assets/decor/security-core.svg`. These are decorative graphics, not indicators
of security status. To adjust background intensity, edit `.site-atmosphere` in
`css/cyber.css`. The same stylesheet controls the hero, profile frame, education
card, experience empty state, contact/resume panel, footer and owner screen.
The existing Skills, Projects and Certificates styles control their content
layouts. `cyber.css` applies the shared visual theme; `frames.css` loads last
for the custom panel silhouettes. Each frame's `--frame-path` describes its
corners and notches. The outlines sit on decorative layers, so they do not clip
certificate pages, text or keyboard focus rings.

Section headings are intentionally clean: do not add numbered labels such as
“01 / PROFILE” or decorative captions above them. Keep useful information such
as course completion, the current study year and in-progress status. The
Currently studying area uses two open-sided records within a stepped frame;
all main panels now share the Core Skills frame treatment: a recessed top
shoulder, raised cyan accent tab, stepped bottom edge and thin green outline.
The nested resume panel uses the same design. The top shoulder adapts to narrow
cards, and the decorative layers leave text and focus outlines unclipped.

Interactions take inspiration from [Rin Layheang's portfolio](https://rinlayheang.me/):
small scroll-in reveals, card and icon hover movement, growing document-frame
corners, button highlights and a persistent navigation bar. They use native CSS
and JavaScript. Content stays visible if animation support is absent; the
visitor's reduced-motion preference disables movement. No animation library,
scroll interception or custom cursor is required.

- **MY NAME / ABOUT ME:** edit the marked blocks in `index.html`. Keep the
  headline and introduction consistent with your actual experience. Update the
  title, description and Open Graph metadata when changing your public focus.
- **PROJECTS:** after backend setup, open Projects in the dashboard and select
  New entry. Add a title, domain, overview, story and evidence links. Use the
  story field's Challenge → Environment → Build → Test → Concepts → Result →
  Lessons structure. Label educational projects and labs honestly. Save as a
  draft until ready. **Details** opens the longer story on the public page.
  Add tools/technologies and optionally upload a PNG/JPEG/WebP screenshot for
  the card image. A PDF attachment stays available inside Details and is never
  rendered as a screenshot. GitHub, documentation and walkthrough links are
  also available inside Details. **Site** links only to an explicitly supplied
  HTTPS project website; offline labs show “No live site”.
  The grid uses three columns on desktop, two on tablets and one on phones.
  Project frames share the beveled styling in `css/frames.css`, with a raised
  top tab and stepped lower edge. The small cyan-blue accent blocks use
  `.project-frame-accent` in `css/projects.css`; they are purely decorative.
  With no published projects, visitors see one framed empty state. No demo
  projects are inserted. `previews/project-frames-fixture-1440.png` shows labelled
  design placeholders for reviewing the future layout; they are not project
  records. `previews/project-frames-empty-1440.png` shows the public empty state.
- **SKILLS:** use Core Skills in the dashboard. Give each skill a category to
  group its icon cards. Upload a transparent PNG (256 × 256 px works well).
  Click a card to open its title, description/proficiency narrative, optional
  site, documentation, GitHub and walkthrough buttons, and related project
  buttons. Only supplied valid HTTPS links appear. Keep the narrative grounded
  in what you can currently do and what you are still learning.
  To link a published project to a skill, include the exact skill title in
  that project's Tools & technologies used field; separate multiple names
  with commas. Offline, edit the matching records in `data/profile.json` instead.
  Section-specific layout lives in `css/skills.css`; decorative frame SVGs are
  in `assets/decor/`. Fonts are hosted locally in `assets/fonts/`
  with their SIL Open Font Licenses. The three existing groups display Security
  Tools, Programming & Scripting, then Systems & Networking. Other categories
  are still supported. Cards adapt from four columns to two on small phones.
- **CERTIFICATIONS:** use Certificates. Set Category to Course completion,
  Certification, or In progress as appropriate. Supply issuer, completion date,
  a redacted PDF and an optional verification link. Do not add a completion date
  or completed certificate claim for unfinished study. The CCNA/CJCA study block
  in `index.html` is maintained separately and must be updated if status changes.
  Visitors see a document gallery and open certificates directly on the page.
  Your four supplied PDFs have high-resolution page images with zoom/fit and
  page controls. There is no required download step. To add or replace a local
  certificate PDF, place it in `assets/certificates/`, update its content entry,
  then run `python3 scripts/prepare_certificates.py` from this directory.
  This uses the installed Poppler `pdftoppm` command, preserves the PDFs, and
  generates lossless PNG pages in `assets/certificates/previews/` plus the JSON page map. Keep those
  generated files in the deployment. Only put public certificate PDFs in that
  directory; the script processes all PDFs directly within it.
  New cloud-uploaded PDFs without generated pages use the browser's inline PDF
  viewer instead; browser support varies. A PNG/JPEG/WebP certificate upload
  displays directly in the image viewer. Replacing a local PDF with a cloud
  attachment never reuses its stale generated preview. Public images can still
  be saved by visitors; this feature removes the need to download for reading.
- **EXPERIENCE:** use Experience & Leadership. Describe real responsibilities
  and outcomes; leave it empty until you have something accurate to publish.
- **IMAGES:** replace the supplied image files or change their `src` in HTML.
  The Cybot logo is your personal brand; it does not establish qualifications.
  Update meaningful alt text if the photo subject changes. Supplied photos,
  logos, icons and PDFs are unchanged; the portrait is fitted inside its frame
  using CSS. The circuit SVGs are decorative interface artwork.
- **SOCIAL LINKS / CONTACT DETAILS:** public contact links are already set in
  `index.html` to the email, LinkedIn, GitHub and Hack The Box profile Bo
  supplied. Change or remove them only when Bo asks. Do not add private contact
  details.
- **RESUME:** replace only `assets/resume/Bo_Bunlong_Resume_Redacted.pdf`. This
  copy currently excludes sqlmap and includes Packet Tracer. The redacted PDF
  is image-based; supply a selectable, accessible version when available.

Initial JSON records contain `section`, `title`, `category`, `published`,
`sort_order`, and optional `summary`, `story`, `technologies`, `issuer`, `completed_on`,
`asset_url`, `links`. Use `skills`, `projects`, `certificates` or `experience`
as the section. `asset_url` must start with `assets/` or use HTTPS. Do not
include private data in this public JSON. Remote edits do not rewrite it.

For a project's optional website, set `links.site` to its HTTPS URL. Do not
reuse a video URL or a code-repository URL as the Site button automatically.

## Online uploads

The owner dashboard is connected to the dedicated Supabase backend. Database
and storage policies enforce owner access; hiding the dashboard is not a
security control. Bo reports successful MFA editing and manual and scheduled
login email alerts. The complete browser security matrix is still pending.
Follow [backend/SETUP.md](backend/SETUP.md) for the current setup and remaining
checks. Keep Vercel production paused until Bo approves release.

## Verify

Node.js 22 or newer, no installation needed:

```sh
node --test tests/*.test.js
python3 tests/check_assets.py
```

Also inspect mobile/desktop layouts, keyboard focus, menu, PDF links and
project dialogs in a browser. Bo reports verifying publish/unpublish,
attachment replacement, explicit logout, session expiry, non-owner access and
login alerts. Automated tests do not prove all hosted behavior; see
`backend/IMPLEMENTATION-STATUS.md` for current evidence and remaining checks.

## Publish later

Upload this directory's public HTML, CSS, JavaScript, data and assets to a static
host using HTTPS; no build command is needed. Keep `index.html` at the site
root. The public Vercel artifact intentionally excludes `admin.html`; management
is currently run locally. Keep tests, previews, scripts, package.json, backend
SQL/instructions and review notes out of the public deployment. Review every
file under `assets/` before uploading. Do not upload
the unredacted Downloads resume. The dashboard content lives in your backend,
so it persists across static redeploys. Back up the database and storage.

`vercel.json` defines the production response headers, including a restrictive
CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and
`Referrer-Policy: strict-origin-when-cross-origin`. Its CSP permits only this
project's Supabase host for API and certificate viewing. Review these headers
against the deployed preview before release. Use an absolute public image URL
for `og:image` and add `og:url` after choosing a domain.

Vercel lists a ready production deployment, but its alias and immutable
deployment URL return `503 DEPLOYMENT_PAUSED`; production is paused. Preview is
SSO-protected, and authenticated access currently returns a Vercel “Deployment
is building” page rather than the portfolio. App response headers remain
unverified until a ready Preview deployment is available. Do not promote a
release or change hosting settings without Bo's explicit approval.
