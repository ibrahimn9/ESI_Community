// Fills a development database with demo students, documents and activity.
// Usage: npm run seed   (erases users, posts and the admin document first)
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const config = require("../utils/config");
const storage = require("../utils/storage");
const Admin = require("../models/admin");
const Post = require("../models/post");
const User = require("../models/user");

const PASSWORD = "demo2023";

// A one-page PDF that shows the document title.
const pdf = (title) => {
  const text = title.replace(/[()\\]/g, "");
  const stream = `BT /F1 24 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = body.length;
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets
    .map((o) => `${String(o).padStart(10, "0")} 00000 n \n`)
    .join("");
  body += `trailer\n<< /Size ${
    objects.length + 1
  } /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return body;
};

const storeDocument = async (title) => {
  const file = path.join(
    os.tmpdir(),
    `seed-${Date.now()}-${Math.random()}.pdf`
  );
  const content = pdf(title);
  await fs.writeFile(file, content);
  const { url } = await storage.save({ path: file, originalname: "doc.pdf" });
  return { url, fileSize: Buffer.byteLength(content) };
};

const STUDENTS = [
  {
    name: "amina",
    email: "a.benali@esi-sba.dz",
    year: 2,
    bio: "2CP, I share my TD solutions",
  },
  {
    name: "yacine",
    email: "y.khelifi@esi-sba.dz",
    year: 3,
    bio: "1CS SIW, algorithms fan",
  },
  {
    name: "sarah",
    email: "s.mansouri@esi-sba.dz",
    year: 1,
    bio: "First year at ESI SBA",
  },
  { name: "karim", email: "k.boudiaf@esi-sba.dz", year: 4, bio: "2CS ISI" },
  {
    name: "lina",
    email: "l.hadj@esi-sba.dz",
    year: 2,
    bio: "Maths and physics notes",
  },
];

const POSTS = [
  {
    by: 0,
    title: "Analyse 3 TD 2 with solutions",
    year: "2CPI",
    semester: "S1",
    module: "Analyse Mathématique 3",
    folder: "TD",
    tags: ["analyse", "series", "td"],
  },
  {
    by: 0,
    title: "Algebre 1 EMD 2022",
    year: "1CPI",
    semester: "S1",
    module: "Algèbre 1",
    folder: "EMD",
    tags: ["algebre", "emd", "2022"],
  },
  {
    by: 1,
    title: "Graph theory course notes",
    year: "1CS",
    semester: "S1",
    module: "Théorie des graphes",
    folder: "Cours",
    tags: ["graphs", "cours"],
  },
  {
    by: 4,
    title: "Electronique fondamentale 2 exercises",
    year: "2CPI",
    semester: "S1",
    module: "Electronique fondamentale 2",
    folder: "EXO",
    tags: ["electronique", "exo"],
  },
  {
    by: 2,
    title: "ASD statique summary",
    year: "1CPI",
    semester: "S1",
    module: "Algorithmique et structures de données statiques",
    folder: "Cours",
    tags: ["algo", "resume"],
  },
  {
    by: 3,
    title: "Probabilites EMD 2021 corrected",
    year: "2CPI",
    semester: "S1",
    module: "Probabilité & Statistiques 1",
    folder: "EMD",
    tags: ["proba", "emd"],
  },
];

const seed = async () => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("refusing to seed a production database");
  }
  await Promise.all([
    User.deleteMany({}),
    Post.deleteMany({}),
    Admin.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const users = await User.insertMany(
    STUDENTS.map((s) => ({
      name: s.name,
      email: s.email,
      passwordHash,
      class: { class: s.year, specialty: "" },
      bio: s.bio,
    }))
  );
  await Admin.create({
    email: "admin@esi-sba.dz",
    passwordHash: await bcrypt.hash("admin2023", 10),
  });

  for (const [i, p] of POSTS.entries()) {
    const { url, fileSize } = await storeDocument(p.title);
    const voters = users.filter((_, j) => j !== p.by).slice(0, 4 - (i % 3));
    const post = await Post.create({
      title: p.title,
      description: `Shared for ${p.year} students: ${p.module}.`,
      tags: p.tags,
      user: users[p.by].id,
      url,
      fileSize,
      path: {
        year: p.year,
        speciality: "",
        semester: p.semester,
        module: p.module,
        folder: p.folder,
      },
      up: voters.map((u) => u.id),
      likes: voters.length,
      comments: voters
        .slice(0, 2)
        .map((u) => ({ user: u.id, text: "Thanks, very helpful!" })),
      createdAt: new Date(Date.now() - (POSTS.length - i) * 86400000),
    });
    const author = users[p.by];
    author.posts.push(post.id);
    author.points += 5 + voters.length * 3 + Math.min(voters.length, 2);
  }

  // amina follows yacine and lina; everyone follows amina
  const [amina, yacine, , , lina] = users;
  amina.folowing = [yacine.id, lina.id];
  yacine.folowers.push(amina.id);
  lina.folowers.push(amina.id);
  users.slice(1).forEach((u) => {
    u.folowing.push(amina.id);
    amina.folowers.push(u.id);
  });
  amina.points += 15 * amina.folowers.length;
  amina.notifications = [{ text: "yacine started following you (+15 points)" }];
  await Promise.all(users.map((u) => u.save()));
  return users.length;
};

if (require.main === module) {
  mongoose
    .connect(config.MONGODB_URI)
    .then(seed)
    .then((count) =>
      console.log(
        `seeded ${count} students (password "${PASSWORD}") and admin@esi-sba.dz (password "admin2023")`
      )
    )
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.connection.close());
}

module.exports = { seed };
