import { Router } from "express";
import crypto from "node:crypto";
import mongoose from "mongoose";
import Award from "../models/Award.js";
import Nomination from "../models/Nomination.js";
import User from "../models/User.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import { MAX_NOMINATION_CATEGORIES, validateNomination } from "../utils/businessRules.js";

const router = Router();
export const adminNominationsRouter = Router();

router.post("/", authenticate, async (req, res, next) => {
  try {
    const errors = validateNomination(req.body);
    if (Object.keys(errors).length) {
      return res.status(400).json({ success: false, message: "Please correct the highlighted fields.", errors });
    }
    if (!mongoose.isValidObjectId(req.body.awardId)) {
      return res.status(400).json({ success: false, message: "Select a valid award category." });
    }
    const award = await Award.findOne({ _id: req.body.awardId, isActive: true });
    if (!award) return res.status(404).json({ success: false, message: "Award category is unavailable." });

    const slot = await User.updateOne(
      {
        _id: req.user.id,
        nominatedAwardIds: { $ne: award._id },
        $expr: { $lt: [{ $size: { $ifNull: ["$nominatedAwardIds", []] } }, MAX_NOMINATION_CATEGORIES] }
      },
      { $addToSet: { nominatedAwardIds: award._id } }
    );
    if (!slot.matchedCount) {
      const alreadyNominated = await Nomination.exists({ user: req.user.id, award: award._id });
      return res.status(409).json({
        success: false,
        message: alreadyNominated
          ? "You have already submitted a nomination in this category."
          : `You can nominate in a maximum of ${MAX_NOMINATION_CATEGORIES} distinct categories.`
      });
    }

    try {
      const nomination = await Nomination.create({
        ...req.body,
        user: req.user.id,
        award: award._id,
        email: req.body.email.trim().toLowerCase(),
        nominationId: `OCAI-2026-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
      });
      res.status(201).json({ success: true, data: nomination });
    } catch (error) {
      const existing = await Nomination.exists({ user: req.user.id, award: award._id });
      if (!existing) await User.updateOne({ _id: req.user.id }, { $pull: { nominatedAwardIds: award._id } });
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const nominations = await Nomination.find({ user: req.user.id }).populate("award", "title icon").sort({ createdAt: -1 });
    res.json({ success: true, data: nominations });
  } catch (error) {
    next(error);
  }
});

adminNominationsRouter.get("/", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const filter = {};
    if (["Pending", "Accepted", "Rejected"].includes(req.query.status)) filter.status = req.query.status;
    if (req.query.awardId && mongoose.isValidObjectId(req.query.awardId)) filter.award = req.query.awardId;
    if (req.query.search?.trim()) {
      const search = req.query.search.trim();
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matchingUsers = await User.find({ $or: [{ name: new RegExp(escaped, "i") }, { email: new RegExp(escaped, "i") }] }).distinct("_id");
      filter.$or = [
        { nomineeName: new RegExp(escaped, "i") },
        { nominationId: new RegExp(escaped, "i") },
        { user: { $in: matchingUsers } }
      ];
    }
    const [items, total] = await Promise.all([
      Nomination.find(filter).populate("award", "title icon").populate("user", "name email").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Nomination.countDocuments(filter)
    ]);
    res.json({ success: true, data: { items, page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
});

adminNominationsRouter.patch("/:id/status", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { status, adminRemarks = "" } = req.body;
    if (!["Pending", "Accepted", "Rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "Status must be Pending, Accepted, or Rejected." });
    }
    if (adminRemarks.length > 1000) {
      return res.status(400).json({ success: false, message: "Admin remarks must be 1000 characters or fewer." });
    }
    const nomination = await Nomination.findByIdAndUpdate(
      req.params.id,
      { status, adminRemarks: adminRemarks.trim() },
      { new: true, runValidators: true }
    ).populate("award", "title").populate("user", "name email");
    if (!nomination) return res.status(404).json({ success: false, message: "Nomination not found." });
    res.json({ success: true, data: nomination });
  } catch (error) {
    next(error);
  }
});

export default router;
