import { Router } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Nomination from "../models/Nomination.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();
router.use(authenticate, requireAdmin);

router.get("/dashboard", async (req, res, next) => {
  try {
    const [users, nominations, pending, accepted, rejected] = await Promise.all([
      User.countDocuments({ role: "user" }),
      Nomination.countDocuments(),
      Nomination.countDocuments({ status: "Pending" }),
      Nomination.countDocuments({ status: "Accepted" }),
      Nomination.countDocuments({ status: "Rejected" })
    ]);
    const recent = await Nomination.find().populate("award", "title").populate("user", "name").sort({ createdAt: -1 }).limit(5);
    const monthly = await Nomination.aggregate([
      { $match: { createdAt: { $gte: new Date(new Date().getFullYear(), 0, 1) } } },
      { $group: { _id: { $month: "$createdAt" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    res.json({ success: true, data: { users, nominations, pending, accepted, rejected, recent, monthly } });
  } catch (error) {
    next(error);
  }
});

router.get("/users", async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const filter = { role: "user" };
    if (req.query.search?.trim()) {
      const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [{ name: new RegExp(escaped, "i") }, { email: new RegExp(escaped, "i") }];
    }
    const [items, total] = await Promise.all([
      User.find(filter).select("name email createdAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter)
    ]);
    const ids = items.map((item) => item._id);
    const counts = await Nomination.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: "$user", count: { $sum: 1 } } }]);
    const countByUser = new Map(counts.map((item) => [String(item._id), item.count]));
    res.json({
      success: true,
      data: { items: items.map((item) => ({ ...item, nominationCount: countByUser.get(String(item._id)) ?? 0 })), page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
});

router.get("/users/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid user ID." });
    const user = await User.findById(req.params.id).select("name email createdAt");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    const nominations = await Nomination.find({ user: user._id }).populate("award", "title").sort({ createdAt: -1 });
    res.json({ success: true, data: { user, nominations } });
  } catch (error) {
    next(error);
  }
});

export default router;
