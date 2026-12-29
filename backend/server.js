import express from "express";
import helmet from "helmet";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { MongoClient } from "mongodb";
import { createApi } from "./api.js";
const dev = process.argv.includes("--dev");
const client = new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/matematch",
  { serverSelectionTimeoutMS: 4500 },
);
try {
  await client.connect();
} catch {
  console.error(
    "MongoDB connection failed. Start the MongoDB service or configure MONGODB_URI in .env. See README.md.",
  );
  process.exit(1);
}
const app = express();
const server = createServer(app);
app.disable("x-powered-by");
if (!dev) {
  app.use(helmet({
    strictTransportSecurity: false,
    contentSecurityPolicy: {
      directives: {
        "upgrade-insecure-requests": null,
        "frame-ancestors": ["'none'"],
        "object-src": ["'none'"],
        "form-action": ["'self'"],
      },
    },
  }));
}
app.use(
  "/api",
  await createApi(
    client.db(),
    process.env.DEMO === "true" || (dev && process.env.DEMO !== "false"),
  ),
);
if (dev) {
  const { createServer: createVite } = await import("vite");
  const vite = await createVite({
    server: { middlewareMode: true, ws: { server } },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static("frontend/dist"));
  app.get("/{*path}", (req, res) =>
    res.sendFile(resolve("frontend/dist/index.html")),
  );
}
const port = Number(process.env.PORT || 5174);
server.on("error", async error => {
  console.error(error.code === "EADDRINUSE"
    ? "Port " + port + " is busy. Stop the existing server or set a different PORT."
    : "Unable to start server: " + error.code);
  await client.close();
  process.exit(1);
});
server.listen(port, "127.0.0.1", () =>
  console.log("MateMatch is running at http://127.0.0.1:" + port),
);
