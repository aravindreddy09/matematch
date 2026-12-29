export const categories = [
  ["schedule", "Sleep routine"],
  ["food", "Food habits"],
  ["cleanliness", "Hygiene & cleaning"],
  ["noise", "Noise"],
  ["guests", "Guests"],
  ["age", "Age"],
  ["alcohol", "Alcohol use"],
  ["smoking", "Smoking"],
  ["languages", "Languages"],
  ["interests", "Interests"],
];

export function visibleAnswer(person, key) {
  if (["alcohol", "smoking", "healthIssues"].includes(key) &&
      !person.sharePersonal?.includes(key)) return "";
  return person[key];
}

function answers(person, key) {
  const value = visibleAnswer(person, key) || "";
  const list = Array.isArray(value) ? value :
    key === "languages" ? value.split(/[,;/]/) : [String(value)];
  return new Set(list.map(item => item.trim().toLowerCase()).filter(Boolean));
}

export function compareProfiles(a, b) {
  const scores = {};
  const shared = {};
  for (const [key] of categories) {
    const left = answers(a, key), right = answers(b, key);
    if (!left.size || !right.size) continue;
    const common = [...left].filter(item => right.has(item)).sort();
    if (common.length) shared[key] = common;
    scores[key] = common.length / new Set([...left, ...right]).size;
  }
  const values = Object.values(scores);
  const count = values.length;
  const percent = count
    ? Math.round(100 * values.reduce((sum, value) => sum + value, 0) / count)
    : null;
  return { scores, shared, count, percent };
}
