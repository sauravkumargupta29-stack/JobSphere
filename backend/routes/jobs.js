import { Router } from "express";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import { protect, allow } from "../middleware/auth.js";
const router = Router();
router.get("/", async (req, res) => {
  try {
    const { q = "", location = "", type = "", workplace = "" } = req.query;
    const filter = { isActive: true };
    if (q) filter.$or = ["title", "company", "skills", "description"].map(k => ({ [k]: { $regex: q, $options: "i" } }));
    if (location) filter.location = { $regex: location, $options: "i" };
    if (type) filter.type = type;
    if (workplace) filter.workplace = workplace;
    const jobs = await Job.find(filter).populate("createdBy", "name company").sort({ createdAt: -1 });
    res.json({ jobs });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.get("/saved/list", protect, async (req, res) => {
  const user = await req.user.populate("savedJobs");
  res.json({ jobs: user.savedJobs });
});
router.get("/mine/posted", protect, allow("recruiter", "admin"), async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { createdBy: req.user._id };
  const jobs = await Job.find(filter).sort({ createdAt: -1 });
  res.json({ jobs });
});
router.get("/:id", async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate("createdBy", "name company");
    if (!job || !job.isActive) return res.status(404).json({ message: "Job not found" });
    res.json({ job });
  } catch { res.status(400).json({ message: "Invalid job id" }); }
});
router.post("/", protect, allow("recruiter", "admin"), async (req, res) => {
  try {
    const { title, company, description } = req.body;
    if (!title?.trim() || !company?.trim() || !description?.trim()) return res.status(400).json({ message: "Title, company and description are required" });
    const job = await Job.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ job });
  } catch (e) { res.status(400).json({ message: e.message }); }
});
router.patch("/:id", protect, allow("recruiter", "admin"), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (req.user.role !== "admin" && !job.createdBy.equals(req.user._id)) return res.status(403).json({ message: "Not your job" });
    ["title", "company", "location", "type", "workplace", "salary", "description", "requirements", "skills", "isActive"].forEach(k => { if (req.body[k] !== undefined) job[k] = req.body[k]; });
    await job.save();
    res.json({ job });
  } catch (e) { res.status(400).json({ message: e.message }); }
});
router.delete("/:id", protect, allow("recruiter", "admin"), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (req.user.role !== "admin" && !job.createdBy.equals(req.user._id)) return res.status(403).json({ message: "Not your job" });
    await Application.deleteMany({ job: job._id });
    await job.deleteOne();
    res.json({ message: "Job deleted" });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.post("/:id/save", protect, allow("student"), async (req, res) => {
  const exists = req.user.savedJobs.some(id => id.equals(req.params.id));
  if (exists) req.user.savedJobs.pull(req.params.id); else req.user.savedJobs.addToSet(req.params.id);
  await req.user.save();
  res.json({ saved: !exists });
});
export default router;
