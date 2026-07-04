/**
 * Custom server: Next.js + Socket.io on one HTTP server so Server Actions
 * can push notifications in-process (see src/lib/realtime.ts), plus the
 * scheduled automation sweep.
 *
 *   npm run dev    → node server.mjs          (dev, Turbopack)
 *   npm run start  → node server.mjs --prod   (after `next build`)
 *
 * Sockets authenticate with the BetterAuth session cookie; each user
 * joins a private `user:<id>` room. If this server isn't used (e.g. a
 * serverless deploy), the app degrades to non-realtime gracefully.
 */
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";

import "dotenv/config";
import next from "next";
import { Server } from "socket.io";

const isProd =
  process.argv.includes("--prod") || process.env.NODE_ENV === "production";
const port = Number(process.env.PORT ?? 3000);

const app = next({ dev: !isProd, turbopack: !isProd });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((req, res) => handle(req, res));

  const io = new Server(server, {
    path: "/api/socketio",
    serveClient: false,
  });

  io.use(async (socket, done) => {
    try {
      const cookie = socket.handshake.headers.cookie;
      if (!cookie) return done(new Error("unauthorized"));
      const response = await fetch(
        `http://127.0.0.1:${port}/api/auth/get-session`,
        { headers: { cookie } },
      );
      const session = response.ok ? await response.json() : null;
      if (!session?.user?.id) return done(new Error("unauthorized"));
      socket.data.userId = session.user.id;
      done();
    } catch {
      done(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
  });

  // Server Actions look this up to emit (src/lib/realtime.ts).
  globalThis.__io = io;

  // Scheduled automations: the sweep route accepts this in-process secret
  // (or AUTOMATION_SECRET from .env for external crons).
  const sweepSecret =
    process.env.AUTOMATION_SECRET || randomBytes(24).toString("base64url");
  globalThis.__automationSecret = sweepSecret;
  const SWEEP_INTERVAL_MS = 6 * 60 * 60 * 1000; // every 6 hours
  const runSweep = async () => {
    try {
      const response = await fetch(
        `http://127.0.0.1:${port}/api/automation/sweep`,
        { method: "POST", headers: { "x-automation-secret": sweepSecret } },
      );
      const body = await response.json().catch(() => ({}));
      console.log(
        `> Automation sweep: ${response.status}${body.processed !== undefined ? ` (${body.processed} processed)` : ""}`,
      );
    } catch (error) {
      console.error("> Automation sweep failed:", error.message);
    }
  };
  setTimeout(runSweep, 30_000); // once shortly after boot
  setInterval(runSweep, SWEEP_INTERVAL_MS);

  server.listen(port, () => {
    console.log(
      `> Ready on http://localhost:${port} (${isProd ? "prod" : "dev"}, realtime enabled)`,
    );
  });
});
