import mongoose, { Schema, Document, Model } from "mongoose";

export interface IStudent extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  mykid: string;
  sex: "L" | "P";
  classId: mongoose.Types.ObjectId;
  subjectIds: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const StudentSchema = new Schema<IStudent>(
  {
    name: { type: String, required: true, trim: true },
    mykid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      validate: {
        validator: function (v: string) {
          return /^\d{6}-\d{2}-\d{4}$/.test(v);
        },
        message: "Format MyKid tidak sah. Contoh: 050101-01-1234",
      },
    },
    sex: { type: String, required: true, enum: ["L", "P"] },
    classId: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    subjectIds: [{ type: Schema.Types.ObjectId, ref: "Subject" }],
  },
  { timestamps: true }
);

StudentSchema.index({ classId: 1 });
StudentSchema.index({ name: 1 });

const Student: Model<IStudent> =
  mongoose.models.Student ||
  mongoose.model<IStudent>("Student", StudentSchema);
export default Student;
