import { Router } from "express";
import { authenticate } from "../authorization/authorization.js";

const router = Router();

// Feature 1: authenticated stub so session tests have a protected resource.
// Feature 2 replaces this with user-scoped list CRUD.
router.get("/", [authenticate], (_req, res) => {
  res.send([]);
});

export default router;
