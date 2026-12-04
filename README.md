# PawKeep

PawKeep is a pet-care app for dog and cat households: at-home services (yard care, litter, grooming, vet visits,
training), short care lessons, a pet passport, health records, and a photo report after every visit. This repo is the
mobile UI, built with Expo and React Native (iOS, Android and web) with Expo Router. It is a **demo**: all data lives
in memory and nothing talks to a real backend.

The same app also contains the Care team app (`/pro`, for Care Pros, trainers and vets) and the PawKeep team console
(`/admin`), so one link shows the whole loop from customer to field staff to operations.

- **Live demo:** _add the production Vercel URL here_ (best on a phone; on a laptop it opens inside a phone frame)
- **Design reference (clickable):** https://claude.ai/artifact/RJkWYYougG5mkUKZNZfxNo
- **Website (brand and pricing source):** https://github.com/Haridarsan1/pet-scooping-UI-demo

## Demo accounts

Signing in only picks a demo account. There are no passwords. On `/sign-in`, tap an account (or use the account
switcher in the app) and the app lands on that role's home.

| Account | Role | What it shows |
| --- | --- | --- |
| Maya Rivera | Owner (Rivera household) | The full customer app: Bella (puppy) and Milo (cat), plan, checkout, lessons, visits, health records, edit pets. |
| Alex Rivera | Household member | Same household, view-only for plan, payment and pets. Blocked actions show "Ask Maya, the account owner". |
| Ruth Lee | Owner (Lee household) | Pepper, a senior beagle: senior lessons, weekly wellness check-in, and the quiet farewell-care mode. |
| Sam Carter | New owner (Carter household) | The first-run experience: one pet (Juno), nothing set up. Home shows "Your first visit is being scheduled" (pending), a 3-step checklist (set up the routine, add vet records, try a lesson) and friendly empty states everywhere. |
| Pro A-07 | Care Pro | Today's route: start route, check in, gate notes, photo checklist, complete visits. |
| Trainer T-01 | Trainer | Training sessions: notes, training plans, assign a homework lesson to the owner. |
| Independent vet V-03 | Vet | Patients and charts: record vaccines, weights, medications. Clinical care comes from independent licensed vets. |
| Care Coordinator | PawKeep team | Inbox of chats, issues and farewell cases, customer timelines, verification. Pricing and service areas are locked. |
| Operations admin | PawKeep team | Dispatch, schedule, storm mode, pricing draft, service areas, lesson studio, reports, staff. |
| Groomer G-02 | Independent groomer | Grooming visits on the route, certificates (not a license), and earnings at 75% of the session price with 48-hour holds. Pro A-07 (scooping) is paid per stop through payroll, with no holds. |
| Pro N-01 | New applicant | The Apply flow in eight steps (application to go live), all simulated. The submission appears in Admin → Verification; approving it turns on the Verified badge. |
| Finance | PawKeep team | Admin Money (month summary and the split of each payment) and Partners. Owner and Finance are the only roles that see them. |
| Partner store | Partner (read-only) | One screen: a demo pet shop's own QR, signups and pending rewards. Customers show as numbers, no pricing, no admin. |

Roles are enforced by `src/data/permissions.ts`: each account sees only its own app, and some routes need a specific
permission on top (for example `/checkout` needs `payment.manage`, `/pets/[id]/edit` needs `pets.edit`).

## 5-minute partner pitch

Defined in `PITCH_PATH` (`src/data/presenterNotes.ts`). All prices, rates and rewards are demo values and every payment is pending.

1. **Home** (Maya): service tiles, next visit with a verified Pro, latest report, Perks strip.
2. **Book a groom** (Maya, `/book`): service, time slot, confirm. Shows “Uses 1 included groom” or the add-on price.
3. **Pro profile and Verified badge** (`/pros/groomer-g02`): five checks with dates, certificates not a license.
4. **Pro earnings** (Groomer G-02, Me → Earnings): the 75% line, held until 48 hours after a visit with photos, tips apart.
5. **Admin Money** (Finance): month summary; tap the $69 groom: $51.75 Pro, $2.30 card fee, $14.95 PawKeep.
6. **Partners** (Finance): signups, paying customers, 2nd-month retention, rewards owed (pending); then sign in as Partner store.
7. **Waitlist ZIP** (`/welcome`): 78745 joins the waitlist; 78704 and 78701 are covered.

## Guided tour and scenarios

- **Guided tour:** "Take the tour" on `/welcome` or in the floating Demo menu. 16 stops that switch accounts as they
  go (Home, services, plan, checkout, lesson, live visit, Pet ID, vet recording a vaccine, passport, then the staff and
  ops screens). Stops live in `src/data/tourSteps.ts`.
- **Presenter panel:** on web wider than 1000 px, a side panel shows talking points for the current screen
  (`src/data/presenterNotes.ts`), the demo clock, scenarios, offline toggle and screen-state toggle (loading, empty,
  error). On narrow screens the same controls are in the floating Demo menu.
- **Demo clock:** starts at 8:30 AM. Advancing it moves visits, routes and notifications forward through the same
  stores every role reads.
- **Scenarios** (`src/data/scenarios.ts`), each switching accounts for you:
  - **Bella's first visit:** ops assigns the visit, the Pro runs the route and completes it, Maya sees the report.
  - **Storm day:** ops turns on weather reschedule, visits and the Pro route move, Maya gets one message, Ruth's
    farewell household is left alone.
  - **A senior dog's care:** Ruth does Pepper's check-in, the coordinator replies gently, farewell care is offered
    only when she wants it.
  - **Vaccine day:** the vet records Bella's rabies vaccine, and Maya's wallet, Needs attention list and Ops compliance
    report all update.
- **Reset demo:** `resetDemo()` signs everyone out and restores plan, pets (including edits), notifications, farewell
  mode, Care Pro day, records, chat and profile data to the seed.

## Run, test, lint, export

```bash
npm install
npx expo start          # press w for web, or scan the QR code with Expo Go
npm test                # jest unit tests
npm run typecheck       # tsc --noEmit
npm run lint            # expo lint
npx expo export --platform web   # static site into dist/ (what Vercel runs)
```

After adding a package with native code, install it with `npx expo install <package>` and use a development build
(`npx expo run:ios` / `npx expo run:android`) because Expo Go only bundles its own native modules.

Useful web routes: `/` Home, `/welcome`, `/sign-in`, `/services`, `/plan`, `/checkout`, `/care`, `/passport`, `/chat`,
`/health`, `/visits`, `/pets/bella`, `/pets/bella/edit`, `/pets/new`, `/demo/lock-screen`, `/pro` (staff),
`/admin` (desktop console).

## Scripts

The checks below run against the exported web build, so run `npx expo export --platform web` first. They need
`puppeteer-core` (not a project dependency; install it somewhere and point `PUPPETEER_PATH` at it) and Chrome
(`PUPPETEER_CHROME=/path/to/chrome`, defaults to the macOS path).

- `node scripts/audit-buttons.js` — signs in as each demo account, opens every route that role may use (lists in the
  script and `scripts/audit-routes.json`), taps every visible control once and reports controls that did nothing.
  Treat the output as a fix queue. `--cap=N` limits taps per route.
- `node scripts/check-sheets.js` — opens every bottom sheet at 390x844, 320x568 and in the 1280x900 phone frame and
  checks it sits above the tab bar, is anchored and not too tall, scrolls to its last element, traps focus, and closes
  on Escape. Flows are in `scripts/sheet-flows.json`; `--discover` rewrites them, `--only=<name>` runs one.
  Screenshots go to `sheet-shots/`.
- `node scripts/postexport.js` — runs after the export (see `vercel.json`) and makes the Open Graph preview image URL
  absolute using `SITE_URL` or the Vercel host, because link previews ignore relative image URLs.
- `node scripts/make-sounds.js` — regenerates the UI sound effects in `assets/sounds/`.

## Demo-only rules

- No real payment, sign-in, uploads, sharing links, maps, or analytics. Checkout ends on "Request received" with
  payment pending; nothing says "paid" or "confirmed" without backend confirmation.
- All prices are demonstration pricing from one engine (`src/pricing/`), so every screen shows the same total
  (default plan: $454 a month).
- Health records are fake: microchip, license, lot and policy numbers start with `DEMO`, certificates read
  "DEMO · not valid", and every verification is labelled "Demo verification". There is no medical advice; due dates and
  healthy ranges exist only because a vet entered them.
- Farewell mode is quiet by design: no celebrations, offers or storm messages, and Edit pet only changes the photo and
  notes.
- Wording is US English, and `src/usEnglish.test.ts` and `src/wordingAudit.test.ts` fail on British spellings or on
  breaking the medical, licensing and verification wording rules.
- The demo day is fixed: Fri, Nov 27 (2026-11-27).

## Where things live

- `app/` — one file per route (Expo Router). `(tabs)` is the five customer tabs, `pro/` the staff app, `admin/` the
  web-only console.
- `src/data/` — demo households, the mock API (`api.ts`, same shapes a real API would use), shared stores, permissions,
  scenarios, tour, presenter notes, and the unit tests.
- `src/components/` — shared UI (Button, Chip, BottomSheet, PetFormFields, TabBar, PhoneFrame and more).
- `src/theme/` — colors, type, radius, spacing, shadows, reduce-motion hooks.
- `design-reference/` — approved design files (spec only) and pet photos.

## HANDOFF.md

`HANDOFF.md` is the build handoff and the detailed reference: screen list, brand tokens, pricing, the account and
permission matrix, how each demo feature works (records, Care Pro day, admin pages, demo clock) and what still needs a
real phone or backend. Read this README to run and present the demo; read `HANDOFF.md` when changing how it works.
