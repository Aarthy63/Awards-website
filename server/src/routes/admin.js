import { Router } from "express";
import { countUsersByRole, countNominations, countNominationsByStatus, listRecentNominations, nominationsPerMonth, listUsers, findUserWithNominations } from "../repositories.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();
router.use(authenticate, requireAdmin);

router.get("/dashboard", async (req, res, next) => {
  try {
    const [users, nominations, byStatus, recent, monthly] = await Promise.all([
      countUsersByRole("user"),
      countNominations(),
      countNominationsByStatus(),
      listRecentNominations(5),
      nominationsPerMonth()
    ]);
    res.json({
      success: true,
      data: {
        users,
        nominations,
        pending: byStatus.Pending,
        accepted: byStatus.Accepted,
        rejected: byStatus.Rejected,
        recent,
        monthly
      }
    });
  } catch (error) {
    next(error);
  }
});

router.get("/users", async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const { items, total } = await listUsers({ search: req.query.search?.trim() || "", page, limit });
    res.json({ success: true, data: { items, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) {
    next(error);
  }
});

router.get("/users/:id", async (req, res, next) => {
  try {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.id || "")) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }
    const result = await findUserWithNominations(req.params.id);
    if (!result) return res.status(404).json({ success: false, message: "User not found." });
    const { user, nominations } = result;
    res.json({
      success: true,
      data: {
        user: { _id: user.id, name: user.name, email: user.email, createdAt: user.createdAt },
        nominations
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
