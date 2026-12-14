import mongoose from "mongoose";
const schema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  applicant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  coverLetter: { type: String, default: "" },
  status: { type: String, enum: ["submitted", "reviewing", "shortlisted", "accepted", "rejected"], default: "submitted" }
}, { timestamps: true });
schema.index({ job: 1, applicant: 1 }, { unique: true });
export default mongoose.model("Application", schema);
