import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAttendance extends Document {
  _id: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  date: string;
  status: "hadir" | "tidak_hadir" | "lewat" | "dikecualikan";
  externalId?: string;
  method?: string;
  fetchedAt: Date;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    date: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ["hadir", "tidak_hadir", "lewat", "dikecualikan"],
    },
    externalId: { type: String, default: null },
    method: { type: String, default: null },
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

AttendanceSchema.index({ studentId: 1, date: 1 }, { unique: true });
AttendanceSchema.index({ date: 1 });
AttendanceSchema.index({ fetchedAt: 1 });
AttendanceSchema.index({ externalId: 1 });

const Attendance: Model<IAttendance> =
  mongoose.models.Attendance ||
  mongoose.model<IAttendance>("Attendance", AttendanceSchema);
export default Attendance;
