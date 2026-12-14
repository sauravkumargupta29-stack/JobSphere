import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";
const router = Router();
const safe = u => ({
  _id: u._id, name: u.name, email: u.email, role: u.role, headline: u.headline,
  phone: u.phone, location: u.location, about: u.about, skills: u.skills,
  resumeUrl: u.resumeUrl, company: u.company, savedJobs: u.savedJobs
});
const tokenFor = user => jwt.sign({ id: user._id }, process.env.JWT_SECRET || "dev_secret_change_me", { expiresIn: "7d" });
const isProduction = process.env.NODE_ENV === "production";
const cookieOptions = { httpOnly: true, sameSite: isProduction ? "none" : "lax", secure: isProduction, maxAge: 7 * 86400000 };
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role = "student" } = req.body;
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: "Name, email and password are required" });
    if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
    if (!["student", "recruiter"].includes(role)) return res.status(400).json({ message: "Invalid account role" });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: "Email already registered" });
    const user = await User.create({ name: name.trim(), email: email.toLowerCase().trim(), password: await bcrypt.hash(password, 12), role });
    res.status(201).json({ message: "Account created. You can now log in.", user: safe(user) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;
    const user = await User.findOne({ email: (email || "").toLowerCase().trim() }).select("+password");
    if (!user || !(await bcrypt.compare(password || "", user.password))) return res.status(401).json({ message: "Incorrect email or password" });
    if (role && user.role !== role) return res.status(403).json({ message: "Choose the correct account type" });
    res.cookie("token", tokenFor(user), cookieOptions);
    res.json({ message: "Welcome back!", user: safe(user) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.get("/me", protect, (req, res) => res.json({ user: safe(req.user) }));
router.patch("/profile", protect, async (req, res) => {
  try {
    const allowed = ["name", "headline", "phone", "location", "about", "skills", "resumeUrl", "company"];
    for (const key of allowed) if (req.body[key] !== undefined) req.user[key] = req.body[key];
    await req.user.save();
    res.json({ message: "Profile updated", user: safe(req.user) });
  } catch (e) { res.status(400).json({ message: e.message }); }
});
router.post("/logout", (_, res) => res.clearCookie("token").json({ message: "Logged out" }));
export default router;

