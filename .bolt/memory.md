# Project memory

## Product intent & audience

- Web app: OCAI awards platform — React frontend + hosted API on Supabase Edge Functions backed by Supabase database.
- Features: user signup/sign-in, browsing award categories, submitting nominations, tracking nomination status, and an admin review console with access control.
- User's goal achieved: clean, fully working live preview.

## Brand personality & voice

- Not yet inferred.

## Visual design & UX direction

- Not yet inferred beyond React frontend; no design tokens observed.

## Decisions, constraints & rationale

- MongoDB is unavailable in the dev/preview environment; original Express backend hung silently at startup and crashed the shared preview command.
- Resolved by migrating the entire API to Supabase Edge Functions (same endpoints, DB connection built in), so frontend code works unchanged and only the site runs locally.
- Old MongoDB server code was removed as dead code; test data cleaned up after verification.
- All flows verified end-to-end live: auth, awards listing, nomination submission/tracking, admin access control.
- Seeded admin account: `admin@ocai-awards.local` / `OcaiAdmin2026!` (shared with user; advised to change password).

## Open questions & assumptions

- User should rotate the seeded admin password; no confirmation yet.
- Supabase project/credentials presumably pre-provisioned in the environment; assume they persist across sessions (unverified).