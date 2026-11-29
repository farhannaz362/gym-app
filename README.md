# GymApp — clickable mock (no backend)

A white-labelled gym app for gyms in Pakistan, built as a **clickable mock** with demo
data. Everything runs in the browser as static HTML/CSS/JS — no build step, no backend,
no real payments.

**Live preview:** https://farhannaz362.github.io/gym-app/
**Demo gym:** 313 Fitness Club, Lahore · **Demo member:** Ahmed, Plan Gold, Rs 5,000/month

> **Name:** "GymApp" is a working title, defined in one place (`js/config.js` → `APP_NAME`).
> Renaming the app is a one-line change there. The final name is still to be decided.

## What is inside

**Member app** (phone, 393px — pick "Member app" on the landing page)
- Login: OTP-first (demo code `123456`) with "Login with password instead", join with invite code (demo code `GYM-313`)
- Home: week strip, three activity rings, sessions left, next session, monthly challenge, body weight
- Pass: QR code that refreshes every 30 seconds with countdown + tap-to-refresh, checked-in state, grace banner, expired-state preview
- Workouts: starter plans (Push / Pull / Legs, Full Body), exercise library, live workout player (set steppers, rest timer, plate maths, RIR, PRs)
- Meals: high-protein desi meal plans + grocery list
- Stats: charts, activity heatmap, per-muscle sets vs targets, personal records
- Profile / Membership: plan + expiry, renew (JazzCash / Easypaisa / cash), freeze request, My Issues, Our Equipment, settings (dark mode, language, streak strictness)
- Issues, notifications inbox, streak celebration screen
- Dark mode throughout (toggle in Settings, remembers your choice)

**Owner dashboard** (desktop web — pick "Owner dashboard" on the landing page)
- Dashboard: Inside Now, check-ins, revenue, expiring this week, drift-before-renewal
- Scanner: simulate a scan with enumerated results (checked-in, already checked-in, in grace, expired, frozen, wrong gym, code already used), pending-sync count, manual check-in (D-21)
- Members: search + status filters, member profile (renew, freeze, edit, deactivate), add member
- Payments: billing list, pending approvals, receipts, failed payments
- Issues: ticket list + detail with replies, resolve/close, escalation clocks
- Equipment: list, detail, add/edit, mark out of service / back in service
- Reports: drift report, attendance, revenue, PDF export (mock)
- Settings: gym profile, plans & prices, staff, packages (Basic QR / Standard QR+NFC / Enterprise QR+NFC+Fingerprint)
- Role switcher: Owner / Manager / Front Desk / Trainer (Trainer is read-only)

## Packages (proposed)

| Package | Entry | Includes |
|---|---|---|
| Basic | QR | Memberships + renewals, payments, Inside Now, in-app ticketing, streaks |
| Standard | QR + NFC | Everything in Basic + NFC tap entry, WhatsApp auto-tickets, workouts, meals, equipment, trainer bookings |
| Enterprise | QR + NFC + Fingerprint | Everything in Standard + fingerprint terminal, multi-branch, drift reports, PDF export, AI coach, API |

## Entry methods

QR (core, V1) · NFC tap (Standard) · Fingerprint terminal (Enterprise, gym preference) · Manual Front Desk check-in (fallback).

## Tech

- Plain HTML/CSS/JS, no framework, no build step — GitHub Pages serves `index.html` directly.
- Design: Appetite UI Fitness style (393px mobile screens, week strip, activity rings, cards + chips, segmented controls, tab bar), light + dark.
- All data is fake and lives in `js/data.js`. Actions update in-memory mock state only.

## Files

```
index.html        — shell + landing page
css/style.css     — design system (light/dark tokens, components)
js/config.js      — the ONE place the app name lives
js/data.js        — mock data (members, payments, issues, equipment, workouts, meals)
js/app.js         — router, theme, QR drawing, toasts, sheets
js/member.js      — member app screens
js/dash.js        — owner dashboard screens
```

## Status

Mock only. Not a production app: no real auth, no real payments, no backend, no
fingerprint/NFC hardware integration. Built from the spec pack in
`claude-code-specs/` (01–07) plus the OpenGym findings (weekly streaks, starter plans,
plate calculator, drift-before-renewal).
