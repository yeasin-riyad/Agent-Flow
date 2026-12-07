
import express from "express";
import { login, logout,demoLogin } from "../controllers/auth.controller.js";
import { isAuthenticated, me } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/login", login);
router.post("/demo-login", demoLogin);

router.post("/logout",isAuthenticated, logout);
router.post("/me",isAuthenticated,me);


export default router;
