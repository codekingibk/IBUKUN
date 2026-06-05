import { Router, type IRouter } from "express";
import healthRouter from "./health";
import chatRouter from "./chat";
import sessionsRouter from "./sessions";
import modelsRouter from "./models";
import memoryRouter from "./memory";
import skillsRouter from "./skills";
import toolsRouter from "./tools";
import gatewayRouter from "./gateway";
import cronRouter from "./cron";
import configRouter from "./config";
import systemRouter from "./system";
import mcpRouter from "./mcp";
import pluginsRouter from "./plugins";
import subagentsRouter from "./subagents";

const router: IRouter = Router();

router.use(healthRouter);
router.use(chatRouter);
router.use(sessionsRouter);
router.use(modelsRouter);
router.use(memoryRouter);
router.use(skillsRouter);
router.use(toolsRouter);
router.use(gatewayRouter);
router.use(cronRouter);
router.use(configRouter);
router.use(systemRouter);
router.use(mcpRouter);
router.use(pluginsRouter);
router.use(subagentsRouter);

export default router;
