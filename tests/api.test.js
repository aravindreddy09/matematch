import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import express from "express";
import { MongoClient } from "mongodb";
import { readFile } from "node:fs/promises";
import { createApi } from "../backend/api.js";

test("MateMatch local API", async (t) => {
  const client = await new MongoClient("mongodb://127.0.0.1:27017", {
    serverSelectionTimeoutMS: 5000,
  }).connect();
  const db = client.db("matematch_test_" + randomUUID());
  const app = express();
  app.use("/private", await createApi(db, false));
  app.use("/api", await createApi(db, true));
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await db.dropDatabase();
    await client.close();
  });
  await new Promise((resolve) => server.once("listening", resolve));
  const base = "http://127.0.0.1:" + server.address().port + "/api";
  function browser(root = base) {
    let cookie = "";
    return async (path, method = "GET", data, status = 200) => {
      const binary = Buffer.isBuffer(data);
      const r = await fetch(root + path, {
        method,
        headers: {
          cookie,
          "X-MateMatch": "1",
          "Content-Type": binary ? "image/jpeg" : "application/json",
        },
        body: binary ? data : JSON.stringify(data),
      });
      if (r.headers.has("set-cookie"))
        cookie = r.headers.get("set-cookie").split(";")[0];
      assert.equal(
        r.status,
        status,
        method + " " + path + " returned " + r.status,
      );
      if (r.headers.get("content-type")?.startsWith("image/"))
        return r.arrayBuffer();
      return r.json();
    };
  }
  const a = browser(),
    b = browser(),
    guest = browser();
  const account = {
    name: "Dev",
    email: "dev@example.com",
    phone: "9988776655",
    password: "Test-pass-22",
  };
  const other = { ...account, name: "Ram", email: "ram@example.com" };
  await guest("/feed", "GET", undefined, 401);
  await browser(base.replace("/api", "/private"))("/demo", "POST", {}, 403);
  await t.test("missing and malformed registration data", async () => {
    await guest("/register", "POST", undefined, 400);
    await guest("/register", "POST", [], 400);
  });
  await t.test("cross-origin and missing application headers are refused", async () => {
    for (const headers of [{}, { "X-MateMatch": "1", Origin: "https://example.invalid" }]) {
      const response = await fetch(base + "/logout", { method: "POST", headers });
      assert.equal(response.status, 403);
    }
  });
  const { code } = await a("/register", "POST", account, 201);
  await b("/register", "POST", other, 201);
  await a("/register", "POST", account, 409);
  await guest("/login", "POST", { ...account, password: "wrong" }, 401);
  const alice = await a("/login", "POST", account),
    bob = await b("/login", "POST", other);
  await t.test("private profile fields and password storage", async () => {
    assert.equal((await a("/session")).user._id, alice._id);
    assert.ok(!alice.hash);
    const record = await db.collection("users").findOne({ _id: alice._id });
    assert.ok(
      record.hash && !record.password && record.hash !== account.password,
    );
    await a("/profile", "PUT", {
      city: "Kurnool",
      interests: ["Cricket", "Music", "Music"],
    });
    const profile = (await b("/feed")).members.find((x) => x._id === alice._id);
    assert.deepEqual(profile.interests, ["Cricket", "Music"]);
    assert.ok(
      !profile.phone && !profile.email && !profile.recovery && !profile.hash,
    );
  });
  await t.test("About survives a fresh session and an unrelated account edit", async () => {
    const about = {
      bio: "I like quiet evenings.", age: 24, gender: "Female", languages: "Telugu, English",
      nativePlace: "Kurnool", food: "Vegetarian", cleanliness: "Daily tidy-up",
      noise: "Quiet at night", guests: "Ask first", schedule: "Early riser",
      work: "Student", instagram: "sample_user", interests: ["Music"],
      alcohol: "Never", smoking: "Never", healthIssues: "", sharePersonal: [],
      profilePhotos: [],
    };
    await a("/profile", "PUT", about);
    await a("/profile", "PUT", { habits: "Cooking" });
    const fresh = (await a("/session")).user;
    for (const [key, value] of Object.entries(about)) {
      assert.deepEqual(fresh[key], value, key);
    }
  });
  await t.test("Personal answers stay private and can be cleared", async () => {
    const answers = { alcohol: "Occasionally", smoking: "Never", healthIssues: "Private note" };
    await a("/profile", "PUT", answers);
    const owner = (await a("/session")).user;
    const other = (await b("/feed")).members.find((x) => x._id === alice._id);
    for (const [key, value] of Object.entries(answers)) {
      assert.equal(owner[key], value);
      assert.ok(!(key in other));
    }
    await a("/profile", "PUT", { smoking: "invalid" }, 400);
    await a("/profile", "PUT", { healthIssues: "x".repeat(501) }, 400);
    await a("/profile", "PUT", { age: 25, sharePersonal: ["healthIssues", "smoking"] });
    const read = async () => (await b("/feed")).members.find(x => x._id === alice._id);
    const shared = await read();
    assert.equal(shared.age, 25);
    assert.equal(shared.healthIssues, answers.healthIssues);
    assert.equal(shared.smoking, answers.smoking);
    assert.ok(!("alcohol" in shared));
    await a("/profile", "PUT", { sharePersonal: [], age: "" });
    assert.ok(!("healthIssues" in await read()));
    await a("/profile", "PUT", { age: -3 }, 400);
    await a("/profile", "PUT", { sharePersonal: ["email"] }, 400);
    const cleared = await a("/profile", "PUT", { alcohol: "", smoking: "", healthIssues: "" });
    for (const key of Object.keys(answers)) assert.equal(cleared[key], "");
  });
  await t.test("About fields are optional, shared and removable", async () => {
    const fields = {
      nativePlace: "Kurnool",
      languages: "Telugu, English",
      schedule: "Night owl",
      food: "Vegetarian",
      cleanliness: "Daily tidy-up",
      noise: "Quiet at night",
      guests: "Ask first",
      instagram: "test_user",
    };
    const read = async () =>
      (await b("/feed")).members.find((x) => x._id === alice._id);
    await a("/profile", "PUT", { ...fields, instagram: "@test_user" });
    const member = await read();
    for (const [key, value] of Object.entries(fields)) {
      assert.equal(member[key], value);
    }
    await a("/profile", "PUT", { instagram: "bad handle" }, 400);
    await a("/profile", "PUT", { languages: "x".repeat(81) }, 400);
    await a("/profile", "PUT", { instagram: "" });
    assert.equal((await read()).instagram, "");
  });
  await t.test(
    "photo upload, ownership, availability, bookmarks, both ad types",
    async () => {
      const photo = await readFile(
        "frontend/public/1493809842364-78817add7ffb.jpg",
      );
      await a("/photos", "POST", Buffer.from("invalid"), 400);
      const { url } = await a("/photos", "POST", photo);
      await b(url.slice(4), "GET", undefined, 404);
      await b("/profile", "PUT", { profilePhotos: [url] }, 400);
      await a("/profile", "PUT", { profilePhotos: [url] });
      assert.ok((await b(url.slice(4))).byteLength > 100);
      await a("/profile", "PUT", { profilePhotos: [] });
      await b(url.slice(4), "GET", undefined, 404);
      const data = {
        title: "Room",
        city: "Kurnool",
        area: "Central",
        room: "Private",
        rent: 5000,
        details: "Wi-Fi",
        type: "Room available",
        photos: [url],
      };
      await b("/ads", "POST", data, 400);
      await a("/ads", "POST", { ...data, genderPreference: "invalid" }, 400);
      const ad = await a("/ads", "POST", data, 201);
      assert.equal(ad.genderPreference, "No preference");
      assert.equal(ad.residents, null);
      const residents = [{ nickname: "Sam", work: "Student", routine: "Early riser" }, {}];
      const urlPath = "/ads/" + ad._id;
      await a(urlPath, "PUT", { ...data, residents: Array(31).fill({}) }, 400);
      await a(urlPath, "PUT", { ...data, residents });
      const household = (await b("/feed")).listings[0].residents;
      assert.equal(household.length, 2);
      assert.deepEqual(household[0], residents[0]);
      await a(urlPath, "PUT", { ...data, residents: [] });
      assert.deepEqual((await b("/feed")).listings[0].residents, []);
      await a("/ads/" + ad._id, "PUT", { ...data, genderPreference: "Female" });
      assert.equal((await b("/feed")).listings[0].genderPreference, "Female");
      await b("/saved/" + ad._id, "PUT", { saved: "false" }, 400);
      assert.ok((await b(url.slice(4))).byteLength > 100);
      const path = "/ads/" + ad._id;
      await b(path, "PUT", { active: false }, 404);
      await b(path, "DELETE", undefined, 404);
      assert.deepEqual(
        (await b("/saved/" + ad._id, "PUT", { saved: true })).saved,
        [ad._id],
      );
      await a(path, "PUT", { ...data, rent: 5600 });
      assert.equal((await b("/feed")).listings[0].rent, 5600);
      await a(path, "PUT", { active: false });
      assert.equal((await b("/feed")).listings.length, 0);
      await a(path, "DELETE");
      assert.equal((await b("/session")).user.saved.length, 0);
      await b(
        "/ads",
        "POST",
        { ...data, type: "Roommate wanted", photos: [] },
        201,
      );
      assert.equal((await a("/feed")).listings[0].type, "Roommate wanted");
    },
  );
  await t.test("demo and registered accounts have separate feeds and chats", async () => {
    const sample = browser();
    const demo = await sample("/demo", "POST");
    const feed = await sample("/feed");
    assert.ok(feed.members.length && feed.members.every(m => m.demo));
    assert.ok(feed.listings.length && feed.listings.every(ad => ad.demo));
    const real = await a("/feed");
    assert.ok(real.members.every(m => !m.demo));
    await sample("/messages/" + alice._id, "POST", { text: "Hello" }, 404);
    await a("/messages/" + demo._id, "POST", { text: "Hello" }, 404);
    await sample("/saved/" + real.listings[0]._id, "PUT", { saved: true }, 404);
    await sample("/messages/sample1", "POST", { text: "Demo" }, 201);
    assert.equal((await sample("/messages")).length, 1);
    assert.equal((await a("/messages")).length, 0);
  });
  await t.test("two-way chat and unread flags", async () => {
    await a("/messages/" + bob._id, "POST", { text: "Hello" }, 201);
    assert.equal((await b("/messages"))[0].read, false);
    const ids = [(await b("/messages"))[0]._id];
    const status = async () => (await a("/messages"))[0];
    assert.equal((await status()).delivered, false);
    await a("/receipts", "PUT", { ids, status: "read" });
    assert.equal((await status()).read, false);
    await b("/receipts", "PUT", { ids, status: "delivered" });
    assert.equal((await status()).delivered, true);
    assert.equal((await status()).read, false);
    await b("/receipts", "PUT", { ids, status: "read" });
    await b("/receipts", "PUT", { ids, status: "delivered" });
    assert.equal((await a("/messages"))[0].read, true);
    await b("/messages/" + alice._id, "POST", { text: "Hi" }, 201);
    assert.equal((await a("/messages"))[1].text, "Hi");
    await guest("/messages", "GET", undefined, 401);
  });
  await t.test(
    "password reset invalidates previous code and session",
    async () => {
      const body = { ...account, password: "NewPassword-123", code };
      await guest("/reset", "POST", body);
      await guest("/reset", "POST", body, 400);
      await a("/messages", "GET", undefined, 401);
      await a("/login", "POST", account, 401);
      await a("/login", "POST", body);
      await a("/logout", "POST");
      assert.equal((await a("/session")).user, null);
    },
  );
});
