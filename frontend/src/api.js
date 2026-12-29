import { createContext, useContext } from "react";
export const Context = createContext(null);
export const useApp = () => useContext(Context);
export async function api(path, method = "GET", body) {
  const file = body instanceof File;
  const res = await fetch("/api" + path, {
    method,
    headers: {
      "X-MateMatch": "1",
      ...(body && !file ? { "Content-Type": "application/json" } : {}),
    },
    body: file ? body : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path !== "/login")
      window.dispatchEvent(new Event("expired"));
    throw Error(data.error || "Could not complete your request.");
  }
  return data;
}
export const money = (n) => "₹" + n.toLocaleString("en-IN");
export const shared = (a, b) =>
  a.interests.filter((i) => b.interests.includes(i));
export const time = (ts) =>
  new Date(ts).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
export const types = ["Room available", "Roommate wanted"];
export function residentCount(ad) {
  const count = ad.residents?.length;
  if (count == null) return "Resident count not specified";
  return count === 1 ? "1 current resident" : count + " current residents";
}
