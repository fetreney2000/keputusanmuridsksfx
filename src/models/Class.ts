import mongoose, { Schema, Document, Model } from "mongoose";

export interface IClass extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  guruKelasId?: mongoose.Types.ObjectId;
  academicYear: number;
  createdAt: Date;
}

const ClassSchema = new Schema<IClass>(
  {
    name: { type: String, required: true, trim: true },
    guruKelasId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    academicYear: { type: Number, required: true },
  },
  { timestamps: true }
);

ClassSchema.index({ academicYear: 1 });
ClassSchema.index({ guruKelasId: 1 });

const Class: Model<IClass> =
  mongoose.models.Class || mongoose.model<IClass>("Class", ClassSchema);
export default Class;
