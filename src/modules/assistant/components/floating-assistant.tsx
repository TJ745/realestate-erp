"use client";

import { Loader2, SendHorizontal, Sparkles, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Show vacant units",
  "Who didn't pay rent?",
  "Leases expiring soon?",
  "Any urgent maintenance?",
  "Best performing agent?",
];

const BUTTON_SIZE = 44; // px — the "size-11" launcher button
const EDGE_MARGIN = 12; // keep it fully on-screen, never flush to the edge
const PANEL_HEIGHT = 512; // px — matches h-128 below
const PANEL_WIDTH = 384; // px — matches the 24rem cap below
const PANEL_GAP = 12;
const DRAG_THRESHOLD = 4; // px of movement before a press counts as a drag
const POSITION_KEY = "assistant.launcherPosition";

type Position = { right: number; bottom: number };
const DEFAULT_POSITION: Position = { right: 20, bottom: 20 };

function clampPosition(pos: Position): Position {
  if (typeof window === "undefined") return pos;
  const maxRight = Math.max(window.innerWidth - BUTTON_SIZE - EDGE_MARGIN, EDGE_MARGIN);
  const maxBottom = Math.max(window.innerHeight - BUTTON_SIZE - EDGE_MARGIN, EDGE_MARGIN);
  return {
    right: Math.min(Math.max(pos.right, EDGE_MARGIN), maxRight),
    bottom: Math.min(Math.max(pos.bottom, EDGE_MARGIN), maxBottom),
  };
}

/**
 * Floating chat launcher — small round button anywhere on screen (drag
 * it, position is remembered), opens a compact panel on click. Scoped
 * strictly to this ERP's own data (see the system prompt in
 * /api/assistant); it will decline anything else.
 */
export function FloatingAssistant({ userName }: { userName: string }) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(true);
  const [alignRight, setAlignRight] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [position, setPosition] = useState<Position>(DEFAULT_POSITION);
  const bottomRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startRight: number;
    startBottom: number;
    moved: boolean;
  } | null>(null);

  // Restore a previously dragged position, clamped in case the viewport shrank since.
  useEffect(() => {
    try {
      const stored = localStorage.getItem(POSITION_KEY);
      if (stored) setPosition(clampPosition(JSON.parse(stored) as Position));
    } catch {
      // Corrupt or unavailable storage — keep the default corner.
    }
  }, []);

  useEffect(() => {
    function handleResize() {
      setPosition((prev) => clampPosition(prev));
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy, open]);

  function handlePointerDown(e: ReactPointerEvent<HTMLButtonElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startRight: position.right,
      startBottom: position.bottom,
      moved: false,
    };
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
      drag.moved = true;
    }
    if (!drag.moved) return;
    setPosition(
      clampPosition({ right: drag.startRight - dx, bottom: drag.startBottom - dy }),
    );
  }

  function handlePointerUp() {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (drag.moved) {
      // It was a drag — persist the new spot, don't treat it as a click.
      setPosition((prev) => {
        const clamped = clampPosition(prev);
        try {
          localStorage.setItem(POSITION_KEY, JSON.stringify(clamped));
        } catch {
          // ignore — position just won't survive a reload
        }
        return clamped;
      });
      return;
    }
    // A real click: work out which side the panel actually fits on before
    // toggling, so a launcher dragged into a corner doesn't clip off-screen
    // on either axis.
    if (typeof window !== "undefined") {
      const spaceAbove = window.innerHeight - position.bottom - BUTTON_SIZE;
      setOpenUpward(spaceAbove >= PANEL_HEIGHT + PANEL_GAP);

      const buttonRightEdge = window.innerWidth - position.right;
      const buttonLeftEdge = buttonRightEdge - BUTTON_SIZE;
      const panelWidth = Math.min(PANEL_WIDTH, window.innerWidth - 2 * EDGE_MARGIN);
      const fitsExtendingLeft = buttonRightEdge - panelWidth >= EDGE_MARGIN;
      const fitsExtendingRight =
        buttonLeftEdge + panelWidth <= window.innerWidth - EDGE_MARGIN;
      // Prefer the current default (panel's right edge flush with the
      // button, extending left); only flip when that would clip and the
      // other side actually has room.
      setAlignRight(fitsExtendingLeft || !fitsExtendingRight);
    }
    setOpen((prev) => !prev);
  }

  function clearChat() {
    setMessages([]);
    setInput("");
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const nextMessages: Message[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setBusy(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages.slice(-12) }),
      });
      const body = (await response.json()) as {
        reply?: string;
        error?: string;
      };
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: response.ok
            ? (body.reply ?? "…")
            : (body.error ?? "Something went wrong."),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Couldn't reach the assistant — check your connection.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed z-50 print:hidden"
      style={{ right: position.right, bottom: position.bottom }}
    >
      {/* Relative anchor sized to just the button — the panel below is
          absolutely positioned off this, so opening/closing it (and
          flipping which side it opens on) never moves the button itself. */}
      <div className="relative">
        <Button
          size="icon"
          className="size-11 shrink-0 touch-none rounded-full shadow-lg"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => (dragRef.current = null)}
        >
          {open ? <X className="size-5" /> : <Sparkles className="size-5" />}
          <span className="sr-only">
            {open ? "Close assistant" : "Open assistant"}
          </span>
        </Button>

        {open && (
          <div
            className="absolute flex h-128 w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-xl border bg-popover shadow-2xl"
            style={{
              ...(openUpward
                ? { bottom: BUTTON_SIZE + PANEL_GAP }
                : { top: BUTTON_SIZE + PANEL_GAP }),
              ...(alignRight ? { right: 0 } : { left: 0 }),
            }}
          >
          <div className="flex items-center gap-2 border-b px-4 py-3">
            <Sparkles className="size-4 text-muted-foreground" />
            <span className="text-sm font-medium">Assistant</span>
            <div className="ml-auto flex items-center gap-1">
              {messages.length > 0 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={clearChat}
                  title="Clear chat"
                >
                  <Trash2 className="size-4" />
                  <span className="sr-only">Clear chat</span>
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                onClick={() => setOpen(false)}
              >
                <X className="size-4" />
                <span className="sr-only">Close</span>
              </Button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 px-2 text-center">
                <p className="text-sm text-muted-foreground">
                  Hi {userName.split(" ")[0]} — ask me about units, rent,
                  leases, maintenance, or your team.
                </p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => send(suggestion)}
                      className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    "flex",
                    message.role === "user" ? "justify-end" : "justify-start",
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-1.5 text-sm",
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "border bg-card",
                    )}
                  >
                    {message.content}
                  </div>
                </div>
              ))
            )}
            {busy && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  Looking that up…
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="flex items-end gap-2 border-t p-2"
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
              placeholder="Ask about this system…"
              rows={1}
              className="min-h-9 resize-none py-2"
            />
            <Button
              type="submit"
              size="icon"
              className="size-9 shrink-0"
              disabled={busy || !input.trim()}
            >
              <SendHorizontal className="size-4" />
              <span className="sr-only">Send</span>
            </Button>
          </form>
          </div>
        )}
      </div>
    </div>
  );
}
