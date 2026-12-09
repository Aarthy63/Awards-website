import { Router } from "express";
import Award from "../models/Award.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const query = req.user?.role === "admin" ? {} : { isActive: true };
    const awards = await Award.find(query).sort({ createdAt: 1 });
    res.json({ success: true, data: awards });
  } catch (error) {
    next(error);
  }
});

router.post("/", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { title, description, eligibility, icon, accent, isActive } = req.body;
    if (!title?.trim() || !description?.trim() || !eligibility?.trim()) {
      return res.status(400).json({ success: false, message: "Title, description, and eligibility are required." });
    }
    const slug = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const award = await Award.create({ title, slug, description, eligibility, icon, accent, isActive });
    res.status(201).json({ success: true, data: award });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const updates = {};
    for (const key of ["title", "description", "eligibility", "icon", "accent", "isActive"]) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    if (updates.title) {
      updates.slug = updates.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    }
    const award = await Award.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!award) return res.status(404).json({ success: false, message: "Award not found." });
    res.json({ success: true, data: award });
  } catch (error) {
    next(error);
  }
});

export default router;
