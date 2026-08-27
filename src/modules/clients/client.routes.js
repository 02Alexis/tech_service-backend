import { Router } from "express";

import {
  getAll,
  getOne,
  create,
  update,
  remove,
} from "./client.controller.js";

import { authMiddleware } from "../../middlewares/auth.middleware.js";

import { roleMiddleware } from "../../middlewares/role.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", getAll);

router.get("/:id", getOne);

router.post("/", create);

router.put("/:id", update);

router.delete(
  "/:id",
  roleMiddleware("admin"),
  remove
);

export default router;