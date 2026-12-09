/*
# OCAI Awards schema (users, awards, nominations)

1. New Tables
- `users` — registered accounts for the awards portal.
  - `id` (uuid, primary key, default gen_random_uuid())
  - `name` (text, not null) — full display name.
  - `email` (text, not null, unique, lowercase) — sign-in identifier.
  - `password_hash` (text, not null) — bcrypt hash; never exposed via the app API.
  - `role` (text, not null, default 'user') — 'user' or 'admin'.
  - `nominated_award_ids` (uuid array, default '{}') — award categories the user has already nominated in (business rule: max 2).
  - `created_at`, `updated_at` (timestamps).
- `awards` — award categories available for nomination.
  - `id` (uuid, primary key), `title`, `slug` (unique), `description`, `eligibility`, `icon` (emoji, default '✨'), `accent` (theme color, default 'blue'), `is_active` (boolean, default true), timestamps.
- `nominations` — submitted nomination records.
  - `id` (uuid, primary key), `nomination_id` (text, unique, human-readable reference like OCAI-2026-XXXXXXXX).
  - `user_id` (uuid, not null, references users) — the nominator.
  - `award_id` (uuid, not null, references awards) — the category.
  - `is_self` (boolean), `nominee_name`, `age_group` (check: 8-12, 13-17, 18-25, 26-40, 41+), `mobile`, `email`, `social_url` (optional), `bio` (max 1200).
  - `guardian_name`, `guardian_relationship`, `guardian_mobile` — required in app logic for nominees aged 8–17.
  - `status` (check: Pending, Accepted, Rejected, default 'Pending'), `admin_remarks` (default '').
  - `created_at`, `updated_at` (timestamps).
  - Unique constraint on (`user_id`, `award_id`) — one nomination per user per category.

2. Modified Tables
- None.

3. Security
- Row Level Security enabled on all three tables.
- No anon/authenticated policies are added intentionally: this app is served through its own Express API server, which connects to the database with a privileged server-side connection and enforces all access rules (JWT sessions, admin checks, ownership, business limits) in server code. The public Data API path is therefore locked down by default.
- No grants to anon/authenticated: the browser never talks to the database directly.

4. Important Notes
- The Express server maps these snake_case columns to the camelCase JSON shapes the frontend expects.
- A unique index on lower(email) is created explicitly to back the case-insensitive uniqueness rule.
*/

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  nominated_award_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS awards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL,
  description text NOT NULL,
  eligibility text NOT NULL,
  icon text NOT NULL DEFAULT '✨',
  accent text NOT NULL DEFAULT 'blue',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS nominations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nomination_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  award_id uuid NOT NULL REFERENCES awards(id) ON DELETE CASCADE,
  is_self boolean NOT NULL DEFAULT true,
  nominee_name text NOT NULL,
  age_group text NOT NULL CHECK (age_group IN ('8-12', '13-17', '18-25', '26-40', '41+')),
  mobile text NOT NULL,
  email text NOT NULL,
  social_url text NOT NULL DEFAULT '',
  bio text NOT NULL,
  guardian_name text NOT NULL DEFAULT '',
  guardian_relationship text NOT NULL DEFAULT '',
  guardian_mobile text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Rejected')),
  admin_remarks text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique_idx ON users (lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS awards_slug_unique_idx ON awards (slug);
CREATE UNIQUE INDEX IF NOT EXISTS nominations_reference_unique_idx ON nominations (nomination_id);
CREATE UNIQUE INDEX IF NOT EXISTS nominations_user_award_unique_idx ON nominations (user_id, award_id);
CREATE INDEX IF NOT EXISTS nominations_user_idx ON nominations (user_id);
CREATE INDEX IF NOT EXISTS nominations_award_idx ON nominations (award_id);
CREATE INDEX IF NOT EXISTS nominations_status_idx ON nominations (status);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE awards ENABLE ROW LEVEL SECURITY;
ALTER TABLE nominations ENABLE ROW LEVEL SECURITY;
