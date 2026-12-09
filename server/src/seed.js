import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDatabase } from "./config/db.js";
import User from "./models/User.js";
import Award from "./models/Award.js";
import mongoose from "mongoose";

if (!process.env.NODE_ENV) process.env.NODE_ENV = "development";
if (!process.env.MONGODB_URI && process.env.NODE_ENV === "development") {
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/ocai_awards";
  console.info("MONGODB_URI not set; seeding the local development database.");
}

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
  await connectDatabase();
  await Promise.all(awards.map(({ slug, ...award }) => Award.updateOne({ slug }, { $setOnInsert: { slug, ...award } }, { upsert: true })));
  const email = (process.env.ADMIN_EMAIL || "admin@ocai-awards.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";
  const passwordHash = await bcrypt.hash(password, 12);
  await User.updateOne(
    { email },
    { $setOnInsert: { name: process.env.ADMIN_NAME || "OCAI Administrator", email, password: passwordHash, role: "admin" } },
    { upsert: true }
  );
  console.log(`Seed complete. Admin email: ${email}`);
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
