import { Router } from "express";
import crypto from "node:crypto";
import { findAwardById, createNomination, findNominationById, findNominationByUserAndAward, listNominationsByUser, listNominations, updateNominationStatus, claimNominationSlot, releaseNominationSlot } from "../repositories.js";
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
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.body.awardId || "")) {
      return res.status(400).json({ success: false, message: "Select a valid award category." });
    }
    const award = await findAwardById(req.body.awardId);
    if (!award) return res.status(404).json({ success: false, message: "Award category is unavailable." });

    const alreadyNominated = await findNominationByUserAndAward(req.user.id, award.id);
    if (alreadyNominated) {
      return res.status(409).json({ success: false, message: "You have already submitted a nomination in this category." });
    }

    const claimed = await claimNominationSlot(req.user.id, award.id, MAX_NOMINATION_CATEGORIES);
    if (!claimed) {
      return res.status(409).json({
        success: false,
        message: `You can nominate in a maximum of ${MAX_NOMINATION_CATEGORIES} distinct categories.`
      });
    }

    try {
      const id = await createNomination({
        nominationId: `OCAI-2026-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        userId: req.user.id,
        awardId: award.id,
        isSelf: Boolean(req.body.isSelf),
        nomineeName: req.body.nomineeName.trim(),
        ageGroup: req.body.ageGroup,
        mobile: req.body.mobile.trim(),
        email: req.body.email.trim().toLowerCase(),
        socialUrl: (req.body.socialUrl || "").trim(),
        bio: req.body.bio.trim(),
        guardianName: (req.body.guardian?.name || "").trim(),
        guardianRelationship: (req.body.guardian?.relationship || "").trim(),
        guardianMobile: (req.body.guardian?.mobile || "").trim()
      });
      const nomination = await findNominationById(id);
      res.status(201).json({ success: true, data: nomination });
    } catch (error) {
      await releaseNominationSlot(req.user.id, award.id);
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const nominations = await listNominationsByUser(req.user.id);
    res.json({ success: true, data: nominations });
  } catch (error) {
    next(error);
  }
});

adminNominationsRouter.get("/", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const status = ["Pending", "Accepted", "Rejected"].includes(req.query.status) ? req.query.status : "";
    const awardId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.query.awardId || "") ? req.query.awardId : "";
    const { items, total } = await listNominations({ status, awardId, search: req.query.search?.trim() || "", page, limit });
    res.json({ success: true, data: { items, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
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
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.id || "")) {
      return res.status(400).json({ success: false, message: "Nomination not found." });
    }
    const nomination = await updateNominationStatus(req.params.id, { status, adminRemarks: adminRemarks.trim() });
    if (!nomination) return res.status(404).json({ success: false, message: "Nomination not found." });
    res.json({ success: true, data: nomination });
  } catch (error) {
    next(error);
  }
});

export default router;
