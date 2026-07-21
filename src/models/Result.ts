import mongoose, { Schema, Document, Model } from "mongoose";

export interface IResult extends Document {
  _id: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  subjectId: mongoose.Types.ObjectId;
  examName: string;
  score: number;
  grade: string;
  classId: mongoose.Types.ObjectId;
  enteredBy: mongoose.Types.ObjectId;
  enteredAt: Date;
}

const ResultSchema = new Schema<IResult>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    subjectId: {
      type: Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },
    examName: { type: String, required: true, trim: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    grade: { type: String, required: true },
    classId: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    enteredBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    enteredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

ResultSchema.index({ studentId: 1, subjectId: 1, examName: 1 });
ResultSchema.index({ classId: 1 });
ResultSchema.index({ examName: 1 });

const Result: Model<IResult> =
  mongoose.models.Result ||
  mongoose.model<IResult>("Result", ResultSchema);
export default Result;
