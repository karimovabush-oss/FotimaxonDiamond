import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    proxy: {
      // Development-only isolated design previews; excluded from production output.
      "/__mockup": "http://127.0.0.1:23636"
    }
  }
});