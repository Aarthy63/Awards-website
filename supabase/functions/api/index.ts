import { createClient } from "npm:@supabase/supabase-js@2";
import bcrypt from "npm:bcryptjs@2.4.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

// HMAC secret for our own session tokens; only this function verifies them.
const SECRET = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

class HttpError extends Error {
  constructor(public status: number, message: string, public errors?: unknown) {
    super(message);
  }
}

const enc = new TextEncoder();
const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function hmac(data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))));
}

async function issueToken(sub: string) {
  const head = b64url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64url(enc.encode(JSON.stringify({ sub, exp: Math.floor(Date.now() / 1000) + 7 * 86400 })));
  return `${head}.${body}.${await hmac(`${head}.${body}`)}`;
}

async function verifyToken(token: string) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  if ((await hmac(`${parts[0]}.${parts[1]}`)) !== parts[2]) return null;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.sub && payload.exp * 1000 > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const ok = (data: unknown, status = 200) => json({ success: true, data }, status);
const fail = (status: number, message: string, errors?: unknown) => json({ success: false, message, errors }, status);

const mapUser = (u: any) => u && ({ _id: u.id, id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.created_at });
const mapAward = (a: any) => a && ({ _id: a.id, id: a.id, title: a.title, slug: a.slug, description: a.description, eligibility: a.eligibility, icon: a.icon, accent: a.accent, isActive: a.is_active, createdAt: a.created_at });
const mapNomination = (n: any) => n && ({
  _id: n.id, id: n.id, nominationId: n.nomination_id,
  user: n.user ? { _id: n.user.id, name: n.user.name, email: n.user.email } : undefined,
  award: n.award ? { _id: n.award.id, title: n.award.title, icon: n.award.icon } : undefined,
  isSelf: n.is_self, nomineeName: n.nominee_name, ageGroup: n.age_group, mobile: n.mobile, email: n.email,
  socialUrl: n.social_url, bio: n.bio,
  guardian: { name: n.guardian_name, relationship: n.guardian_relationship, mobile: n.guardian_mobile },
  status: n.status, adminRemarks: n.admin_remarks, createdAt: n.created_at
});

const NOMINATION_SELECT = "*, award:award_id(id,title,icon), user:user_id(id,name,email)";

async function getAuthUser(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload) return null;
  const { data } = await supabase.from("users").select("*").eq("id", payload.sub).maybeSingle();
  return data;
}

async function requireAuth(req: Request) {
  const user = await getAuthUser(req);
  if (!user) throw new HttpError(401, "Authentication required.");
  return user;
}

async function requireAdmin(req: Request) {
  const user = await requireAuth(req);
  if (user.role !== "admin") throw new HttpError(403, "Administrator access required.");
  return user;
}

async function countRows(table: string, filters: Record<string, unknown> = {}) {
  let query = supabase.from(table).select("*", { count: "exact", head: true });
  for (const [key, value] of Object.entries(filters)) query = query.eq(key, value);
  const { count, error } = await query;
  if (error) throw new HttpError(500, error.message);
  return count ?? 0;
}

const slugify = (title: string) => title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const MINOR_AGE_GROUPS = new Set(["8-12", "13-17"]);
const AGE_GROUPS = ["8-12", "13-17", "18-25", "26-40", "41+"];

function validateNomination(input: any) {
  const errors: Record<string, string> = {};
  for (const field of ["awardId", "nomineeName", "ageGroup", "mobile", "email", "bio"]) {
    if (!String(input?.[field] ?? "").trim()) errors[field] = "This field is required.";
  }
  if (input?.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) errors.email = "Enter a valid email address.";
  if (input?.mobile && !/^[+()\d\s-]{7,20}$/.test(input.mobile)) errors.mobile = "Enter a valid mobile number.";
  if (input?.socialUrl) {
    try { const url = new URL(input.socialUrl); if (!["http:", "https:"].includes(url.protocol)) throw new Error(); }
    catch { errors.socialUrl = "Enter a valid http or https profile URL."; }
  }
  if (!AGE_GROUPS.includes(input?.ageGroup)) errors.ageGroup = "Select a valid age group.";
  if (MINOR_AGE_GROUPS.has(input?.ageGroup)) {
    for (const field of ["name", "relationship", "mobile"]) {
      if (!String(input?.guardian?.[field] ?? "").trim()) errors[`guardian.${field}`] = "Guardian information is required for nominees under 18.";
    }
  }
  if (input?.nomineeName && input.nomineeName.trim().length > 100) errors.nomineeName = "Name must be 100 characters or fewer.";
  if (input?.bio && input.bio.trim().length > 1200) errors.bio = "Biography must be 1200 characters or fewer.";
  return errors;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_NOMINATION_CATEGORIES = 2;
const randomHex = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();

async function handle(req: Request, path: string): Promise<Response> {
  const method = req.method;

  if (method === "GET" && path === "/health") return ok({ status: "ok" });

  // ---- Auth ----
  if (path === "/auth/register" && method === "POST") {
    const body = await req.json().catch(() => ({}));
    const { name, email, password } = body;
    if (!name?.trim() || !email?.trim() || !password) throw new HttpError(400, "Name, email, and password are required.");
    if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.");
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new HttpError(400, "Enter a valid email address.");
    const { data: existing } = await supabase.from("users").select("id").eq("email", normalizedEmail).maybeSingle();
    if (existing) throw new HttpError(409, "An account with that email already exists.");
    const passwordHash = await bcrypt.hash(password, 12);
    const { data: user, error } = await supabase
      .from("users").insert({ name: name.trim(), email: normalizedEmail, password_hash: passwordHash }).select("*").single();
    if (error) throw new HttpError(500, error.message);
    return ok({ token: await issueToken(user.id), user: mapUser(user) }, 201);
  }

  if (path === "/auth/login" && method === "POST") {
    const body = await req.json().catch(() => ({}));
    if (!body.email || !body.password) throw new HttpError(400, "Email and password are required.");
    const { data: user } = await supabase.from("users").select("*").eq("email", body.email.trim().toLowerCase()).maybeSingle();
    const valid = user && await bcrypt.compare(body.password, user.password_hash);
    if (!valid) throw new HttpError(401, "Email or password is incorrect.");
    return ok({ token: await issueToken(user.id), user: mapUser(user) });
  }

  if (path === "/auth/me" && method === "GET") {
    const user = await requireAuth(req);
    return ok({ id: user.id, name: user.name, email: user.email, role: user.role });
  }

  // ---- Awards ----
  if (path === "/awards" && method === "GET") {
    const user = await getAuthUser(req);
    let query = supabase.from("awards").select("*").order("created_at");
    if (user?.role !== "admin") query = query.eq("is_active", true);
    const { data, error } = await query;
    if (error) throw new HttpError(500, error.message);
    return ok(data.map(mapAward));
  }

  if (path === "/awards" && method === "POST") {
    await requireAdmin(req);
    const body = await req.json().catch(() => ({}));
    if (!body.title?.trim() || !body.description?.trim() || !body.eligibility?.trim()) {
      throw new HttpError(400, "Title, description, and eligibility are required.");
    }
    const { data: award, error } = await supabase
      .from("awards")
      .insert({
        title: body.title.trim(), slug: slugify(body.title), description: body.description.trim(),
        eligibility: body.eligibility.trim(), icon: body.icon || "✨", accent: body.accent || "blue",
        is_active: body.isActive ?? true
      })
      .select("*").single();
    if (error?.code === "23505") throw new HttpError(409, "An award with that title already exists.");
    if (error) throw new HttpError(500, error.message);
    return ok(mapAward(award), 201);
  }

  if (path.startsWith("/awards/") && method === "PATCH") {
    await requireAdmin(req);
    const id = path.slice("/awards/".length);
    if (!UUID_RE.test(id)) throw new HttpError(404, "Award not found.");
    const body = await req.json().catch(() => ({}));
    const updates: Record<string, unknown> = {};
    for (const key of ["title", "description", "eligibility", "icon", "accent"]) {
      if (body[key] !== undefined) updates[key] = body[key];
    }
    if (body.isActive !== undefined) updates.is_active = Boolean(body.isActive);
    if (updates.title) updates.slug = slugify(String(updates.title));
    const { data: award, error } = await supabase.from("awards").update(updates).eq("id", id).select("*").maybeSingle();
    if (error?.code === "23505") throw new HttpError(409, "An award with that title already exists.");
    if (error) throw new HttpError(500, error.message);
    if (!award) throw new HttpError(404, "Award not found.");
    return ok(mapAward(award));
  }

  // ---- Nominations (user) ----
  if (path === "/nominations" && method === "POST") {
    const user = await requireAuth(req);
    const body = await req.json().catch(() => ({}));
    const errors = validateNomination(body);
    if (Object.keys(errors).length) throw new HttpError(400, "Please correct the highlighted fields.", errors);
    if (!UUID_RE.test(body.awardId)) throw new HttpError(400, "Select a valid award category.");
    const { data: award } = await supabase.from("awards").select("*").eq("id", body.awardId).eq("is_active", true).maybeSingle();
    if (!award) throw new HttpError(404, "Award category is unavailable.");

    const { data: existing } = await supabase.from("nominations").select("id")
      .eq("user_id", user.id).eq("award_id", award.id).maybeSingle();
    if (existing) throw new HttpError(409, "You have already submitted a nomination in this category.");

    const { data: profile } = await supabase.from("users").select("nominated_award_ids").eq("id", user.id).single();
    const usedIds: string[] = profile?.nominated_award_ids ?? [];
    if (usedIds.includes(award.id) || usedIds.length >= MAX_NOMINATION_CATEGORIES) {
      throw new HttpError(409, `You can nominate in a maximum of ${MAX_NOMINATION_CATEGORIES} distinct categories.`);
    }

    const { data: nomination, error } = await supabase.from("nominations").insert({
      nomination_id: `OCAI-2026-${randomHex(4)}`,
      user_id: user.id, award_id: award.id, is_self: Boolean(body.isSelf),
      nominee_name: body.nomineeName.trim(), age_group: body.ageGroup, mobile: body.mobile.trim(),
      email: body.email.trim().toLowerCase(), social_url: (body.socialUrl || "").trim(), bio: body.bio.trim(),
      guardian_name: (body.guardian?.name || "").trim(),
      guardian_relationship: (body.guardian?.relationship || "").trim(),
      guardian_mobile: (body.guardian?.mobile || "").trim()
    }).select(NOMINATION_SELECT).single();
    if (error) throw new HttpError(500, error.message);

    await supabase.from("users").update({ nominated_award_ids: [...usedIds, award.id] }).eq("id", user.id);
    return ok(mapNomination(nomination), 201);
  }

  if (path === "/nominations/me" && method === "GET") {
    const user = await requireAuth(req);
    const { data, error } = await supabase.from("nominations").select(NOMINATION_SELECT)
      .eq("user_id", user.id).order("created_at", { ascending: false });
    if (error) throw new HttpError(500, error.message);
    return ok(data.map(mapNomination));
  }

  // ---- Admin ----
  if (path === "/admin/dashboard" && method === "GET") {
    await requireAdmin(req);
    const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString();
    const [users, nominations, pending, accepted, rejected, recentRes, monthlyRes] = await Promise.all([
      countRows("users", { role: "user" }),
      countRows("nominations"),
      countRows("nominations", { status: "Pending" }),
      countRows("nominations", { status: "Accepted" }),
      countRows("nominations", { status: "Rejected" }),
      supabase.from("nominations").select(NOMINATION_SELECT).order("created_at", { ascending: false }).limit(5),
      supabase.from("nominations").select("created_at").gte("created_at", yearStart)
    ]);
    const monthlyMap = new Map<number, number>();
    for (const row of monthlyRes.data ?? []) {
      const month = new Date(row.created_at).getMonth() + 1;
      monthlyMap.set(month, (monthlyMap.get(month) ?? 0) + 1);
    }
    if (recentRes.error || monthlyRes.error) throw new HttpError(500, recentRes.error?.message || monthlyRes.error?.message || "");
    return ok({
      users, nominations, pending, accepted, rejected,
      recent: (recentRes.data ?? []).map(mapNomination),
      monthly: [...monthlyMap.entries()].sort((a, b) => a[0] - b[0]).map(([month, count]) => ({ _id: month, count }))
    });
  }

  if (path === "/admin/nominations" && method === "GET") {
    await requireAdmin(req);
    const url = new URL(req.url);
    const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(url.searchParams.get("limit") || "10", 10) || 10));
    let query = supabase.from("nominations").select(NOMINATION_SELECT).order("created_at", { ascending: false });
    const status = url.searchParams.get("status") || "";
    if (["Pending", "Accepted", "Rejected"].includes(status)) query = query.eq("status", status);
    const awardId = url.searchParams.get("awardId") || "";
    if (UUID_RE.test(awardId)) query = query.eq("award_id", awardId);
    const search = (url.searchParams.get("search") || "").trim().replace(/[,()]/g, "");
    if (search) query = query.or(`nominee_name.ilike.%${search}%,nomination_id.ilike.%${search}%`);
    const { count } = await supabase.from("nominations").select("*", { count: "exact", head: true });
    const { data, error } = await query.range((page - 1) * limit, page * limit - 1);
    if (error) throw new HttpError(500, error.message);
    const total = count ?? 0;
    return ok({ items: data.map(mapNomination), page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });
  }

  if (path.startsWith("/admin/nominations/") && path.endsWith("/status") && method === "PATCH") {
    await requireAdmin(req);
    const id = path.slice("/admin/nominations/".length, -"/status".length);
    if (!UUID_RE.test(id)) throw new HttpError(404, "Nomination not found.");
    const body = await req.json().catch(() => ({}));
    if (!["Pending", "Accepted", "Rejected"].includes(body.status)) {
      throw new HttpError(400, "Status must be Pending, Accepted, or Rejected.");
    }
    const remarks = String(body.adminRemarks ?? "");
    if (remarks.length > 1000) throw new HttpError(400, "Admin remarks must be 1000 characters or fewer.");
    const { data: nomination, error } = await supabase.from("nominations")
      .update({ status: body.status, admin_remarks: remarks.trim() }).eq("id", id).select(NOMINATION_SELECT).maybeSingle();
    if (error) throw new HttpError(500, error.message);
    if (!nomination) throw new HttpError(404, "Nomination not found.");
    return ok(mapNomination(nomination));
  }

  if (path === "/admin/users" && method === "GET") {
    await requireAdmin(req);
    const url = new URL(req.url);
    const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(url.searchParams.get("limit") || "10", 10) || 10));
    const search = (url.searchParams.get("search") || "").trim().replace(/[,()]/g, "");
    let query = supabase.from("users").select("*").eq("role", "user").order("created_at", { ascending: false });
    if (search) query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
    const { count } = await supabase.from("users").select("*", { count: "exact", head: true }).eq("role", "user");
    const { data, error } = await query.range((page - 1) * limit, page * limit - 1);
    if (error) throw new HttpError(500, error.message);
    const ids = (data ?? []).map((u: any) => u.id);
    const { data: counts } = ids.length
      ? await supabase.from("nominations").select("user_id").in("user_id", ids)
      : { data: [] };
    const countByUser = new Map<string, number>();
    for (const row of counts ?? []) countByUser.set(row.user_id, (countByUser.get(row.user_id) ?? 0) + 1);
    const total = count ?? 0;
    return ok({
      items: (data ?? []).map((u: any) => ({ ...mapUser(u), nominationCount: countByUser.get(u.id) ?? 0 })),
      page, limit, total, pages: Math.max(1, Math.ceil(total / limit))
    });
  }

  if (path.startsWith("/admin/users/") && method === "GET") {
    await requireAdmin(req);
    const id = path.slice("/admin/users/".length);
    if (!UUID_RE.test(id)) throw new HttpError(400, "Invalid user ID.");
    const { data: user } = await supabase.from("users").select("*").eq("id", id).maybeSingle();
    if (!user) throw new HttpError(404, "User not found.");
    const { data: nominations, error } = await supabase.from("nominations").select(NOMINATION_SELECT)
      .eq("user_id", id).order("created_at", { ascending: false });
    if (error) throw new HttpError(500, error.message);
    return ok({
      user: { _id: user.id, name: user.name, email: user.email, createdAt: user.created_at },
      nominations: (nominations ?? []).map(mapNomination)
    });
  }

  throw new HttpError(404, `Route not found: ${method} ${path}`);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  try {
    const pathname = new URL(req.url).pathname.replace(/^\/+(api|functions\/v1\/api)\//, "/");
    return await handle(req, pathname);
  } catch (error) {
    if (error instanceof HttpError) return fail(error.status, error.message, error.errors);
    console.error(error);
    return fail(500, "An unexpected server error occurred.");
  }
});
