import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const apiProxy = {
  "/api": "http://127.0.0.1:3001",
  "/ws": {
    target: "ws://127.0.0.1:3001",
    ws: true,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 4173,
    proxy: apiProxy,
  },
  preview: {
    host: "0.0.0.0",
    proxy: apiProxy,
  },
});
