import { Router } from "express";
import { getCardStats, getDistrictStats, getWeeklyStats } from "../controllers/statsController.js";

const router = Router();

router.route('/weekly').get(getWeeklyStats);
router.route('/statCards').get(getCardStats);
router.route('/districtStats').get(getDistrictStats);

export default router;

