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
| 2 | Home | / | Story row + full-screen story viewer, pet switcher, care rings + “log play” paw burst, swipeable Today cards, care rhythm week, recap card |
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

- All prices are labelled “demonstration pricing”. ZIP coverage is demo data.
- Never show “payment successful” or “booking confirmed” without backend confirmation; use “pending”.
- Vet care is always described as provided by independent licensed veterinarians.
- No invented staff names, certifications or testimonials (staff appear as roles or IDs).
- Farewell mode switches off celebrations, promotions and reminders for that pet.
- Respect the device reduce-motion setting; every animation has a static fallback.
- Streaks never punish: weekly rhythm, rest days count.
