import mongoose, { Schema, Document, Model } from "mongoose";

export interface IFeedback extends Document {
  _id: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  classId: mongoose.Types.ObjectId;
  feedbackText: string;
  examName: string;
  enteredBy: mongoose.Types.ObjectId;
  enteredAt: Date;
}

const FeedbackSchema = new Schema<IFeedback>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    classId: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    feedbackText: { type: String, required: true },
    examName: { type: String, required: true, trim: true },
    enteredBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    enteredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

FeedbackSchema.index({ studentId: 1, examName: 1 });
FeedbackSchema.index({ classId: 1 });

const Feedback: Model<IFeedback> =
  mongoose.models.Feedback ||
  mongoose.model<IFeedback>("Feedback", FeedbackSchema);
export default Feedback;
