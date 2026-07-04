import "server-only";

type IoLike = {
  to: (room: string) => { emit: (event: string, payload: unknown) => void };
};

/**
 * Emits to a user's private socket room. The Socket.io server is attached
 * by server.js via globalThis — when the app runs without it (plain
 * `next dev`, serverless), this is a silent no-op and the UI falls back
 * to refresh-based updates.
 */
export function emitToUser(
  userId: string,
  event: string,
  payload: unknown,
): void {
  const io = (globalThis as { __io?: IoLike }).__io;
  try {
    io?.to(`user:${userId}`).emit(event, payload);
  } catch (error) {
    console.error("[realtime] emit failed", { event, error });
  }
}
