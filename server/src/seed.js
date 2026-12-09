import "dotenv/config";
import bcrypt from "bcryptjs";
import { closeDatabase, query } from "./config/db.js";
import { createUser, findUserByEmail } from "./repositories.js";

const awards = [
  {
    title: "Tech Innovator",
    slug: "tech-innovator",
    description: "For groundbreaking technology, ideas, and solutions.",
    eligibility: "Open to creators whose work uses technology to solve a meaningful problem.",
    icon: "⚙️",
    accent: "blue"
  },
  {
    title: "Young Achiever",
    slug: "young-achiever",
    description: "For exceptional achievements and leadership.",
    eligibility: "Open to emerging leaders who have made a positive impact in their community.",
    icon: "🚀",
    accent: "violet"
  },
  {
    title: "Social Impact",
    slug: "social-impact",
    description: "For positive social change and community service.",
    eligibility: "Open to individuals creating measurable change through service or advocacy.",
    icon: "💖",
    accent: "rose"
  },
  {
    title: "Creative Genius",
    slug: "creative-genius",
    description: "For excellence in art, design, and creative expression.",
    eligibility: "Open to artists and creators whose original work inspires others.",
    icon: "💡",
    accent: "mint"
  }
];

try {
  if (!process.env.SUPABASE_DB_URL) throw new Error("SUPABASE_DB_URL is required to reach the database.");
  for (const award of awards) {
    await query(
      `INSERT INTO awards (title, slug, description, eligibility, icon, accent)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (slug) DO NOTHING`,
      [award.title, award.slug, award.description, award.eligibility, award.icon, award.accent]
    );
  }
  const email = (process.env.ADMIN_EMAIL || "admin@ocai-awards.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";
  const existingAdmin = await findUserByEmail(email);
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(password, 12);
    await createUser({ name: process.env.ADMIN_NAME || "OCAI Administrator", email, passwordHash, role: "admin" });
  }
  console.log(`Seed complete. Admin email: ${email}`);
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
