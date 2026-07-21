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

  await User.create({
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
    { name: "5 Charity", academicYear: 2026 },
    { name: "5 Peace", academicYear: 2026 },
  ]);

  const guru1 = await User.create({
    username: "guru_charity",
    passwordHash: guruPassword,
    role: "guru_kelas",
    name: "Cikgu Aminah binti Ali",
    assignedClassId: classes[0]._id,
  });

  const guru2 = await User.create({
    username: "guru_peace",
    passwordHash: guruPassword,
    role: "guru_kelas",
    name: "Cikgu Rahman bin Hassan",
    assignedClassId: classes[1]._id,
  });

  await Class.findByIdAndUpdate(classes[0]._id, { guruKelasId: guru1._id });
  await Class.findByIdAndUpdate(classes[1]._id, { guruKelasId: guru2._id });

  const charityClass = classes[0]._id;
  const peaceClass = classes[1]._id;

  const students = [
    { name: "Adam Mikhail bin Roslan", sex: "P", classId: charityClass, mykid: "100101-01-1001" },
    { name: "Ahmad Faiz bin Abdullah", sex: "L", classId: charityClass, mykid: "100201-01-1002" },
    { name: "Aina Sofea binti Yusof", sex: "P", classId: charityClass, mykid: "100301-01-1003" },
    { name: "Balqis Humaira binti Fikri", sex: "P", classId: charityClass, mykid: "100401-01-1004" },
    { name: "Damia Qaisara binti Azman", sex: "P", classId: charityClass, mykid: "100501-01-1005" },
    { name: "Danial Haikal bin Syafiq", sex: "L", classId: charityClass, mykid: "100601-01-1006" },
    { name: "Hariz Iskandar bin Rizal", sex: "L", classId: charityClass, mykid: "100701-01-1007" },
    { name: "Haziq Mirza bin Idris", sex: "L", classId: charityClass, mykid: "100801-01-1008" },
    { name: "Irfan Hakimi bin Shahrul", sex: "P", classId: charityClass, mykid: "100901-01-1009" },
    { name: "Maisarah Husna binti Hilmi", sex: "P", classId: charityClass, mykid: "101001-01-1010" },
    { name: "Muhammad Danish bin Hafiz", sex: "P", classId: charityClass, mykid: "101101-01-1011" },
    { name: "Nurul Alya binti Zulkifli", sex: "L", classId: charityClass, mykid: "101201-01-1012" },
    { name: "Rayyan Ashraf bin Nasir", sex: "P", classId: charityClass, mykid: "101301-01-1013" },
    { name: "Siti Nurhaliza binti Ramli", sex: "L", classId: charityClass, mykid: "101401-01-1014" },
    { name: "Zara Aleesya binti Khalid", sex: "P", classId: charityClass, mykid: "101501-01-1015" },
    { name: "Amirul Asyraf bin Zainal", sex: "L", classId: peaceClass, mykid: "200101-01-2001" },
    { name: "Aqil Zhafran bin Ismail", sex: "L", classId: peaceClass, mykid: "200201-01-2002" },
    { name: "Fatin Najihah binti Azhar", sex: "L", classId: peaceClass, mykid: "200301-01-2003" },
    { name: "Hanis Syuhada binti Norazman", sex: "L", classId: peaceClass, mykid: "200401-01-2004" },
    { name: "Izzat Haziq bin Fauzi", sex: "P", classId: peaceClass, mykid: "200501-01-2005" },
    { name: "Khairul Amin bin Osman", sex: "P", classId: peaceClass, mykid: "200601-01-2006" },
    { name: "Luqman Hakim bin Ghazali", sex: "L", classId: peaceClass, mykid: "200701-01-2007" },
    { name: "Nadia Batrisyia binti Redzuan", sex: "P", classId: peaceClass, mykid: "200801-01-2008" },
    { name: "Shafiqah Amani binti Kamal", sex: "L", classId: peaceClass, mykid: "200901-01-2009" },
    { name: "Sofea Adriana binti Saiful", sex: "P", classId: peaceClass, mykid: "201001-01-2010" },
  ];

  for (const s of students) {
    await Student.create({
      name: s.name,
      mykid: s.mykid,
      sex: s.sex,
      classId: s.classId,
      subjectIds: subjectIds.slice(0, 6),
    });
  }

  console.log("Seed complete!");
  console.log("---");
  console.log("Admin:    username=admin       password=admin123");
  console.log("Guru 1:   username=guru_charity password=guru123");
  console.log("Guru 2:   username=guru_peace   password=guru123");
  console.log("---");
  console.log(`${subjects.length} subjects, ${classes.length} classes, ${students.length} students created.`);

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
