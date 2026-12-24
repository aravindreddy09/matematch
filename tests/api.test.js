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
  app.use("/api", await createApi(db, false));
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await db.dropDatabase();
    await client.close();
  });
  await new Promise((resolve) => server.once("listening", resolve));
  const base = "http://127.0.0.1:" + server.address().port + "/api";
  function browser() {
    let cookie = "";
    return async (path, method = "GET", data, status = 200) => {
      const binary = Buffer.isBuffer(data);
      const r = await fetch(base + path, {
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
  await guest("/demo", "POST", {}, 403);
  await t.test("missing and malformed registration data", async () => {
    await guest("/register", "POST", undefined, 400);
    await guest("/register", "POST", [], 400);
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
  await t.test(
    "photo upload, ownership, availability, bookmarks, both ad types",
    async () => {
      const photo = await readFile(
        "frontend/public/1493809842364-78817add7ffb.jpg",
      );
      await a("/photos", "POST", Buffer.from("invalid"), 400);
      const { url } = await a("/photos", "POST", photo);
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
      const ad = await a("/ads", "POST", data, 201);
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
  await t.test("two-way chat and unread flags", async () => {
    await a("/messages/" + bob._id, "POST", { text: "Hello" }, 201);
    assert.equal((await b("/messages"))[0].read, false);
    await b("/read/" + alice._id, "PUT");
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
