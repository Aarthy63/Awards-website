import mongoose from "mongoose";

const nominationSchema = new mongoose.Schema(
  {
    nominationId: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    award: { type: mongoose.Schema.Types.ObjectId, ref: "Award", required: true },
    isSelf: { type: Boolean, required: true },
    nomineeName: { type: String, required: true, trim: true, maxlength: 100 },
    ageGroup: {
      type: String,
      required: true,
      enum: ["8-12", "13-17", "18-25", "26-40", "41+"]
    },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    socialUrl: { type: String, trim: true, default: "" },
    bio: { type: String, required: true, trim: true, maxlength: 1200 },
    guardian: {
      name: { type: String, trim: true, default: "" },
      relationship: { type: String, trim: true, default: "" },
      mobile: { type: String, trim: true, default: "" }
    },
    status: { type: String, enum: ["Pending", "Accepted", "Rejected"], default: "Pending" },
    adminRemarks: { type: String, trim: true, default: "", maxlength: 1000 }
  },
  { timestamps: true }
);

nominationSchema.index({ user: 1, award: 1 }, { unique: true });

export default mongoose.model("Nomination", nominationSchema);
