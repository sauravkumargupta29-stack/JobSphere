import { Router } from "express";
import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import { protect, allow } from "../middleware/auth.js";
const router = Router();
router.use(protect, allow("admin"));
router.get("/stats", async (_, res) => {
  const [users, students, recruiters, jobs, applications] = await Promise.all([
    User.countDocuments(), User.countDocuments({ role: "student" }), User.countDocuments({ role: "recruiter" }),
    Job.countDocuments(), Application.countDocuments()
  ]);
  res.json({ users, students, recruiters, jobs, applications });
});
router.get("/users", async (_, res) => {
  const users = await User.find().select("-password").sort({ createdAt: -1 });
  res.json({ users });
});
router.patch("/users/:id/role", async (req, res) => {
  if (!["student", "recruiter", "admin"].includes(req.body.role)) return res.status(400).json({ message: "Invalid role" });
  const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json({ user });
});
router.delete("/users/:id", async (req, res) => {
  if (req.params.id === String(req.user._id)) return res.status(400).json({ message: "You cannot delete your own admin account" });
  await User.findByIdAndDelete(req.params.id);
  res.json({ message: "User deleted" });
});
router.get("/jobs", async (_, res) => res.json({ jobs: await Job.find().populate("createdBy", "name email").sort({ createdAt: -1 }) }));
router.delete("/jobs/:id", async (req, res) => {
  await Application.deleteMany({ job: req.params.id });
  await Job.findByIdAndDelete(req.params.id);
  res.json({ message: "Job and related applications deleted" });
});
export default router;
