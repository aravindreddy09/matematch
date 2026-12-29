import test from "node:test";
import assert from "node:assert/strict";
import { compareProfiles } from "../frontend/src/compatibility.js";

test("only shared answered categories count, never personal data", () => {
  const privateData = { smoking: "Never", alcohol: "Never", healthIssues: "note" };
  assert.equal(compareProfiles(privateData, privateData).percent, null);
  assert.equal(compareProfiles({ food: "Vegan", noise: "Quiet" }, { food: "Vegan" }).percent, 100);
  assert.equal(compareProfiles({ food: "Vegan" }, { food: "Vegetarian" }).percent, 0);
});

test("partial overlaps are symmetric and equally weighted", () => {
  const a = { languages: "Hindi, English", interests: ["Cooking"], food: "Vegan" };
  const b = { languages: "english", interests: ["Yoga"], food: "Vegan" };
  assert.equal(compareProfiles(a, b).percent, 50);
  assert.deepEqual(compareProfiles(a, b).shared, { languages: ["english"], food: ["vegan"] });
  assert.deepEqual(compareProfiles(a, b), compareProfiles(b, a));
});

test("age, home routines and opted-in habits count but health notes never score", () => {
  const profile = {
    age: 24, food: "Vegan", cleanliness: "Daily tidy-up", noise: "Quiet",
    guests: "Ask first", alcohol: "Never", smoking: "Never", healthIssues: "Note",
    sharePersonal: ["smoking", "healthIssues", "alcohol"],
  };
  const result = compareProfiles(profile, { ...profile, age: 25, sharePersonal: ["smoking", "healthIssues"] });
  assert.equal(result.count, 6);
  assert.equal(result.percent, 83);
  assert.equal(result.scores.smoking, 1);
  assert.equal(result.scores.healthIssues, undefined);
  assert.equal(result.scores.alcohol, undefined);
});
