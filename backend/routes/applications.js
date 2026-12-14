import { Router } from "express";
import Application from "../models/Application.js";
import Job from "../models/Job.js";
import { protect, allow } from "../middleware/auth.js";
const router = Router();
router.post("/:jobId", protect, allow("student"), async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job || !job.isActive) return res.status(404).json({ message: "Job is no longer available" });
    const application = await Application.create({ job: job._id, applicant: req.user._id, coverLetter: req.body.coverLetter || "" });
    res.status(201).json({ message: "Application submitted", application });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "You have already applied for this job" });
    res.status(500).json({ message: e.message });
  }
});
router.get("/mine/list", protect, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "student") filter.applicant = req.user._id;
    else if (req.user.role === "recruiter") {
      const jobs = await Job.find({ createdBy: req.user._id }).select("_id");
      filter.job = { $in: jobs.map(j => j._id) };
    }
    const applications = await Application.find(filter).populate("job").populate("applicant", "name email headline skills resumeUrl").sort({ createdAt: -1 });
    res.json({ applications });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.patch("/:id/status", protect, allow("recruiter", "admin"), async (req, res) => {
  try {
    const app = await Application.findById(req.params.id).populate("job");
    if (!app) return res.status(404).json({ message: "Application not found" });
    if (req.user.role !== "admin" && !app.job.createdBy.equals(req.user._id)) return res.status(403).json({ message: "Not your applicant" });
    if (!["submitted", "reviewing", "shortlisted", "accepted", "rejected"].includes(req.body.status)) return res.status(400).json({ message: "Invalid status" });
    app.status = req.body.status; await app.save();
    res.json({ application: app });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
export default router;
