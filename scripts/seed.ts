import bcryptjs from "bcryptjs";
import mongoose from "mongoose";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/sksfx";

const UserSchema = new mongoose.Schema(
  {
    username: String,
    passwordHash: String,
    role: String,
    name: String,
    assignedClassId: { type: mongoose.Schema.Types.ObjectId, default: null },
  },
  { timestamps: true }
);
const ClassSchema = new mongoose.Schema(
  {
    name: String,
    guruKelasId: { type: mongoose.Schema.Types.ObjectId, default: null },
    academicYear: Number,
  },
  { timestamps: true }
);
const SubjectSchema = new mongoose.Schema(
  { name: String, code: String },
  { timestamps: true }
);
const StudentSchema = new mongoose.Schema(
  {
    name: String,
    mykid: String,
    sex: String,
    classId: mongoose.Schema.Types.ObjectId,
    subjectIds: [mongoose.Schema.Types.ObjectId],
  },
  { timestamps: true }
);

const User =
  mongoose.models.User || mongoose.model("User", UserSchema);
const Class =
  mongoose.models.Class || mongoose.model("Class", ClassSchema);
const Subject =
  mongoose.models.Subject || mongoose.model("Subject", SubjectSchema);
const Student =
  mongoose.models.Student || mongoose.model("Student", StudentSchema);

async function seed() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(MONGODB_URI);
  console.log("Connected.");

  await User.deleteMany({});
  await Class.deleteMany({});
  await Subject.deleteMany({});
  await Student.deleteMany({});

  const adminPassword = await bcryptjs.hash("admin123", 10);
  const guruPassword = await bcryptjs.hash("guru123", 10);

  const admin = await User.create({
    username: "admin",
    passwordHash: adminPassword,
    role: "admin",
    name: "Pentadbir Sistem",
  });

  const subjects = await Subject.insertMany([
    { name: "Bahasa Melayu", code: "BM" },
    { name: "Bahasa Inggeris", code: "BI" },
    { name: "Matematik", code: "MT" },
    { name: "Sains", code: "SN" },
    { name: "Sejarah", code: "SJ" },
    { name: "Pendidikan Islam", code: "PI" },
    { name: "Pendidikan Jasmani", code: "PJ" },
    { name: "Seni Visual", code: "SV" },
  ]);

  const subjectIds = subjects.map((s: { _id: mongoose.Types.ObjectId }) => s._id);

  const classes = await Class.insertMany([
    { name: "5 Bestari", academicYear: 2026 },
    { name: "5 Cerdik", academicYear: 2026 },
    { name: "5 Bijaksana", academicYear: 2026 },
  ]);

  const guru1 = await User.create({
    username: "guru_bestari",
    passwordHash: guruPassword,
    role: "guru_kelas",
    name: "Cikgu Aminah binti Ali",
    assignedClassId: classes[0]._id,
  });

  const guru2 = await User.create({
    username: "guru_cerdik",
    passwordHash: guruPassword,
    role: "guru_kelas",
    name: "Cikgu Rahman bin Hassan",
    assignedClassId: classes[1]._id,
  });

  await User.create({
    username: "guru_bijaksana",
    passwordHash: guruPassword,
    role: "guru_kelas",
    name: "Cikgu Siti Nurhaliza binti Omar",
    assignedClassId: classes[2]._id,
  });

  await Class.findByIdAndUpdate(classes[0]._id, { guruKelasId: guru1._id });
  await Class.findByIdAndUpdate(classes[1]._id, { guruKelasId: guru2._id });

  const studentNames = [
    ["Ahmad Faisal bin Ibrahim", "L"],
    ["Nur Aisyah binti Mohd", "P"],
    ["Muhammad Irfan bin Yusof", "L"],
    ["Siti Fatimah binti Ahmad", "P"],
    ["Muhammad Danish bin Ali", "L"],
    ["Nurul Huda binti Ismail", "P"],
    ["Amirul Haziq bin Razak", "L"],
    ["Puteri Balqis binti Johan", "P"],
    ["Hafiz Iqmal bin Sulaiman", "L"],
    ["Aina Maisarah binti Zulkifli", "P"],
    ["Luqman Hakim bin Othman", "L"],
    ["Wan Nur Aqilah binti Wan Omar", "P"],
    ["Syed Adam bin Syed Ibrahim", "L"],
    ["Nur Qistina binti Kamal", "P"],
    ["Izzat Danish bin Rosli", "L"],
  ];

  const maleMykids = [
    "050101-01-1234", "050215-01-2345", "050320-01-3456",
    "050410-01-4567", "050505-01-5678", "050615-01-6789",
    "050725-01-7890", "050830-01-8901", "050912-01-9012",
    "050103-01-1122", "050214-01-2233", "050325-01-3344",
    "050406-01-4455", "050517-01-5566", "050628-01-6677",
  ];

  let studentIdx = 0;
  for (const cls of classes) {
    for (let i = 0; i < 5; i++) {
      const [name, sex] = studentNames[studentIdx];
      const mykid = maleMykids[studentIdx];
      await Student.create({
        name,
        mykid,
        sex,
        classId: cls._id,
        subjectIds: subjectIds.slice(0, 6),
      });
      studentIdx++;
    }
  }

  console.log("Seed complete!");
  console.log("---");
  console.log("Admin:    username=admin   password=admin123");
  console.log("Guru 1:   username=guru_bestari  password=guru123");
  console.log("Guru 2:   username=guru_cerdik    password=guru123");
  console.log("Guru 3:   username=guru_bijaksana password=guru123");
  console.log("---");
  console.log(`${subjects.length} subjects, ${classes.length} classes, ${studentIdx} students created.`);

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
