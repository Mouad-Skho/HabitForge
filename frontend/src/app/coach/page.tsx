import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Bot, RotateCcw, Send, Sparkles, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, aiApi } from "@/lib/api";

type Message = { role: "assistant" | "user"; content: string };

const welcome: Message = {
  role: "assistant",
  content: "Hi! I'm your HabitForge coach. Tell me what habit you'd like to build or what's getting in the way. I can chat in the language you use and help you choose one small next step.",
};

const suggestions = [
  "Help me start a new habit",
  "I keep missing my check-ins",
  "Make my habit easier to do",
];

export default function CoachPage() {
  const [messages, setMessages] = useState<Message[]>([welcome]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    conversationRef.current?.scrollTo({ top: conversationRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  async function sendMessage(event?: FormEvent, suggestedMessage?: string) {
    event?.preventDefault();
    const content = (suggestedMessage ?? draft).trim();
    if (!content || sending) return;

    const history = messages.slice(1).slice(-10);
    const userMessage: Message = { role: "user", content };
    setMessages((current) => [...current, userMessage]);
    if (!suggestedMessage) setDraft("");
    setError(null);
    setSending(true);
    try {
      const response = await aiApi.chat({ message: content, history });
      setUsingFallback(response.source === "FALLBACK");
      setMessages((current) => [...current, { role: "assistant", content: response.reply }]);
    } catch (err) {
      setMessages((current) => current.slice(0, -1));
      setDraft(content);
      if (err instanceof ApiError && err.status === 404) {
        setError("The chat page is ready, but the backend chat endpoint is not connected yet.");
      } else if (err instanceof ApiError && err.status === 502) {
        setError("The API is unavailable right now. Start the backend and try again.");
      } else if (err instanceof ApiError && err.status === 401) {
        setError("Your session expired. Sign in again to continue.");
      } else {
        setError(err instanceof Error ? err.message : "Your message could not be sent. Please try again.");
      }
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="relative overflow-hidden rounded-3xl border border-border/75 bg-card/85 px-5 py-6 shadow-[0_16px_48px_-36px_rgba(19,64,43,0.4)] sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-8 -top-16 size-56 rounded-full bg-mint/80 blur-2xl" />
        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-mint px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-primary"><Sparkles size={13} /> HabitForge guide</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-[2.65rem]">A little help goes a long way.</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">Talk through your habits, find what’s getting in the way, and leave with one small next step.</p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-2 text-xs font-medium text-muted-foreground">
            <span className={`size-2 rounded-full ${usingFallback ? "bg-highlight" : "bg-primary"}`} />
            {usingFallback ? "Basic coach active" : "Ready when you are"}
          </div>
        </div>
      </header>

      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border/75 bg-surface-2/80 px-4 py-3.5 sm:px-6">
          <span className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm"><Bot size={20} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Habit Coach</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Small steps, at your pace</p>
          </div>
          <span className="hidden rounded-full border border-border bg-card px-3 py-1.5 text-[11px] text-muted-foreground sm:inline-flex">Private to your account</span>
        </div>
        <CardContent className="flex min-h-[58vh] flex-col p-0">
          {usingFallback ? (
            <p className="mx-4 mt-4 rounded-xl border border-highlight/20 bg-highlight/5 px-3.5 py-2.5 text-xs leading-relaxed text-highlight sm:mx-6" role="status">
              AI provider is not configured or is unavailable. The coach is using basic fallback tips for now.
            </p>
          ) : null}
          <div ref={conversationRef} className="flex-1 space-y-5 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-mint/35 via-transparent to-transparent px-4 py-6 sm:px-7 sm:py-8" aria-live="polite" aria-label="Conversation">
            {messages.map((message, index) => {
              const own = message.role === "user";
              return (
                <div key={`${index}-${message.role}`} className={`flex items-end gap-2.5 sm:gap-3 ${own ? "justify-end" : "justify-start"}`}>
                  {!own ? <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-sm ring-1 ring-border/80"><Bot size={16} /></span> : null}
                  <p className={`max-w-[88%] whitespace-pre-wrap rounded-[1.35rem] px-4 py-3.5 text-sm leading-relaxed shadow-sm sm:max-w-[78%] ${own ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border border-border/80 bg-card text-foreground"}`}>
                    {message.content}
                  </p>
                  {own ? <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground"><UserRound size={16} /></span> : null}
                </div>
              );
            })}
            {sending ? <p className="ml-11 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground shadow-sm" role="status"><span className="size-1.5 animate-pulse rounded-full bg-primary" /> Coach is thinking…</p> : null}
          </div>

          {messages.length === 1 ? (
            <div className="mb-4 flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <Button
                  key={suggestion}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={sending}
                  onClick={() => void sendMessage(undefined, suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mb-3 self-start"
              disabled={sending}
              onClick={() => {
                setMessages([welcome]);
                setDraft("");
                setError(null);
                setUsingFallback(false);
              }}
            >
              <RotateCcw size={14} /> Start a new chat
            </Button>
          )}

          {error ? <p className="mb-3 text-sm text-destructive" role="alert">{error}</p> : null}
          <form onSubmit={(event) => void sendMessage(event)} className="flex items-end gap-2 border-t border-border/75 bg-card p-4 sm:gap-3 sm:px-6 sm:py-5">
            <Textarea
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write your message…"
              aria-label="Message to AI Coach"
              rows={2}
              maxLength={2000}
              className="min-h-[54px] resize-y rounded-2xl bg-surface-2 shadow-none focus-visible:bg-card"
              disabled={sending}
            />
            <Button type="submit" size="icon" aria-label="Send message" disabled={!draft.trim() || sending}>
              <Send size={17} />
            </Button>
          </form>
          <p className="border-t border-border/60 bg-card px-4 py-2.5 text-center text-[11px] text-muted-foreground sm:px-6">Enter to send · Shift+Enter for a new line · Avoid sharing sensitive personal details.</p>
        </CardContent>
      </Card>
    </div>
  );
}
