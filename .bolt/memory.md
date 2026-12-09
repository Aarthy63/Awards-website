# Project memory

## Product intent & audience

- Web app with two layers: React frontend + Express backend backed by MongoDB.
- Domain features include users, awards, and nominations (signup/login, nomination submission).
- User's immediate goal: get a working live preview of the site.

## Brand personality & voice

- Not yet inferred.

## Visual design & UX direction

- Not yet inferred beyond React frontend; no design tokens observed.

## Decisions, constraints & rationale

- Environment constraint: MongoDB is not available in the dev/preview environment; backend can't start without it.
- Backend issue: the API process hangs silently at startup instead of failing fast, which can stall the entire shared dev/preview command.
- Proposed path (awaiting user choice): migrate data layer from MongoDB to the available Supabase instance (recommended, keeps frontend unchanged) vs. keep MongoDB with static preview and non-functional auth/nomination flows.
- Frontend builds successfully; the blocker is entirely on the backend/data layer.

## Open questions & assumptions

- Awaiting user decision: migrate to Supabase, or keep MongoDB with degraded preview?
- Assumption (pending confirmation): all dynamic features (auth, nominations) depend on the backend — no static fallbacks exist yet.