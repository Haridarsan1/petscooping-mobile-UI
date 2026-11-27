# Prompt for Claude Code

Paste this into Claude Code from the root of the `petscooping-mobile-ui` repo.

---

Read `HANDOFF.md` and every file in `design-reference/screens/` before writing code. They are the
approved PawKeep demo design. Rebuild them faithfully as an Expo app; do not redesign.

Stack: Expo (latest SDK), TypeScript, Expo Router, react-native-reanimated, react-native-gesture-handler,
expo-haptics, expo-image, @expo-google-fonts/unbounded and @expo-google-fonts/manrope. Web output
`single` (SPA) so it can be hosted on Vercel.

Structure:
- `src/theme/` tokens from HANDOFF.md (colours, type, radius, spacing, shadows)
- `src/pricing/` one pricing engine + unit tests (the default plan must total $454)
- `src/data/` demo household (Maya Rivera; Bella the puppy, Milo the cat) behind a mock API
  with the same shapes a real API will use
- `src/components/` shared pieces: Button, Chip, Switch, BottomSheet, CareRings, PawBurst,
  StampBadge, StoryViewer, SwipeCard, TabBar
- `app/` one route per screen as listed in HANDOFF.md

On wide screens (web), centre the app inside a 390×844 phone frame with rounded corners so it
looks like a phone; on real phones it fills the screen.

Work in phases and stop after each one with a short report (files, screens, what to check):
1. Setup, theme, fonts, tab bar, phone frame, pricing engine + tests
2. Welcome, Sign in, Home
3. Pets, Add pet, Plan builder, Checkout, Manage plan
4. Care hub, Lesson, Body language, Passport
5. Visit live, Lock screen demo, Health wallet, Notifications, Chat, Farewell
6. Staff screens under `/pro`, admin screens under `/admin` (web layout)
7. Polish: reduce-motion fallbacks, accessibility labels, 44 px targets, small-screen check

Do not push, deploy or add real payment, auth or analytics keys. Keep every rule in
“Rules that must survive the rebuild” in HANDOFF.md.
