import fs from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

function isTruthy(value: string | undefined) {
  return ["1", "true", "yes", "on"].includes((value || "").trim().toLowerCase());
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const certPath = env.VITE_DEV_SSL_CERT || path.resolve(__dirname, "../.certs/localhost-cert.pem");
  const keyPath = env.VITE_DEV_SSL_KEY || path.resolve(__dirname, "../.certs/localhost-key.pem");
  const useHttps = isTruthy(env.VITE_DEV_HTTPS);

  const https =
    useHttps && fs.existsSync(certPath) && fs.existsSync(keyPath)
      ? {
          cert: fs.readFileSync(certPath),
          key: fs.readFileSync(keyPath),
        }
      : undefined;

  return {
    plugins: [react()],
    server: {
      host: "0.0.0.0",
      port: 5173,
      https,
      proxy: {
        "/api": {
          target: env.VITE_PROXY_TARGET || "http://127.0.0.1:8000",
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
