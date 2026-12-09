import mongoose from "mongoose";

const awardSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    eligibility: { type: String, required: true, trim: true, maxlength: 1000 },
    icon: { type: String, default: "✨" },
    accent: { type: String, default: "blue" },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model("Award", awardSchema);
