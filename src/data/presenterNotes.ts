import { DEFAULT_PLAN_TOTAL } from '../pricing';

/** Notes for the presenter panel, keyed by route pattern. Staff appear as roles only. */
export type PresenterNote = { screen: string; bullets: string[]; tryThis?: string };

export const PRESENTER_NOTES: Record<string, PresenterNote> = {
  '/welcome': { screen: 'Welcome', bullets: ['Three-slide story, then a ZIP coverage check (demo ZIPs only).', 'Pet builder ends in a starter plan reveal.', 'Prices and coverage are demonstration data.'] },
  '/sign-in': { screen: 'Sign in', bullets: ['Apple, Google and email with validation.', 'Password strength meter and a reset sheet.'] },
  '/': { screen: 'Home', bullets: ['In order: pet photos, four service tiles (Scoop, Groom, Vet, Train), the next visit with its Pro, the latest report with a one-tap rating, and Today’s three quick taps.', 'Each tile says what the plan still includes this month, or “from” a demo price. The inbox icon shows an unread dot for chat.', 'Sam Carter sees the first-run Home: a pending first visit. The checklist moved to Pets → Today.'], tryThis: 'Tap Groom, pick a time, confirm: three taps.' },
  '/account': { screen: 'Account', bullets: ['Pets (with Add pet), plan and billing, household, profile, settings, notification settings, help and sign out.', 'Each pet’s profile holds its passport stamps and monthly recap.'] },
  '/pets': { screen: 'Pets', bullets: ['One page per pet with three sections: Today, Training and Records. It replaces the old Care and Health tabs (/care and /health still open).', 'Pick the pet by photo. Add pet and the profile are one tap away.'] },
  '/book': { screen: 'Book · service', bullets: ['Step 1 of 3. Four services; each says what the plan still includes this month or a “from” price (demo).', 'Scoop is yard care for dogs and litter care for cats; training is dogs only.'] },
  '/book/slot': { screen: 'Book · time slot', bullets: ['Step 2 of 3. Every slot shows one available Pro: photo, rating and a Verified badge.', 'Only verified Pros who cover the ZIP and do the service are offered, and nobody is double-booked.'] },
  '/book/confirm': { screen: 'Book · confirm', bullets: ['Step 3 of 3. Says “Uses 1 included groom” or shows the add-on price (demo).', 'Payment stays pending: there is no backend, so nothing is charged or confirmed.'], tryThis: 'Book a groom as Maya, then book a second one: the add-on price appears.' },
  '/book/done': { screen: 'Book · requested', bullets: ['The booking is already in Visits and on the Pro’s route. It says requested, never confirmed.'] },
  '/pros/[id]': { screen: 'Pro profile', bullets: ['Five checks with dates: ID, background, license or certificates, insurance, skills. Rating and visit count.', 'Texas does not license groomers or trainers, so they show certificates; vets show a state license. All demo verification.'] },
  '/profile': { screen: 'Profile', bullets: ['Personal info, addresses, household members and payment methods.', 'Text size, reduce motion and language (English / Español) apply across the app.', 'Alex, a household member, sees plan and payment as view-only.'], tryThis: 'Sign in as Alex and open Profile: payment and plan changes say “Ask Maya, the account owner”.' },
  '/visits': { screen: 'Visits', bullets: ['Month calendar with a dot per service, plus today, upcoming and past.', 'Reschedule and skip are requests: “pending confirmation”, never confirmed.', 'Reflects admin reassignments and Pro completions.'], tryThis: 'Swipe a visit left to skip or right to reschedule (each opens a confirmation). In Ops, drag Bella’s Monday visit to Tuesday, then open Visits as Maya.' },
  '/wellness': { screen: 'Weekly check-in', bullets: ['Four gentle questions, no scores and no medical advice.', 'Answers go on Pepper’s timeline and to the coordinator.'], tryThis: 'Submit a check-in as Ruth, then open the Lee customer page as the coordinator.' },
  '/admin/customers': { screen: 'Admin · Customers', bullets: ['Search and filter households by plan status, farewell and open issues.', 'Each row opens one page for the whole household.'] },
  '/admin/customers/[id]': { screen: 'Admin · Customer page', bullets: ['Members, pets, plan, visits, chat, issues, notes and a full timeline.', 'Actions depend on the role: message, note, reschedule, open farewell case.'], tryThis: 'Add an internal note and message the household; both appear in the timeline.' },
  '/admin/schedule': { screen: 'Admin · Schedule', bullets: ['Week view by Care Pro. Drag a visit, or tap it for the Reassign sheet.', 'A Pro who can’t do that service shows a conflict. Routes and customer visit times follow the shared schedule.', 'After a drag an Undo toast appears. ⌘K / Ctrl+K opens the command palette.'], tryThis: 'Drag Bella’s Monday yard visit to Pro C-11, then switch to Maya.' },
  '/admin/staff': { screen: 'Admin · Staff and partners', bullets: ['Care team by ID with services, areas, documents and background-check status (demo).', 'Partner entries are demo businesses; the provider model is not decided.'] },
  '/admin/staff/[id]': { screen: 'Admin · Team member', bullets: ['Availability, today’s route and what is coming up.'] },
  '/admin/reports': { screen: 'Admin · Reports', bullets: ['Visits, completion, ratings, issues, lessons and waitlist, all labeled Demo data.', 'Figures come from the demo schedule and stores.'] },
  '/admin/farewell': { screen: 'Admin · Farewell cases', bullets: ['A calm checklist per case. Each step shows on the owner’s farewell screen.', 'No celebrations, promotions or storm notices for these households.'], tryThis: 'Tick “Home visit arranged with an independent vet”, then open Pepper’s farewell screen as Ruth.' },
  '/pets/[id]': { screen: 'Pet profile', bullets: ['Timeline and About tabs.', 'Care notes are what the Care Pro sees before a visit.'] },
  '/pets/new': { screen: 'Add a pet', bullets: ['Photo, breed, birthday, weight and traits.', 'Ends with a passport card flip.'] },
  '/pets/[id]/farewell': { screen: 'Farewell', bullets: ['Gentle mode switches off celebrations, promotions and reminders for that pet.', 'Vet care is by independent licensed veterinarians.'] },
  '/services': { screen: 'Services', bullets: ['Five bookable services plus Farewell care (not a product).', 'Species rules decide who is eligible.', 'Plan pill updates live. Demonstration pricing.'] },
  '/services/[id]': { screen: 'Service detail', bullets: ['What happens on a visit, what is included, sample report.', 'Add to plan with undo; price comes from one pricing engine.', 'Vet care always names independent licensed veterinarians.'] },
  '/services/quiz': { screen: 'Find my plan', bullets: ['A short quiz that recommends a preset plan.'] },
  '/plan': { screen: 'Your plan', bullets: ['Counters, per-service options and a rolling total.', `Default demo plan is $${DEFAULT_PLAN_TOTAL} a month.`, 'Example month calendar shows visit days.'] },
  '/plan/manage': { screen: 'Manage plan', bullets: ['Skip visits, pause, vacation calendar.', 'Cancel flow offers a pause first.'] },
  '/checkout': { screen: 'Checkout', bullets: ['Address, access notes, first visit and window.', 'Ends in “payment pending”, never “success”.'] },
  '/pets/[id]/lessons': { screen: 'Learning path', bullets: ['The full winding learning path for this pet, opened from Pets → Training.', 'Back returns to Pets.'] },
  '/care': { screen: 'Care hub', bullets: ['The pet’s routine for today, then a winding learning path with big lesson nodes.', 'Only real milestones get a celebration: a first visit report, a finished lesson, a new stamp.'], tryThis: 'Log a meal, then finish a lesson and watch the stamp.' },
  '/care/lesson/[slug]': { screen: 'Lesson', bullets: ['Four animated steps with Pip’s tips, a quick check and hold-to-log practice.', 'Right answers get a green “Spot on!”, others a gold “Almost!” banner. Finishing plays a celebration.'] },
  '/care/body-language': { screen: 'Body language', bullets: ['Photo hotspots and a swipe quiz.'] },
  '/visits/[id]': { screen: 'Live visit', bullets: ['Animated map and status stepper.', 'Report card and thank-you reactions.', 'Use “simulate next update” to advance.'] },
  '/demo/lock-screen': { screen: 'Lock screen', bullets: ['Shows the live visit as a lock-screen card; a real Live Activity is a device feature for later.'] },
  '/health': { screen: 'Health hub', bullets: ['Overview, Vaccines, Meds, Monitoring and Documents for each pet, with search.', 'Due dates and healthy ranges are only what a vet entered. Nothing is medical advice.', 'License tracker, Pet ID, emergency card and documents with expiring share links (all demo).'], tryThis: 'Run the “Vaccine day” scenario, or open Documents and scan a certificate.' },
  '/pets/[id]/resume': { screen: 'Pet resume', bullets: ['Generated from records: vaccines, training, temperament and the care team.', 'Preview first, then share with an expiring link (demo).'] },
  '/care/training': { screen: 'Training plan', bullets: ['Goals, milestones, practice clips and timestamped trainer feedback.', 'Graduating a milestone adds a passport stamp.'] },
  '/pro/patients': { screen: 'Vet · Patients', bullets: ['Only pets on this vet’s own visits. Charts are permission-checked.'] },
  '/pro/patient/[id]': { screen: 'Vet · Patient chart', bullets: ['Record a vaccine, weight and BCS, medication, healthy range, follow-ups and requests.', 'Certificates say DEMO · not valid and the owner’s wallet updates at once.'], tryThis: 'Record Bella’s rabies, then switch to Maya.' },
  '/pro/training': { screen: 'Trainer · Plans', bullets: ['A plan per dog. Voluntary certifications, not a government license.'] },
  '/pro/training/[id]': { screen: 'Trainer · Dog plan', bullets: ['Log steps, graduate a milestone, leave clip feedback, assign homework.'] },
  '/pro/apply': { screen: 'Pro · Apply', bullets: ['Eight steps with a progress tracker: application, ID and selfie, background-check consent, license or certificates, insurance with an expiry date, skills check, payout setup, go live.', 'Vets enter a Texas license number; groomers and trainers upload certificates. Everything is simulated and labeled demo.'], tryThis: 'Sign in as Pro N-01, finish the steps, submit, then approve it in Admin → Verification.' },
  '/pro/programs': { screen: 'Pro · Programs', bullets: ['A trainer or independent vet creates a program: name, sessions, goals, price, who it is for.', 'It goes to the Operations review queue before customers can book it.'] },
  '/admin/money': { screen: 'Admin · Money', bullets: ['Only the Owner and Finance roles see it. The month summary shows collected, paid to Pros, vet pass-through, card fees, rewards, the Firstmeta fee and PawKeep’s margin, each with a bar.', 'Tap a payment to see its split. A groom is 75% to the groomer, the card fee comes off, and PawKeep keeps the rest. All rates are demo: “Demo rates, not agreed terms”. Every payment is pending.'], tryThis: 'Book an add-on groom as Maya, then open Money as Finance: it is in the list.' },
  '/admin/partners': { screen: 'Admin · Partners', bullets: ['Demo pet shops, shelters, apartment managers and realtors in Austin, each with a code and a QR. Shows signups, paying customers, 2nd-month retention and rewards owed (pending).', 'A reward is paid once, when a referred customer reaches their 2nd paid month. Copy or print a partner’s QR from its sheet. Owner and Finance manage it; Operations sees it read-only.'], tryThis: 'Open Acme Demo Pet Shop (demo), then copy its code.' },
  '/partner': { screen: 'Partner store', bullets: ['Read-only demo login: this store’s own QR, signups and pending rewards. Customers show as numbers, never names.', 'No pricing, no admin tools.'] },
  '/admin/programs': { screen: 'Admin · Programs', bullets: ['Review queue for programs. Approve and it shows on the Pro profile and under Book → Train (or Vet).', 'Only the Operations admin decides; the coordinator can view.'] },
  '/admin/verification': { screen: 'Admin · Verification', bullets: ['Vet licenses, trainer certifications and Care Pro background checks. All simulated (Demo verification).', 'The coordinator can view; only the Operations admin approves, requests updates or rejects (with a reason).', 'Badges update everywhere, including staff pages and care-team profile sheets.'], tryThis: 'As Ops admin, approve Vet V-05’s license, then open the Staff page.' },
  '/notifications': { screen: 'Updates', bullets: ['Filters, dismiss and mark read.', 'Texts and promotions are opt-in.'] },
  '/chat': { screen: 'Care Coordinator chat', bullets: ['Quick replies and a typing indicator.', 'Replies can carry lessons, slots and photos.'] },
  '/passport': { screen: 'Passport', bullets: ['Stamp grid with press animation.', 'Monthly recap story.'] },
  '/recap': { screen: 'Monthly recap', bullets: ['A story-style summary of the month.'] },
  '/pro': { screen: 'Care team · Today', bullets: ['Care Pro: route, check-in unlocks the gate code. Trainer: training sessions. Independent vet: home vet visits.', 'Staff appear as roles or IDs only.', 'Everything they do is shared with the customer app in memory.'], tryThis: 'As Pro A-07, complete Bella’s yard visit, then Switch account to Maya: the visit is Completed with a report and a notification.' },
  '/pro/schedule': { screen: 'Care Pro · Schedule', bullets: ['The week ahead for the Care Pro.'] },
  '/pro/issues': { screen: 'Care Pro · Issues', bullets: ['Issues reported during visits.'] },
  '/pro/me': { screen: 'Pro · Me and Earnings', bullets: ['Earnings: the weekly payout, with each line “On hold” until 48 hours after the visit is done with photos, and “Held: complaint open” while a complaint is open.', 'Tips are shown separately (100% to the Pro, never held), plus the late-cancel fee line. Demo rates, not agreed terms.'], tryThis: 'Sign in as Pro A-07: the Chen litter visit is held for an open complaint.' },
  '/pro/visit/[id]': { screen: 'Care Pro · Visit', bullets: ['Photo checklist and issue reporting.', 'Submitting notifies the household through the backend (mocked here).'], tryThis: 'Finish the checklist and Complete visit on Bella’s stop, then switch to Maya.' },
  '/pro/session/[id]': { screen: 'Trainer · Session', bullets: ['Add session notes and assign a homework lesson to the owner.', 'Homework appears in the owner’s Care hub as “Assigned by your trainer”.'], tryThis: 'On Bella’s 2:00 session, assign “Loose-leash walking”, then switch to Maya and open Care.' },
  '/pro/vet/[id]': { screen: 'Independent vet · Visit', bullets: ['Visit notes and vaccine records, by an independent licensed veterinarian.', 'Records appear in the owner’s health wallet.'], tryThis: 'On Bella’s visit, add a Rabies record, then switch to Maya and open the health wallet.' },
  '/admin': { screen: 'Admin · Dispatch', bullets: ['Dispatch board, KPIs and storm mode.', 'Web only, full width.', 'Pricing and service areas need the admin role.'], tryThis: 'Turn on Weather reschedule, then switch to Maya: her yard visit moved and she has one notification. Households in farewell mode get none.' },
  '/admin/inbox': { screen: 'Coordinator · Inbox', bullets: ['Household chats, issues and farewell cases in one inbox.', 'Replies post as Care Coordinator.', 'Pricing and service areas are locked for this role.'], tryThis: 'Reply to Maya’s chat, then switch to Maya: the reply is in her chat with an unread badge.' },
  '/admin/pricing': { screen: 'Admin · Pricing', bullets: ['Current demo prices from the one pricing module, read-only.', 'A draft with an effective date is stored separately and never changes what customers are charged.', 'Existing subscribers keep their price until notified.'], tryThis: 'Draft a new yard price, then check Your plan as Maya: still unchanged.' },
  '/admin/areas': { screen: 'Admin · Service areas', bullets: ['A stylised ZIP grid: covered versus waitlist demand. No real map.', 'Add to coverage moves a ZIP in, and the welcome ZIP check follows.'], tryThis: 'Add 78745 to coverage, then try 78745 in the welcome ZIP check.' },
  '/admin/lessons': { screen: 'Admin · Lesson studio', bullets: ['Lessons need reviewer sign-off before publishing.'] },
};

/** Turns a real pathname into the key used above. */
export function routeKey(pathname: string): string {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (PRESENTER_NOTES[p]) return p;
  const parts = p.split('/').filter(Boolean);
  const candidates = [
    '/' + parts.slice(0, -1).concat('[id]').join('/'),
    '/' + parts.slice(0, -1).concat('[slug]').join('/'),
    '/' + [parts[0], '[id]', ...parts.slice(2)].join('/'),
  ];
  return candidates.find((c) => PRESENTER_NOTES[c]) ?? p;
}

export const notesFor = (pathname: string): PresenterNote =>
  PRESENTER_NOTES[routeKey(pathname)] ?? { screen: 'PawKeep demo', bullets: ['Explore freely. Everything here is demonstration data.'] };


/** The 5-minute partner pitch, in order. Each step names the account to use and the screen to open. */
export type PitchStep = { n: number; minutes: string; screen: string; account: string; route: string; say: string };
export const PITCH_PATH: PitchStep[] = [
  { n: 1, minutes: '0:00', screen: 'Home', account: 'maya', route: '/', say: 'Four service tiles, the next visit with a verified Pro, the latest report, three quick taps and a Perks strip.' },
  { n: 2, minutes: '0:45', screen: 'Book a groom', account: 'maya', route: '/book', say: 'Three taps: service, time slot (each with a verified Pro), confirm. It says “Uses 1 included groom” or shows the add-on price. Payment stays pending.' },
  { n: 3, minutes: '1:45', screen: 'Pro profile and Verified badge', account: 'maya', route: '/pros/groomer-g02', say: 'Groomer G-02: five checks with dates, certificates (Texas does not license groomers), rating and visits. Every Pro is verified. A new applicant is approved in Admin → Verification (Pro N-01 finishes the Apply flow).' },
  { n: 4, minutes: '2:30', screen: 'Pro earnings', account: 'groomer-g02', route: '/pro/me', say: 'Sign in as Groomer G-02: the weekly payout at 75% of the session price, each line On hold until 48 hours after a visit is done with photos, tips apart. Pro A-07 (scooping) shows per-stop payroll lines with no holds. Demo rates, not agreed terms.' },
  { n: 5, minutes: '3:15', screen: 'Admin Money', account: 'finance', route: '/admin/money', say: 'Collected, paid to Pros, vet pass-through, rewards, Firstmeta fee and margin. Tap a groom payment: 75% to the groomer, the card fee, and the rest to PawKeep (demo rates).' },
  { n: 6, minutes: '4:00', screen: 'Partners', account: 'finance', route: '/admin/partners', say: 'Pet shops and agencies bring customers with a code or QR. Signups, paying customers, 2nd-month retention, rewards owed (pending). Sign in as Partner store for the partner’s own view.' },
  { n: 7, minutes: '4:30', screen: 'Waitlist ZIP', account: 'sam', route: '/welcome', say: 'Enter 78745: Austin, not covered yet, so it joins the waitlist. 78704 and 78701 are covered. Operations sees demand in Service areas.' },
];
