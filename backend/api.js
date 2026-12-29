import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import {
  randomUUID,
  randomBytes,
  createHash,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import sharp from "sharp";
import { seed } from "./seed.js";
const derive = promisify(scrypt);
const token = () => randomBytes(32).toString("hex");
const digest = (value) => createHash("sha256").update(value).digest("hex");
const ttl = 7 * 24 * 3600000;
function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status, public: true });
}
function str(value, max = 80, required = true) {
  check(
    typeof value === "string" &&
      value.trim().length <= max &&
      (!required || value.trim()),
    "Check all required fields and lengths.",
  );
  return value.trim();
}
function emailOf(body) {
  const email = str(body.email, 254).toLowerCase();
  check(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !email.endsWith(".invalid"),
    "Enter a valid email.",
  );
  return email;
}
async function passwordData(password) {
  check(
    typeof password === "string" &&
      password.length >= 8 &&
      password.length <= 128,
    "Use 8 to 128 characters for the password.",
  );
  const salt = token();
  return {
    salt,
    hash: (await derive(password, salt, 64)).toString("hex"),
    version: randomUUID(),
  };
}
const personalKeys = ["alcohol", "smoking", "healthIssues"];
function member({
  _id,
  name,
  bio,
  city,
  work,
  interests,
  schedule,
  demo,
  nativePlace,
  languages,
  food,
  cleanliness,
  guests,
  noise,
  instagram,
  gender,
  habits,
  avatar,
  age,
  profilePhotos,
  sharePersonal = [],
  alcohol,
  smoking,
  healthIssues,
}) {
  return {
    _id,
    name,
    bio,
    city,
    work,
    interests,
    schedule,
    demo,
    nativePlace,
    languages,
    food,
    cleanliness,
    guests,
    noise,
    instagram,
    gender,
    habits,
    avatar,
    age,
    profilePhotos,
    sharePersonal,
    alcohol: sharePersonal.includes("alcohol") ? alcohol : undefined,
    smoking: sharePersonal.includes("smoking") ? smoking : undefined,
    healthIssues: sharePersonal.includes("healthIssues") ? healthIssues : undefined,
  };
}
const self = (u) => ({
  ...member(u),
  alcohol: u.alcohol,
  smoking: u.smoking,
  healthIssues: u.healthIssues,
  phone: u.phone,
  email: u.email,
  saved: u.saved,
});
const recovery = () => randomBytes(16).toString("hex");
export async function createApi(db, demo = false) {
  const api = express.Router();
  const [users, ads, sessions, images, messages] = [
    "users",
    "ads",
    "sessions",
    "images",
    "messages",
  ].map((n) => db.collection(n));
  await users.createIndex({ email: 1 }, { unique: true });
  await sessions.createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  await sessions.createIndex({ user: 1 });
  await messages.createIndex({ from: 1, created: 1 });
  await messages.createIndex({ to: 1, created: 1 });
  await users.createIndex({ profilePhotos: 1 }, { sparse: true });
  await users.createIndex({ avatar: 1 }, { sparse: true });
  await ads.createIndex({ photos: 1, active: 1 });
  await messages.createIndex({ to: 1, from: 1, created: -1 });
  await ads.createIndex({ owner: 1, created: -1 });
  if (demo) await seed(db);
  api.use(helmet({ strictTransportSecurity: false }));
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      req.method !== "GET" &&
      (req.get("x-matematch") !== "1" ||
        (req.get("origin") &&
          req.get("origin") !== req.protocol + "://" + req.get("host")))
    )
      return res.sendStatus(403);
    next();
  });
  api.use(express.json({ limit: "64kb" }));
  api.use((req, res, next) => {
    if (req.body === undefined) req.body = {};
    if (Array.isArray(req.body))
      return res.status(400).json({ error: "Expected a JSON object." });
    next();
  });
  api.use(
    ["/login", "/register", "/reset", "/demo"],
    rateLimit({
      limit: 25,
      windowMs: 60000,
      message: { error: "Please wait a minute before trying again." },
    }),
  );
  function sid(req) {
    return digest(
      req.headers.cookie?.match(/(?:^|;\s*)mm=([a-f0-9]{64})/)?.[1] || "",
    );
  }
  async function start(req, res, user) {
    const key = token();
    await sessions.deleteOne({ _id: sid(req) });
    await sessions.insertOne({
      _id: digest(key),
      user: user._id,
      version: user.version || null,
      expires: new Date(Date.now() + ttl),
    });
    res.cookie("mm", key, {
      maxAge: ttl,
      httpOnly: true,
      sameSite: "lax",
      secure: req.secure,
      path: "/",
    });
    res.json(self(user));
  }
  api.post("/register", async (req, res) => {
    const b = req.body,
      code = recovery();
    const phone = str(b.phone, 10);
    check(/^\d{10}$/.test(phone), "Enter a 10-digit number.");
    const user = {
      _id: randomUUID(),
      name: str(b.name, 60),
      email: emailOf(b),
      phone,
      interests: [],
      saved: [],
      recovery: digest(code),
      ...(await passwordData(b.password)),
    };
    await users.insertOne(user);
    res.status(201).json({ code });
  });
  api.post("/reset", async (req, res) => {
    const code = recovery();
    const user = await users.findOneAndUpdate(
      {
        email: emailOf(req.body),
        recovery: digest(str(req.body.code, 64)),
        demo: { $ne: true },
      },
      {
        $set: {
          ...(await passwordData(req.body.password)),
          recovery: digest(code),
        },
      },
    );
    check(user, "Incorrect email or recovery code.", 400);
    await sessions.deleteMany({ user: user._id });
    res.json({ code });
  });
  api.post("/login", async (req, res) => {
    const user = await users.findOne({
      email: emailOf(req.body),
      demo: { $ne: true },
    });
    check(
      typeof req.body.password === "string" && req.body.password.length <= 128,
      "Enter a password.",
    );
    const hash = await derive(req.body.password, user?.salt || token(), 64);
    check(
      user && timingSafeEqual(hash, Buffer.from(user.hash, "hex")),
      "Incorrect email or password.",
      401,
    );
    await start(req, res, user);
  });
  api.post("/demo", async (req, res) => {
    check(demo, "Sample accounts are disabled.", 403);
    await start(req, res, await users.findOne({ _id: "sample0" }));
  });
  api.post("/logout", async (req, res) => {
    await sessions.deleteOne({ _id: sid(req) });
    res.clearCookie("mm", { path: "/" }).json({});
  });
  api.use(async (req, res, next) => {
    const session = await sessions.findOne({
      _id: sid(req),
      expires: { $gt: new Date() },
    });
    const u =
      session &&
      (await users.findOne({ _id: session.user, version: session.version }));
    req.user = u && (!u.demo || demo) ? u : null;
    if (req.path === "/session" && req.method === "GET")
      return res.json({ user: req.user && self(req.user), demo });
    check(req.user, "Sign in to continue.", 401);
    // Scope every member lookup to the current account, even when demo login is enabled.
    req.scope = req.user.demo ? { demo: true } : { demo: { $ne: true } };
    next();
  });
  async function ownedImage(url, user) {
    check(
      typeof url === "string" &&
        url.startsWith("/api/photos/") &&
        (await images.findOne(
          { _id: url.slice(12), user },
          { projection: { _id: 1 } },
        )),
      "Choose a photo you uploaded.",
    );
  }
  api.post(
    "/photos",
    rateLimit({ limit: 30, windowMs: 60000 }),
    express.raw({
      type: ["image/png", "image/jpeg", "image/webp"],
      limit: "5mb",
    }),
    async (req, res) => {
      check(Buffer.isBuffer(req.body), "Select a JPG, PNG or WebP photo.");
      let bytes;
      try {
        const photo = sharp(req.body, { limitInputPixels: 30000000 });
        check(
          ["png", "jpeg", "webp"].includes((await photo.metadata()).format),
          "Unsupported image.",
        );
        bytes = await photo
          .rotate()
          .resize({
            width: 1400,
            height: 1400,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 82 })
          .toBuffer();
      } catch {
        check(false, "Choose a valid JPG, PNG or WebP up to 30 megapixels.");
      }
      const _id = randomUUID();
      await images.insertOne({ _id, user: req.user._id, bytes });
      res.json({ url: "/api/photos/" + _id });
    },
  );
  api.get("/photos/:id", async (req, res) => {
    const photo = await images.findOne({ _id: req.params.id });
    check(photo, "Image unavailable.", 404);
    const url = "/api/photos/" + photo._id;
    check(
      req.user._id === photo.user ||
        (await users.findOne({ ...req.scope, $or: [{ avatar: url }, { profilePhotos: url }] })) ||
        (await ads.findOne({ active: true, photos: url, ...req.scope })),
      "Image unavailable.",
      404,
    );
    res.type("image/webp").send(Buffer.from(photo.bytes.buffer));
  });
  api.put("/profile", async (req, res) => {
    const b = req.body,
      changes = {};
    for (const k of [
      "name",
      "bio",
      "city",
      "work",
      "nativePlace",
      "languages",
      "food",
      "cleanliness",
      "guests",
      "noise",
      "gender",
      "habits",
      "schedule",
    ]) {
      if (k in b)
        changes[k] = str(
          b[k],
          k === "bio" ? 500 : k === "name" ? 60 : 80,
          k === "name",
        );
    }
    if ("age" in b) {
      check(b.age === "" || (Number.isInteger(b.age) && b.age > 0 && b.age <= 120),
        "Enter an age from 1 to 120.");
      changes.age = b.age;
    }
    if ("profilePhotos" in b) {
      check(Array.isArray(b.profilePhotos) && b.profilePhotos.length <= 4,
        "Choose up to four profile photos.");
      for (const url of b.profilePhotos) await ownedImage(url, req.user._id);
      changes.profilePhotos = [...new Set(b.profilePhotos)];
    }
    if ("sharePersonal" in b) {
      check(!req.user.demo && Array.isArray(b.sharePersonal) &&
        b.sharePersonal.every(key => personalKeys.includes(key)),
        "Invalid personal sharing settings.");
      changes.sharePersonal = [...new Set(b.sharePersonal)];
    }
    for (const key of personalKeys) {
      if (!(key in b)) continue;
      check(!req.user.demo, "Personal details are disabled for demo accounts.", 403);
      if (key === "healthIssues") {
        changes[key] = str(b[key], 500, false);
      } else {
        check(
          ["", "Never", "Occasionally", "Regularly", "Formerly"].includes(b[key]),
          "Choose a valid personal preference.",
        );
        changes[key] = b[key];
      }
    }
    if ("instagram" in b) {
      const handle = str(b.instagram, 31, false).replace(/^@/, "");
      check(
        !b.instagram.trim() || /^[a-zA-Z0-9._]{1,30}$/.test(handle),
        "Enter an Instagram username without the URL.",
      );
      changes.instagram = handle;
    }
    if ("interests" in b) {
      check(
        Array.isArray(b.interests) && b.interests.length <= 30,
        "Choose up to 30 interests.",
      );
      changes.interests = [...new Set(b.interests.map((i) => str(i, 32)))];
    }
    if (b.avatar === "") changes.avatar = "";
    else if (b.avatar && b.avatar !== req.user.avatar) {
      await ownedImage(b.avatar, req.user._id);
      changes.avatar = b.avatar;
    }
    res.json(
      self(
        await users.findOneAndUpdate(
          { _id: req.user._id },
          { $set: changes },
          { returnDocument: "after" },
        ),
      ),
    );
  });
  api.get("/feed", async (req, res) => {
    const listings = await ads
      .find({ ...req.scope, $or: [{ owner: req.user._id }, { active: true }] })
      .sort({ created: -1 })
      .toArray();
    const members = await users
      .find(req.scope, {
        projection: { hash: 0, salt: 0, phone: 0, email: 0, recovery: 0 },
      })
      .toArray();
    res.json({ listings, members: members.map(member) });
  });
  api.put("/saved/:id", async (req, res) => {
    check(typeof req.body.saved === "boolean", "Choose whether to save this listing.");
    const op = req.body.saved ? "$addToSet" : "$pull";
    if (req.body.saved)
      check(
        await ads.findOne({ _id: req.params.id, active: true, ...req.scope }),
        "Ad unavailable.",
        404,
      );
    res.json(
      self(
        await users.findOneAndUpdate(
          { _id: req.user._id },
          { [op]: { saved: req.params.id } },
          { returnDocument: "after" },
        ),
      ),
    );
  });
  async function adFields(b, user, old) {
    const residents = b.type === "Room available"
      ? ("residents" in b ? b.residents : old?.residents ?? null)
      : null;
    check(residents === null || (Array.isArray(residents) && residents.length <= 30),
      "Enter up to 30 current residents.");
    const fields = {
      residents: residents?.map(person => {
        check(person && typeof person === "object" && !Array.isArray(person),
          "Check resident details.");
        return {
          nickname: str(person.nickname ?? "", 30, false),
          work: str(person.work ?? "", 60, false),
          routine: str(person.routine ?? "", 160, false),
        };
      }) ?? null,
      type: str(b.type, 32),
      title: str(b.title, 100),
      city: str(b.city),
      area: str(b.area),
      room: str(b.room),
      details: str(b.details, 800),
      rent: b.rent,
      photos: b.photos,
      available: str(b.available || "", 16, false),
      preference: str(b.preference || "", 80, false),
      genderPreference: b.genderPreference ?? old?.genderPreference ?? "No preference",
    };
    check(
      ["No preference", "Male", "Female", "Non-binary"].includes(fields.genderPreference),
      "Choose a valid roommate gender preference.",
    );
    check(
      ["Room available", "Roommate wanted"].includes(b.type) &&
        ["Private", "Shared", "Either"].includes(b.room),
      "Choose the listing and room type.",
    );
    check(
      Number.isInteger(b.rent) && b.rent > 0 && b.rent <= 1000000,
      "Enter a valid monthly amount.",
    );
    check(
      Array.isArray(b.photos) && b.photos.length <= 4,
      "Select up to four photos.",
    );
    for (const url of b.photos)
      if (!old?.photos.includes(url)) await ownedImage(url, user);
    return fields;
  }
  api.post("/ads", async (req, res) => {
    const ad = {
      _id: randomUUID(),
      owner: req.user._id,
      demo: !!req.user.demo,
      active: true,
      created: Date.now(),
      ...(await adFields(req.body, req.user._id)),
    };
    await ads.insertOne(ad);
    res.status(201).json(ad);
  });
  api
    .route("/ads/:id")
    .all(async (req, res, next) => {
      req.ad = await ads.findOne({ _id: req.params.id, owner: req.user._id });
      check(req.ad, "Your listing could not be found.", 404);
      next();
    })
    .put(async (req, res) => {
      const fields =
        typeof req.body.active === "boolean"
          ? { active: req.body.active }
          : await adFields(req.body, req.user._id, req.ad);
      await ads.updateOne({ _id: req.ad._id }, { $set: fields });
      res.json({ ...req.ad, ...fields });
    })
    .delete(async (req, res) => {
      await ads.deleteOne({ _id: req.ad._id });
      await users.updateMany(
        { saved: req.ad._id },
        { $pull: { saved: req.ad._id } },
      );
      res.json({});
    });
  api.get("/messages", async (req, res) => {
    const id = req.user._id;
    const list = await messages
      .find({ ...req.scope, $or: [{ to: id }, { from: id }] })
      .sort({ created: 1 })
      .toArray();
    res.json(list);
  });
  api.post(
    "/messages/:id",
    rateLimit({ limit: 90, windowMs: 60000 }),
    async (req, res) => {
      const to = req.params.id;
      check(
        to !== req.user._id && (await users.findOne({ _id: to, ...req.scope })),
        "Select another member.",
        404,
      );
      const message = {
        _id: randomUUID(),
        to,
        from: req.user._id,
        text: str(req.body.text, 1200),
        created: Date.now(),
        demo: !!req.user.demo,
        delivered: false,
        read: false,
      };
      await messages.insertOne(message);
      res.status(201).json(message);
    },
  );
  api.put("/receipts", async (req, res) => {
    const { ids, status } = req.body || {};
    check(
      ["delivered", "read"].includes(status) && Array.isArray(ids) &&
      ids.length > 0 && ids.length <= 500 && ids.every(id => typeof id === "string"),
      "Invalid message receipt.",
    );
    await messages.updateMany(
      { _id: { $in: ids }, to: req.user._id, ...req.scope },
      { $set: status === "read" ? { delivered: true, read: true } : { delivered: true } },
    );
    res.json({});
  });
  api.use((req, res) => res.status(404).json({ error: "Unknown API path." }));
  api.use((err, req, res, next) => {
    if (err.code === 11000)
      return res
        .status(409)
        .json({ error: "This email is already registered." });
    const status = err.status || 500;
    if (status >= 500) console.error("API error", req.method, err.name, err.code || "");
    res
      .status(status)
      .json({
        error: err.public
          ? err.message
          : status === 413
            ? req.path === "/photos" ? "File too large. Maximum 5 MB." : "Request too large."
            : status === 400
              ? "Invalid request."
              : "Unable to complete this action.",
      });
  });
  return api;
}
