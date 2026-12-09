import { query } from "./config/db.js";

const USER_COLUMNS = "id, name, lower(email) AS email, password_hash, role, nominated_award_ids, created_at, updated_at";
const AWARD_COLUMNS = "id, title, slug, description, eligibility, icon, accent, is_active, created_at, updated_at";
const NOMINATION_COLUMNS = `id, nomination_id, user_id, award_id, is_self, nominee_name, age_group, mobile, email,
  social_url, bio, guardian_name, guardian_relationship, guardian_mobile, status, admin_remarks, created_at, updated_at`;

export function mapUser(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    name: row.name,
    email: row.email,
    password: row.password_hash,
    role: row.role,
    nominatedAwardIds: row.nominated_award_ids ?? [],
    createdAt: row.created_at
  };
}

export function mapAward(row) {
  if (!row) return null;
  return { _id: row.id, id: row.id, title: row.title, slug: row.slug, description: row.description, eligibility: row.eligibility, icon: row.icon, accent: row.accent, isActive: row.is_active, createdAt: row.created_at };
}

export function mapNomination(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    nominationId: row.nomination_id,
    user: row.user_id ? { _id: row.user_id, name: row.user_name, email: row.user_email } : undefined,
    award: row.award_id ? { _id: row.award_id, title: row.award_title, icon: row.award_icon } : undefined,
    isSelf: row.is_self,
    nomineeName: row.nominee_name,
    ageGroup: row.age_group,
    mobile: row.mobile,
    email: row.email,
    socialUrl: row.social_url,
    bio: row.bio,
    guardian: { name: row.guardian_name, relationship: row.guardian_relationship, mobile: row.guardian_mobile },
    status: row.status,
    adminRemarks: row.admin_remarks,
    createdAt: row.created_at
  };
}

export async function findUserByEmail(email) {
  const rows = await query(`SELECT ${USER_COLUMNS} FROM users WHERE lower(email) = $1`, [email.toLowerCase()]);
  return mapUser(rows[0]);
}

export async function findUserById(id) {
  const rows = await query(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id]);
  return mapUser(rows[0]);
}

export async function createUser({ name, email, passwordHash, role = "user" }) {
  const rows = await query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING ${USER_COLUMNS}`,
    [name, email.toLowerCase(), passwordHash, role]
  );
  return mapUser(rows[0]);
}

export async function countUsersByRole(role) {
  const rows = await query("SELECT count(*)::int AS count FROM users WHERE role = $1", [role]);
  return rows[0].count;
}

export async function listUsers({ search = "", page = 1, limit = 10 }) {
  const params = [];
  let where = "WHERE role = 'user'";
  if (search) {
    params.push(`%${search}%`);
    where += ` AND (name ILIKE $${params.length} OR email ILIKE $${params.length})`;
  }
  const [items, totalRows] = await Promise.all([
    query(`SELECT ${USER_COLUMNS} FROM users ${where} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
    query(`SELECT count(*)::int AS count FROM users ${where}`, params)
  ]);
  const ids = items.map((item) => item.id);
  const counts = ids.length
    ? await query("SELECT user_id, count(*)::int AS count FROM nominations WHERE user_id = ANY($1::uuid[]) GROUP BY user_id", [ids])
    : [];
  const countByUser = new Map(counts.map((item) => [item.user_id, item.count]));
  return {
    items: items.map((item) => ({ ...mapUser(item), nominationCount: countByUser.get(item.id) ?? 0 })),
    total: totalRows[0].count
  };
}

export async function claimNominationSlot(userId, awardId, maxCategories) {
  const rows = await query(
    `UPDATE users SET nominated_award_ids = array_append(nominated_award_ids, $2), updated_at = now()
     WHERE id = $1 AND NOT ($2 = ANY(nominated_award_ids)) AND array_length(nominated_award_ids, 1) < $3
     RETURNING id`,
    [userId, awardId, maxCategories]
  );
  return rows.length > 0;
}

export async function releaseNominationSlot(userId, awardId) {
  await query(
    `UPDATE users SET nominated_award_ids = array_remove(nominated_award_ids, $2), updated_at = now() WHERE id = $1`,
    [userId, awardId]
  );
}

export async function listAwards({ includeInactive = false } = {}) {
  const rows = await query(
    `SELECT ${AWARD_COLUMNS} FROM awards ${includeInactive ? "" : "WHERE is_active = true"} ORDER BY created_at ASC`
  );
  return rows.map(mapAward);
}

export async function findAwardById(id, { includeInactive = false } = {}) {
  const rows = await query(
    `SELECT ${AWARD_COLUMNS} FROM awards WHERE id = $1 ${includeInactive ? "" : "AND is_active = true"}`,
    [id]
  );
  return mapAward(rows[0]);
}

export async function createAward({ title, slug, description, eligibility, icon, accent, isActive = true }) {
  const rows = await query(
    `INSERT INTO awards (title, slug, description, eligibility, icon, accent, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${AWARD_COLUMNS}`,
    [title, slug, description, eligibility, icon, accent, isActive]
  );
  return mapAward(rows[0]);
}

export async function updateAward(id, updates) {
  const keys = Object.keys(updates);
  if (!keys.length) return findAwardById(id, { includeInactive: true });
  const set = keys.map((key, index) => `${key} = $${index + 2}`).join(", ");
  const rows = await query(
    `UPDATE awards SET ${set}, updated_at = now() WHERE id = $1 RETURNING ${AWARD_COLUMNS}`,
    [id, ...keys.map((key) => updates[key])]
  );
  return mapAward(rows[0]);
}

export async function createNomination(nomination) {
  const rows = await query(
    `INSERT INTO nominations
       (nomination_id, user_id, award_id, is_self, nominee_name, age_group, mobile, email, social_url, bio,
        guardian_name, guardian_relationship, guardian_mobile)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING id`,
    [
      nomination.nominationId, nomination.userId, nomination.awardId, nomination.isSelf, nomination.nomineeName,
      nomination.ageGroup, nomination.mobile, nomination.email, nomination.socialUrl, nomination.bio,
      nomination.guardianName, nomination.guardianRelationship, nomination.guardianMobile
    ]
  );
  return rows[0].id;
}

export async function findNominationById(id) {
  const rows = await query(
    `SELECT ${NOMINATION_COLUMNS}, u.name AS user_name, u.email AS user_email, a.title AS award_title, a.icon AS award_icon
     FROM nominations n
     LEFT JOIN users u ON u.id = n.user_id
     LEFT JOIN awards a ON a.id = n.award_id
     WHERE n.id = $1`,
    [id]
  );
  return mapNomination(rows[0]);
}

export async function findNominationByUserAndAward(userId, awardId) {
  const rows = await query(
    `SELECT ${NOMINATION_COLUMNS}, u.name AS user_name, u.email AS user_email, a.title AS award_title, a.icon AS award_icon
     FROM nominations n
     LEFT JOIN users u ON u.id = n.user_id
     LEFT JOIN awards a ON a.id = n.award_id
     WHERE n.user_id = $1 AND n.award_id = $2`,
    [userId, awardId]
  );
  return mapNomination(rows[0]);
}

export async function listNominationsByUser(userId) {
  const rows = await query(
    `SELECT ${NOMINATION_COLUMNS}, u.name AS user_name, u.email AS user_email, a.title AS award_title, a.icon AS award_icon
     FROM nominations n
     LEFT JOIN users u ON u.id = n.user_id
     LEFT JOIN awards a ON a.id = n.award_id
     WHERE n.user_id = $1
     ORDER BY n.created_at DESC`,
    [userId]
  );
  return rows.map(mapNomination);
}

export async function listNominations({ status = "", awardId = "", search = "", page = 1, limit = 10 }) {
  const params = [];
  const conditions = [];
  if (status) { params.push(status); conditions.push(`n.status = $${params.length}`); }
  if (awardId) { params.push(awardId); conditions.push(`n.award_id = $${params.length}`); }
  if (search) {
    params.push(`%${search}%`);
    const index = params.length;
    conditions.push(`(n.nominee_name ILIKE $${index} OR n.nomination_id ILIKE $${index}
      OR EXISTS (SELECT 1 FROM users su WHERE su.id = n.user_id AND (su.name ILIKE $${index} OR su.email ILIKE $${index})))`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [rows, totalRows] = await Promise.all([
    query(
      `SELECT ${NOMINATION_COLUMNS}, u.name AS user_name, u.email AS user_email, a.title AS award_title, a.icon AS award_icon
       FROM nominations n
       LEFT JOIN users u ON u.id = n.user_id
       LEFT JOIN awards a ON a.id = n.award_id
       ${where}
       ORDER BY n.created_at DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params
    ),
    query(`SELECT count(*)::int AS count FROM nominations n ${where}`, params)
  ]);
  return { items: rows.map(mapNomination), total: totalRows[0].count };
}

export async function updateNominationStatus(id, { status, adminRemarks }) {
  const rows = await query(
    `UPDATE nominations SET status = $2, admin_remarks = $3, updated_at = now() WHERE id = $1 RETURNING ${NOMINATION_COLUMNS}`,
    [id, status, adminRemarks]
  );
  if (!rows[0]) return null;
  const enriched = await query(
    `SELECT ${NOMINATION_COLUMNS}, u.name AS user_name, u.email AS user_email, a.title AS award_title, a.icon AS award_icon
     FROM nominations n
     LEFT JOIN users u ON u.id = n.user_id
     LEFT JOIN awards a ON a.id = n.award_id
     WHERE n.id = $1`,
    [id]
  );
  return mapNomination(enriched[0]);
}

export async function countNominationsByStatus() {
  const rows = await query("SELECT status, count(*)::int AS count FROM nominations GROUP BY status");
  const byStatus = { Pending: 0, Accepted: 0, Rejected: 0 };
  for (const row of rows) byStatus[row.status] = row.count;
  return byStatus;
}

export async function countNominations() {
  const rows = await query("SELECT count(*)::int AS count FROM nominations");
  return rows[0].count;
}

export async function listRecentNominations(limit = 5) {
  const rows = await query(
    `SELECT ${NOMINATION_COLUMNS}, u.name AS user_name, u.email AS user_email, a.title AS award_title, a.icon AS award_icon
     FROM nominations n
     LEFT JOIN users u ON u.id = n.user_id
     LEFT JOIN awards a ON a.id = n.award_id
     ORDER BY n.created_at DESC LIMIT ${limit}`
  );
  return rows.map(mapNomination);
}

export async function nominationsPerMonth() {
  const rows = await query(
    `SELECT EXTRACT(MONTH FROM created_at)::int AS month, count(*)::int AS count
     FROM nominations
     WHERE created_at >= date_trunc('year', now())
     GROUP BY month ORDER BY month`
  );
  return rows.map((row) => ({ _id: row.month, count: row.count }));
}

export async function findUserWithNominations(id) {
  const user = await findUserById(id);
  if (!user) return null;
  const nominations = await listNominationsByUser(id);
  return { user, nominations };
}

export function slugifyTitle(title) {
  return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
