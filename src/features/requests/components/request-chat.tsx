"use client";

import { useEffect, useRef, useState } from "react";

import { sendMessageAction } from "@/features/requests/actions";
import type { RequestMessage } from "@/features/requests/types";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";
import { formatUtc } from "@/lib/format";

export function RequestChat({
  requestId,
  currentUserId,
  currentUserName,
  partnerName,
  initialMessages,
  canSend,
}: {
  requestId: string;
  currentUserId: string;
  currentUserName: string;
  partnerName: string;
  initialMessages: RequestMessage[];
  canSend: boolean;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`messages:${requestId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `request_id=eq.${requestId}`,
        },
        (payload) => {
          const row = payload.new as RequestMessage;
          setMessages((current) =>
            current.some((message) => message.id === row.id)
              ? current
              : [...current, row],
          );
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [requestId]);

  async function send() {
    setPending(true);
    setError(null);
    const result = await sendMessageAction({ requestId, body });
    if (result.error) {
      setError(result.error);
      setPending(false);
      return;
    }
    if (result.message) {
      const next = result.message;
      setMessages((current) =>
        current.some((message) => message.id === next.id)
          ? current
          : [...current, next],
      );
    }
    setBody("");
    setPending(false);
  }

  return (
    <div className="space-y-4">
      <div className="max-h-[32rem] space-y-3 overflow-y-auto rounded-xl border border-border bg-background p-4">
        {messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No messages yet. Use this thread to agree on the placement with{" "}
            {partnerName}.
          </p>
        ) : (
          messages.map((message) => {
            const mine = message.sender_id === currentUserId;
            return (
              <div
                key={message.id}
                className={cn("flex", mine ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-xl px-3 py-2 text-sm leading-6",
                    mine
                      ? "bg-primary text-primary-foreground"
                      : "bg-card text-foreground",
                  )}
                >
                  <p
                    className={cn(
                      "text-xs font-medium",
                      mine ? "text-primary-foreground/80" : "text-muted-foreground",
                    )}
                  >
                    {mine ? currentUserName : partnerName}
                  </p>
                  <p className="whitespace-pre-wrap">{message.body}</p>
                  <p
                    className={cn(
                      "mt-1 text-[11px]",
                      mine ? "text-primary-foreground/70" : "text-muted-foreground",
                    )}
                  >
                    {formatUtc(message.created_at)}
                    {mine ? (message.read_at ? " · Read" : " · Sent") : ""}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
      {canSend ? (
        <form
          className="space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            await send();
          }}
        >
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (!pending && body.trim().length > 0) {
                  void send();
                }
              }
            }}
            placeholder="Write a message. Enter to send, Shift+Enter for a new line."
            aria-label="Message"
            maxLength={4000}
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{body.length}/4000</p>
            <Button type="submit" disabled={pending || body.trim().length === 0}>
              Send message
            </Button>
          </div>
          {error ? (
            <p className="text-sm text-error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">
          This request is closed, so new messages cannot be sent.
        </p>
      )}
    </div>
  );
}
