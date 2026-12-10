 import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema({

  name: {
    type: String,
    required: true,
    trim: true,
  },

  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },

  phone: {
    type: String,
    required: true,
    trim: true,
  },

  service: {
    type: String,
    trim: true,
  },

  date: {
    type: String,
  },

  message: {
    type: String,
    trim: true,
  },

  /* Follow-up status, managed in the Super Admin dashboard (Appointment Enquiries).
     A booking request is only an enquiry: "new" until staff act on it. Records saved
     before this field existed have no status and are treated as "new". */
  status: {
    type: String,
    enum: ["new", "contacted", "scheduled", "completed", "cancelled"],
    default: "new",
  },

  statusUpdatedAt: {
    type: Date,
    default: null,
  },

  statusUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },

},
{
  timestamps: true,
});

appointmentSchema.index({ createdAt: -1 });
appointmentSchema.index({ status: 1, createdAt: -1 });

export const APPOINTMENT_STATUSES = ["new", "contacted", "scheduled", "completed", "cancelled"];

export default mongoose.models.Appointment || mongoose.model(
  "Appointment",
  appointmentSchema
);
