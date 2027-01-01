import { pdfBrand } from "./pdfBrand";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import type { ServerResponse } from "node:http";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Port 3000 is used by the local WAHA container; the Express API uses 3001.
  // VITE_API_PROXY_TARGET can be set when developing against another API host.
  const apiProxyTarget = process.env.VITE_API_PROXY_TARGET || "http://localhost:3001";
  // The AI Command Center is implemented by the Cloudflare Worker, where it
  // securely calls the Make.com AI-agent webhook. Keep this separate from the
  // legacy Express API so Vite development matches the deployed route.
  const workerApiProxyTarget = process.env.VITE_WORKER_API_PROXY_TARGET || "http://127.0.0.1:8787";

  return {
  server: {
    host: "::",
    port: 8080,
    proxy: {
      // Command Center planning and agent catalog live on the Cloudflare Worker.
      // Approval routes intentionally remain on the Express API below.
      "/api/ai-command-center/commands": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      "/api/ai-command-center/agents": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      "/api/ai-command-center/tools": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      "/api/ai-command-center/actions": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      "/api/ai-command-center/executions": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      "/api/ai-command-center/customer-auto-replies": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      "/api/ai/command-center": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // HR interview AI calls are handled by the Worker Make AI gateway path.
      // The legacy Express route only returns scripted questions and bypasses AI.
      "/api/ai/hr-interview": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // Private media uploads and Make.com transcription are implemented in
      // the Worker; keep this route ahead of the generic Express `/api` proxy.
      "/api/integrations/media": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // The public AI receptionist calls Make.com through the Worker so local
      // development follows the same secure webhook path as production.
      "/api/ai/receptionist": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // Google Sheets agency reports live in the Cloudflare Worker, not the
      // legacy Express API. Keep this above the generic "/api" entry so Vite
      // matches the more specific prefix first.
      "/api/reports": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // Telegram communications relay through the Worker, keeping bot and
      // Make credentials on the server in development and production.
      "/api/telegram": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // Employer contract records and private document uploads use the
      // Cloudflare Worker storage path, not the legacy PostgreSQL API.
      "/api/employers": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // Biodata and employment contract draft autofill run through the Worker
      // so local Make webhook settings and uploaded file attachments follow
      // the same path as the deployed site.
      "/api/pdf-autofill": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // The Operations Board's placement, checklist, document, employer,
      // interview, arrival, and MOM endpoints are served by the Worker.
      // Proxy the whole route family here so local development does not send
      // Worker-only endpoints to the legacy Express API.
      "/api/operations-board": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      "/api/employer-files": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // Employer placement listing, private uploads, and signed downloads are
      // implemented by the Worker and must use the same auth/storage path in
      // local development as they do in production.
      "/api/client/placements": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // Referral intake and lead management are implemented by the Worker.
      // Keep these more-specific routes above the generic Express `/api` proxy.
      "/api/ats/referral-leads": {
        target: workerApiProxyTarget,
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on("error", (error, _request, response) => {
            console.error("Referral API Worker proxy failed:", error.message);
            const serverResponse = response as ServerResponse;
            if (typeof serverResponse.writeHead !== "function" || serverResponse.headersSent || serverResponse.writableEnded) return;
            serverResponse.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
            serverResponse.end(JSON.stringify({
              error: "Referral service is unavailable. Start the full app from the project root so its Cloudflare Worker runs on port 8787.",
            }));
          });
        },
      },
      "/api/ats/public/referrals": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      "/api/ats/public/referral-whatsapp-opt-in": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // WASender campaign and auto-reply callbacks are served by the Worker.
      // Keep this route ahead of the generic Express `/api` proxy.
      "/api/whatsapp-broadcast": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      // The secure website referral form is served by the Worker. Keep this
      // exact endpoint ahead of the generic Express `/api` proxy.
      "/api/public/referrals": {
        target: workerApiProxyTarget,
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on("error", (error, _request, response) => {
            console.error("Public referral API Worker proxy failed:", error.message);
            const serverResponse = response as ServerResponse;
            if (typeof serverResponse.writeHead !== "function" || serverResponse.headersSent || serverResponse.writableEnded) return;
            serverResponse.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
            serverResponse.end(JSON.stringify({
              error: "Referral service is unavailable. Start the full app so its Cloudflare Worker runs on port 8787.",
            }));
          });
        },
      },
      // FDW application chatbot + Make blueprint events live in the Worker
      // (they need MAKE_WEBHOOK_URL_FDW_CHATBOT + the Google Sheets service
      // account secret). Route to the Worker, not the Express API.
      "/api/fdw": {
        target: workerApiProxyTarget,
        changeOrigin: true,
      },
      "/api": {
        target: apiProxyTarget,
        changeOrigin: true,
      },
      "/uploads": {
        target: apiProxyTarget,
        changeOrigin: true,
      },
    },
    hmr: {
      overlay: false,
    },
  },
  define: pdfBrand,
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) {
            return;
          }

          const normalizedId = id.replace(/\\/g, "/");

          if (
            normalizedId.includes("/node_modules/react/") ||
            normalizedId.includes("/node_modules/react-dom/") ||
            normalizedId.includes("/node_modules/scheduler/")
          ) {
            return "react-vendor";
          }

          if (normalizedId.includes("/node_modules/react-router")) {
            return "router";
          }

          if (normalizedId.includes("/node_modules/@tanstack/")) {
            return "query";
          }

          if (normalizedId.includes("/node_modules/@supabase/")) {
            return "supabase";
          }

          if (
            normalizedId.includes("/node_modules/xlsx/") ||
            normalizedId.includes("/node_modules/jszip/") ||
            normalizedId.includes("/node_modules/pdf-lib/")
          ) {
            return "document-tools";
          }
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  };
});
