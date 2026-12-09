/*
# Seed award categories and administrator account

1. Purpose
- Insert the four OCAI Awards categories (Tech Innovator, Young Achiever, Social Impact, Creative Genius) if they are not already present.
- Insert the seeded administrator account used by the management console.
- Remove a redundant duplicate email index created during setup.

2. Tables affected
- `awards`: up to 4 new rows, matched on the unique `slug` column so re-running never duplicates.
- `users`: up to 1 new row (role 'admin'), matched on the unique case-insensitive email index so re-running never duplicates.

3. Security
- No policy or grant changes. RLS stays enabled with no anon/authenticated policies; access flows through the app's server layer only.

4. Important Notes
- The admin password is stored as a bcrypt hash, never in plain text.
- The seed password is a placeholder meant to be changed after first sign-in.
*/

DROP INDEX IF EXISTS users_email_key;

INSERT INTO awards (title, slug, description, eligibility, icon, accent)
VALUES
  ('Tech Innovator', 'tech-innovator', 'For groundbreaking technology, ideas, and solutions.', 'Open to creators whose work uses technology to solve a meaningful problem.', '⚙️', 'blue'),
  ('Young Achiever', 'young-achiever', 'For exceptional achievements and leadership.', 'Open to emerging leaders who have made a positive impact in their community.', '🚀', 'violet'),
  ('Social Impact', 'social-impact', 'For positive social change and community service.', 'Open to individuals creating measurable change through service or advocacy.', '💖', 'rose'),
  ('Creative Genius', 'creative-genius', 'For excellence in art, design, and creative expression.', 'Open to artists and creators whose original work inspires others.', '💡', 'mint')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO users (name, email, password_hash, role)
VALUES ('OCAI Administrator', 'admin@ocai-awards.local', '$2a$12$1Ewg5Uxi2VpwUkxa04IBNORXdIFWS.JHtUuEdAcakofwYXcF5TPf2', 'admin')
ON CONFLICT (lower(email)) DO NOTHING;
