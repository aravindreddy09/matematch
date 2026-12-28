import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: "frontend",
  plugins: [react()],
    server: {
    allowedHosts: ["trycloudflare.com"],
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/.git/**",
        "**/backend/**",
        "**/tests/**",
        "*.{crt,pem}",
      ],
    },
  },
});
