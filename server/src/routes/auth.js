import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { findUserByEmail, createUser } from "../repositories.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

function issueToken(user) {
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ success: false, message: "Name, email, and password are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: "Enter a valid email address." });
    }
    const existing = await findUserByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ success: false, message: "An account with that email already exists." });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await createUser({ name: name.trim(), email: normalizedEmail, passwordHash });
    res.status(201).json({ success: true, data: { token: issueToken(user), user: publicUser(user) } });
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }
    const user = await findUserByEmail(email.trim().toLowerCase());
    const valid = user && await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ success: false, message: "Email or password is incorrect." });
    res.json({ success: true, data: { token: issueToken(user), user: publicUser(user) } });
  } catch (error) {
    next(error);
  }
});

router.get("/me", authenticate, (req, res) => {
  res.json({ success: true, data: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } });
});

export default router;
