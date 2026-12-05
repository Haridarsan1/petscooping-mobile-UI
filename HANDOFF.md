# PawKeep Mobile UI · Build handoff

This repo turns the approved PawKeep demo screens into a real Expo app (iOS, Android and web).
The web build is deployed to Vercel so the manager can open it from a link.

Live design reference (clickable): https://claude.ai/artifact/RJkWYYougG5mkUKZNZfxNo
Product requirements: the PawKeep PRD (Claude Doc).
Website (brand and pricing source): https://github.com/Haridarsan1/pet-scooping-UI-demo

## What is in `design-reference/`

`screens/*.dc.html` are the design files from the demo canvas. They will not run on their own
(they need the canvas runtime), so treat them as a precise spec: every layout, colour, copy line,
animation keyframe and interaction rule is readable inside each file. The `<script>` block at the
bottom of each file holds the screen logic (state, handlers, demo data).

`images/` are the pet photos from the website repo, already resized. Inside the screen files they
appear as `/_blob/<id>` URLs. Map them like this:

| Blob id in screen files | File |
| --- | --- |
| 3abfd2c4e35887ece51e2504be4a333c | images/bella.jpg (golden retriever puppy) |
| 5be03c02f2fbab2c96647211ba28380f | images/milo.jpg (tabby cat) |
| 828d4842f966a845a17b6a333c3cbc8b | images/pepper.jpg (beagle, farewell scenario) |
| 1b2ceea35d3cbaff3d8c270463e2e4bc | images/scout.jpg (Australian shepherd) |
| 2a58ef20b320780d07b37f846f4da728 | images/rosie.jpg (corgi) |

## Brand tokens (from the website's tokens.css)

| Token | Value |
| --- | --- |
| Cream background | #F8F5F1 |
| Warm surface | #F3EFE9 |
| Charcoal (text, selected) | #232326 |
| Coral (primary action) | #C2415B (hover #A73048) |
| Soft pink | #F4C7CF · tint #FBE9EC |
| Sage | #78927B · light #EBF3EC · dark text #3F5642 |
| Gold | #D4A338 · tint #FDF6E2 · dark text #7A5A0E |
| Border | #ECE7E9 / #D5CFD2 |
| Secondary text | #43434A / #525058 |
| Headings | Unbounded 600 |
| Body | Manrope 400–800 |

Rounded cards (18–28 px radius), soft shadows, minimum 44 px touch targets, real pet photos,
no cartoon animals or emoji as primary illustrations.

## Pricing (from the website's pricing.js, demonstration values)

- Yard waste removal (dogs only): 1×/wk $79, 2×/wk $139, 3×/wk $189; +$12/mo per extra dog
- Litter box care (cats only): every 2 wks $45, 1×/wk $69, 2×/wk $119; +$10/mo per extra cat
- Grooming (dogs and cats): eligible pets × sessions per month × $69
- Home vet care: $49/mo · Training (dogs only): $119/mo
- Default demo plan = $454/mo (yard 1×/wk, litter 1×/wk, grooming 1×/mo for 2 pets, vet, training)

Put this in ONE shared pricing module with unit tests. Every screen reads from it.

## Screens (build order)

| # | File | Route | Key interactions |
| --- | --- | --- | --- |
| 1 | Main | /welcome | 3-slide story, ZIP check (78704, 80202, 98101…), pet builder (dog/cat, name, stage), starter plan reveal |
| 13 | SignIn | /sign-in | Apple / Google / email, validation + shake, password strength, Face ID animation, reset sheet |
| 2 | Home | / | Compact header with pet switcher, next-visit card, Due today (max 3), quick log row, then routine progress, one lesson suggestion and stories |
| 3 | PetProfile | /pets/[id] | Life-stage journey, Timeline / About tabs |
| 18 | AddPet | /pets/new | Photo pick + crop, breed search, birthday, weight slider (lbs), traits, passport card flip |
| 4 | PlanBuilder | /plan | Dog/cat counters, service options, rolling total, summary bottom sheet |
| 14 | Checkout | /checkout | Address autocomplete + pin drop, gate code, toggles, date and window, terms, wallet sheet, “payment pending” |
| 15 | ManagePlan | /plan/manage | Skip visits, pause timeline, vacation calendar, cancel flow with pause offer |
| 10 | CareHub | /care | Up-next hero, path chips, lesson journey |
| 5 | Lesson | /care/lesson/sit | 4 animated steps, quick-check quiz, hold-to-log practice, stamp finish, help sheet |
| 11 | BodyLanguage | /care/body-language | Photo hotspots, relaxed/stressed toggle, drag-to-swipe quiz |
| 6 | VisitLive | /visits/[id] | Animated map, status stepper, report card, thank-you reactions |
| 17 | LockScreen | /demo/lock-screen | Live visit on lock screen (on device: real Live Activity later) |
| 7 | HealthWallet | /health | Vaccines, medicine switches, share-proof sheet |
| 16 | Notifications | /notifications | Filters, dismiss, mark read, settings sheet |
| 12 | Chat | /chat | Quick replies, typing indicator, lesson / slot / photo replies |
| 9 | Passport | /passport | Stamp grid with press animation, monthly recap story |
| 8 | Farewell | /pets/[id]/farewell | Gentle mode, plan-change confirm, memorial |
| Pro 1–2 | StaffToday, StaffVisit | /pro/* | Route, check-in unlocks gate code, photo checklist, issues |
| Admin 1–2 | AdminDashboard, AdminLessons | web only | Dispatch board, storm mode, lesson studio with reviewer sign-off |

## Rules that must survive the rebuild

- Positioning: PawKeep is a free app for every owner (records, reminders, lessons) with member visits where we operate. Onboarding and Home say so.
- Calm visual system: flat buttons (no darker lip), no colored outlines or left stripes on cards, no rings around icons. Cards sit on the page by a soft shadow. One accent (coral) for the main action; service colors only on small icons and dots.
- Home answers "what does my pet need today?": greeting, next visit, health (from records), Today taps, Book at home, latest report.

- All prices are labelled “demonstration pricing”. ZIP coverage is demo data.
- Never show “payment successful” or “booking confirmed” without backend confirmation; use “pending”.
- Vet care is always described as provided by independent licensed veterinarians.
- No invented staff names, certifications or testimonials (staff appear as roles or IDs).
- Farewell mode switches off celebrations, promotions and reminders for that pet.
- Respect the device reduce-motion setting; every animation has a static fallback.
- Streaks never punish: weekly rhythm, rest days count.

## Demo mode (for the shared link)

- `src/data/demoMode.ts`: `tourActive`, `tourStep`, `resetDemo()` (plan back to the $454 default, pets, play minutes, notifications, farewell, Care Pro day). Navigation helpers live in `src/data/demoActions.ts`.
- Guided tour: `src/data/tourSteps.ts` (10 stops) + `src/components/demo/TourOverlay.tsx`. Screens opt in with `useTourTarget('id')`.
- Presenter panel (web, wider than 1000 px) and the floating Demo menu (narrow screens, admin): `src/components/demo/`. Notes per route: `src/data/presenterNotes.ts`.
- Sharing: `public/index.html` (title, Open Graph, Twitter, theme colour), `public/manifest.json`, `assets/og.png` (copy in `public/`). `scripts/postexport.js` makes the preview URL absolute on Vercel (or set `SITE_URL`).
- `npx expo lint` created `eslint.config.js` and added eslint devDependencies on first run.

## Demo accounts and roles

No real auth, passwords, keys or network calls: signing in just picks a demo account (stored in `localStorage` on web, memory elsewhere).

| Account | Role | Lands on |
| --- | --- | --- |
| maya | Owner, Rivera household (Bella, Milo) | `/` |
| alex | Household member, Rivera: view plan, visits, lessons, chat | `/` |
| ruth | Owner, Lee household (Pepper, senior beagle; farewell scenario) | `/` |
| pro-a07 | Care Pro | `/pro` |
| trainer-t01 | Trainer | `/pro` |
| vet-v03 | Independent licensed vet | `/pro` |
| coordinator | Admin: inbox, issues, farewell cases (pricing and service areas locked) | `/admin/inbox` |
| admin | Operations, full panel | `/admin` |

- `src/data/accounts.ts` (accounts, permissions), `permissions.ts` (`can`, route guard), `session.ts` (`signIn`, `signOut`, `switchAccount`, `lastAccountId`).
- The guard runs in `src/components/RouteGuard.tsx` (mounted by `PhoneFrame`): signed out goes to `/sign-in` (`/welcome` stays public for the onboarding story and the tour); signed in, only that role's app.
- Account switcher and sign-out confirmation are global sheets (`openSwitcher()`, `confirmSignOut()` from `src/data/ui.ts`). Switching shows a short transition (`SwitchTransition`).
- Cross-role moments live in `src/data/moments.ts` and `src/data/chatStore.ts` (completed visit, vaccine record, homework, coordinator reply, storm mode). Each is covered by tests in `moments.test.ts`.
- Text size is applied app-wide by `src/components/ScaledText.tsx`; screens import `Text` from there instead of `react-native`. Language lives in `src/data/i18n.ts` (English strings are the keys).
- `resetDemo()` also signs everyone out and restores moments, chat and profile data.

## Ops, Care Pro day, customer depth, clock and scenarios

- **One schedule** (`src/data/schedule.ts`): every visit for every role (Care Pro routes, trainer and vet days, the admin calendar and dispatch board, the customer's visit list). `reassign()` moves a visit between Pros or days, checks the Pro can do the service (conflict otherwise) and sends the household one notification. Customer reschedule/skip are `requestChange()` and stay "pending confirmation".
- **Admin pages**: `/admin/customers` (+ `[householdId]`), `/admin/schedule` (drag on web, Reassign sheet everywhere), `/admin/staff` (+ `[id]`), `/admin/areas` (ZIP grid, Add to coverage), `/admin/pricing` (draft only: `pricingDraft.ts` never touches `src/pricing`), `/admin/reports` (computed, labelled Demo data), `/admin/farewell` (case checklist shown on the owner's farewell screen).
- **Care Pro day** (`proOps.ts`): supplies, start route (customers told), quick messages (post to the household chat as the Pro ID), directions (`directions.ts`, no maps API), offline queue and sync (toggle in the presenter panel / floating menu), end-of-day summary, weekly badges, demo earnings (`payouts.ts`, "not agreed terms").
- **Customer depth**: `/visits`, `/wellness` (weekly check-in, no medical advice), pet weight chart and birthday/adoption card (`petFacts.ts`), one "Ask the account owner" sheet for every blocked action (creates a notification for the owner), emergency help sheet (not an emergency service).
- **Demo clock** (`clockStore.ts`, `demoClock.ts`): starts 8:30 AM. Advance runs the world forward through the same stores. Three scenarios (`scenarios.ts`) switch accounts and use the clock.
- **Polish**: skeleton loaders, error and empty states with a presenter toggle (`demoState.ts`), `Button` without an action shows a "Coming in the MVP" toast, paw-mark icon and splash.
- **Audit**: `node scripts/audit-buttons.js` taps every control as every role and lists any that do nothing (needs puppeteer-core and Chrome).

## Motion, dark mode and interaction layer (batch 7)
- Tokens: `src/theme/tokens.ts` (light + dark pairs, tested), `motion.ts`, `elevation.ts`. On web colours are CSS variables, so Light / Dark / System (Profile, Pro Me, admin sidebar) switches instantly. On native the choice applies the next time the app opens.
- Shared motion components live in `src/components/motion/` (AnimatedPressable, SwipeRow, PullToRefresh, CollapsingBar, FlipCard, PhotoViewer, HoldToConfirm, ProgressRing, CountUp, ScrollScale, QuietMotion …). Every one has a reduce-motion path. Farewell screens are wrapped in `QuietMotion`: no bounce, no haptics.
- Customer: Home time tint + collapsing header + long-press pet menu; Visits swipe rows (skip / reschedule) + pull to refresh + photo viewer; Notifications swipe (mark read / dismiss) + earlier stack; Passport stamp flip; Services carousel scale; web hover tilt on service cards.
- Care Pro: route progress ring, Earlier/Later reorder buttons (`reorderStop` in schedule.ts), hold-to-check-in (Enter key or screen-reader action confirms at once), spring checklist ticks, quick-message bubble, counted-up end-of-day numbers.
- Admin: ⌘K / Ctrl+K command palette (permission aware), collapsible sidebar, schedule drag with lifted shadow and Undo toast, charts that grow in with tap-for-value tips.
- Known limits: native haptics, gestures, blur and the theme-restart behaviour need a real phone; card-to-detail "shared element" transitions are not built (stack screens keep the standard slide); chart tooltips are tap/click, not hover.

## Juicy customer design (batch 8)
- Design system v3: type scale display 40 / h1 32 / h2 24 / h3 20 / body 16 / label 15 / caption 13 (`type` in `src/theme/index.ts`, nothing under 12); palette extended with leaf, sunny, sky and purple (fill, lip, tint, ink; light + dark; AA tested in `tokens.test.ts`). Each service has one colour (yard leaf, litter sunny, grooming pink, vet sky, training coral) in `SERVICE_COLOR`.
- Chunky components: `Button` (Button3D: 4 px lip that compresses on press with a spring), `Chip` (Chip3D), `Card3D` / `IconTile`, `chunky` style for existing cards. Admin gets the same buttons and colours; its layout is unchanged.
- Celebrations and feedback: `juicy/Celebration` (colour flood, paw confetti, stamp slam, count-up), `juicy/FeedbackBanner` (lesson/quiz), `JuicyBar` (thick bar with shine and a pop). Never rendered in farewell (quiet) screens.
- Pip: `pip/Pip` (SVG paw character, six states). Setting `pip` (default on) in Profile. Hidden in farewell, never in Admin.
- Gamified: learning path (`juicy/LearningPath`), lesson stamps. Levels, the weekly paw count, Learn % and daily quests were removed; only routine progress and real-milestone stamps remain.
- Sound: `data/sound.ts` + `scripts/make-sounds.js` (synthesised tones into `assets/sounds`), `expo-audio`. Setting `sound` defaults OFF, toggle in Profile; muted in farewell and follows the iPhone silent switch.
- Lint: `eslint.config.js` added (eslint, eslint-config-expo, typescript as devDependencies). `react-hooks/immutability` is off project-wide because it cannot tell Reanimated shared values from React state. 0 errors.

## Pet health, records, licensing and verification (batch 9)
All demo data. Microchip, license, lot and policy numbers are obviously fake (`DEMO-…`); certificates say "DEMO · not valid"; every verification is labelled "Demo verification"; no lookups, IDs or APIs. No medical advice: due dates and healthy ranges exist only because a vet entered them (seed data stands in for the vet). Licensing is "Rules vary by city or county; check yours". Trainer credentials are "voluntary certifications"; vet licenses are "state veterinary license".

- **Data** (`src/data/`): `petRecords.ts` (one shared store: vaccines, licenses, meds and dose logs, weights, BCS, allergies, diet, insurance, documents with expiring share links, symptom log, owner questions, follow-ups, records requests, and the credentials store for vet licenses, trainer certifications and Care Pro background checks). Derived selectors: `statusOf` (up to date / due soon within 30 days / overdue / expired), `vaccineStatus`, `licenseCheck` (needs a current rabies vaccine), `needsAttention(householdId)` (sorted by date; farewell pets get none), `complianceReport()` for Ops, `searchRecords`, `staffVerification`, `verificationQueue`. The demo day is the REAL date (`TODAY_ISO` from `src/data/today.ts`); authored data is dated around Fri Nov 27, 2026 and shifted with `shiftText` / `shiftIso` / `shiftV`. `guidance.ts` (what's next by stage, seasonal tips by month, when to call the vet; placeholder for vet-advisor review), `trainingPlans.ts` (goals, milestones, clips with timestamped comments, graduate → passport stamp), `vetPatients.ts` (a vet's patients = pets on their own vet visits), `careTeamUi.ts` (global care-team profile sheet).
- **New permissions** (`accounts.ts`): `documents.manage` (owners), `vet.chart` (vet), `training.plan` (trainer), `verification.view` (coordinator, admin), `verification.approve` (Ops admin only). Route rules for `/pro/patients`, `/pro/patient/*`, `/pro/training/*`, `/admin/verification`.
- **Customer**: Health hub `app/health.tsx` (Overview, Vaccines, Meds, Monitoring, Documents, with `?tab=` and `?pet=` links and a records search) built from `src/components/health/*`. Pet ID flip card, guidance and "Pet resume" (`app/pets/[id]/resume.tsx`) on the pet profile; emergency card from the Emergency sheet and the Pet ID; "Needs attention" card on Home and a count badge on the Pets tab; Training plan card and `/care/training` in Care; "Verified care team" badges (visits, chat, homework) open `CareTeamSheet`; the pet long-press menu has Health, Pet ID, Documents and Log a symptom.
- **Vet**: Patients (`/pro/patients`) and chart (`/pro/patient/[id]`, assigned pets only) with Record a vaccine (product, lot, expiry, next due → DEMO certificate; updates the owner's wallet, license check, Needs attention and Ops compliance), weight and BCS, healthy range, medication, follow-up, records request and owner-question replies. Profile shows the license with Demo verification.
- **Trainer**: Training plans (`/pro/training`, `/pro/training/[id]`), clip feedback, graduate, homework; profile shows voluntary certifications with CE hours.
- **Ops**: `/admin/verification` (queue, expiry alerts, review sheet, approve / request update / reject with a reason; coordinator views only). Badges update on Staff pages and care-team sheets. Pet compliance panel on the customer page and in Reports.
- **Demo**: tour stops for the Pet ID and the vet recording a vaccine; scenario "Vaccine day"; presenter notes; `resetDemo()` restores records, credentials and training. `noHexInApp.test.ts` also guards colors.
- **Needs a real phone**: file picker (the web uses a real input; phones use a sample file name because no picker package is installed), "Download image" (canvas on the web; a toast on phones), flip and sheet gestures, haptics, share links (all demo URLs open nothing).

- **US English and wording tests**: `src/usEnglish.test.ts` fails on British spellings anywhere in app/ or src/; `src/wordingAudit.test.ts` guards the medical, licensing and verification wording rules (no diagnosis or reassurance, trainers hold voluntary certifications, vet credential = state veterinary license, every Verified with Demo verification, every certificate DEMO · not valid, obviously fake numbers).


## Simplification pass (customer app)
- **Tabs**: Home, Visits, Care, Health, Account (`app/(tabs)/`). Services (`/services`), Plan, Passport (`/passport?pet=`) and Pets are pushed screens; Passport is a section of the pet profile. `/pets` redirects to Account, which holds the pets list (with Add pet), plan and billing, household, profile, settings, notification settings, help and sign out (`/profile?s=` sections).
- **Pet switcher** (`src/components/PetSwitcher.tsx`, `src/data/selectedPet.ts`) on Home, Care and Health. Tab badges show only unread messages or overdue items, with an accessible label.
- **Home** (`src/components/home/*`, `src/data/homeData.ts`): next visit, Due today (routine and vet only), quick log. First-run (Sam Carter): pending first visit plus a 3-step checklist.
- **Routine**: new pets start with meals and vet medicines only. Water, walks, potty, litter, treats and grooming are opt-in on the "Add more to track" step. Times use the platform picker (`TimePick`, `.web` variant).
- **Quick logging**: due meals and medicines show "Fed ✓" / "Given ✓" in Updates and the lock-screen mock (`src/data/quickLog.ts`); entries read "Logged from notification".
- **Demo handle**: the "⋯" handle shows on phone-sized screens only in presenter mode (`?presenter=1` on web, see `src/data/presenterMode.ts`) and sits in the bottom safe area.
- **Demo clock**: the day is the real date; only the time of day is demo time. Known limit: the pricing module's plan-calendar weekday defaults (yard Monday, litter Thursday, groom Saturday) are fixed, so they can differ from the shifted schedule's weekdays.

## Partners (Phase 4)
- `src/data/partners.ts`: made-up Austin partners (pet shops, shelters, apartment managers, realtors), codes, QR (`qrMatrix.ts`, pre-generated), referrals per household, `statsFor` (signups, paying, 2nd-month retention, rewards owed, always "pending"), `perksFor`. The reward rule and amount come from `MONEY_CONFIG` in `money.ts`.
- Welcome and sign-up have a "Have a code? / Scan store QR" field (`ReferralField`); a valid code shows "First visit free · demo" and `claimPending` stores the partner on the household at sign-in.
- Perks strip on Home, Perks list in Account, each with a member store card. Admin → Partners (`partners.view`: Owner and Finance). Partner store login (`partner-store`, `/partner`) is read-only.
- Pitch path: `PITCH_PATH` in `presenterNotes.ts` (also in the README).
