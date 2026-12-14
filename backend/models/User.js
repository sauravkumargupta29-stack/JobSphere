import mongoose from "mongoose";
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ["student", "recruiter", "admin"], default: "student" },
  headline: { type: String, default: "" },
  phone: { type: String, default: "" },
  location: { type: String, default: "" },
  about: { type: String, default: "" },
  skills: [{ type: String }],
  resumeUrl: { type: String, default: "" },
  company: { type: String, default: "" },
  savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }]
}, { timestamps: true });
export default mongoose.model("User", userSchema);
