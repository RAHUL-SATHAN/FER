import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import patientsRouter from "./patients";
import doctorsRouter from "./doctors";
import medicationsRouter from "./medications";
import emotionsRouter from "./emotions";
import appointmentsRouter from "./appointments";
import notificationsRouter from "./notifications";
import assignDoctorRouter from "./assignDoctor";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/patients", patientsRouter);
router.use("/doctors", doctorsRouter);
router.use("/medications", medicationsRouter);
router.use("/emotions", emotionsRouter);
router.use("/appointments", appointmentsRouter);
router.use("/notifications", notificationsRouter);
router.use("/assign-doctor", assignDoctorRouter);

export default router;
