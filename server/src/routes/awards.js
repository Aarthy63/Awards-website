import { Router } from "express";
import { listAwards, createAward, updateAward, findAwardById, slugifyTitle } from "../repositories.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const awards = await listAwards({ includeInactive: req.user?.role === "admin" });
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
    const award = await createAward({
      title: title.trim(),
      slug: slugifyTitle(title),
      description: description.trim(),
      eligibility: eligibility.trim(),
      icon: icon || "✨",
      accent: accent || "blue",
      isActive: isActive ?? true
    });
    res.status(201).json({ success: true, data: award });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ success: false, message: "An award with that title already exists." });
    }
    next(error);
  }
});

router.patch("/:id", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const allowed = { title: "", description: "", eligibility: "", icon: "", accent: "", is_active: "" };
    const updates = {};
    const bodyKeyToColumn = { title: "title", description: "description", eligibility: "eligibility", icon: "icon", accent: "accent", isActive: "is_active" };
    for (const [bodyKey, column] of Object.entries(bodyKeyToColumn)) {
      if (req.body[bodyKey] !== undefined) updates[column] = req.body[bodyKey];
    }
    if (updates.title !== undefined) {
      if (!String(updates.title).trim()) {
        return res.status(400).json({ success: false, message: "Title cannot be empty." });
      }
      updates.slug = slugifyTitle(updates.title);
    }
    if (updates.is_active !== undefined) updates.is_active = Boolean(updates.is_active);
    if (!Object.keys(allowed).some((key) => key in updates)) {
      return res.status(400).json({ success: false, message: "No valid fields to update." });
    }
    const award = await updateAward(req.params.id, updates);
    if (!award) return res.status(404).json({ success: false, message: "Award not found." });
    res.json({ success: true, data: award });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ success: false, message: "An award with that title already exists." });
    }
    next(error);
  }
});

export default router;
