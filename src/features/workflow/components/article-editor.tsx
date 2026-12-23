"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  addArticleCommentAction,
  reviewArticleAction,
  saveArticleAction,
} from "@/features/workflow/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatUtc } from "@/lib/format";

export function ArticleEditor({
  requestId,
  isPublisher,
  article,
  revisions,
  comments,
}: {
  requestId: string;
  isPublisher: boolean;
  article: {
    title: string;
    body: string;
    status: string;
  } | null;
  revisions: Array<{ id: string; title: string; created_at: string }>;
  comments: Array<{ id: string; body: string; created_at: string }>;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(article?.title ?? "");
  const [body, setBody] = useState(article?.body ?? "");
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const locked = article?.status === "approved" || article?.status === "published";

  return (
    <div className="space-y-6">
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const result = await saveArticleAction({ requestId, title, body });
          setMessage(result.error ?? result.success ?? null);
          router.refresh();
        }}
      >
        <Field id="article-title" label="Title">
          <Input
            id="article-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={locked}
          />
        </Field>
        <Field id="article-body" label="Draft">
          <Textarea
            id="article-body"
            className="min-h-64"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            disabled={locked}
          />
        </Field>
        <p className="text-sm text-muted-foreground">
          Status: {article?.status ?? "draft"}. Publishing still uses the request
          workflow after the editor approves this draft.
        </p>
        {message ? <p className="text-sm">{message}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={locked}>
            Save draft
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={locked}
            onClick={async () => {
              const result = await saveArticleAction({
                requestId,
                title,
                body,
                submitForReview: true,
              });
              setMessage(result.error ?? result.success ?? null);
              router.refresh();
            }}
          >
            Submit for review
          </Button>
          {isPublisher ? (
            <>
              <Button
                type="button"
                onClick={async () => {
                  const result = await reviewArticleAction({
                    requestId,
                    decision: "approved",
                  });
                  setMessage(result.error ?? result.success ?? null);
                  router.refresh();
                }}
              >
                Approve article
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={async () => {
                  const result = await reviewArticleAction({
                    requestId,
                    decision: "draft",
                  });
                  setMessage(result.error ?? result.success ?? null);
                  router.refresh();
                }}
              >
                Return to draft
              </Button>
            </>
          ) : null}
        </div>
      </form>
      <div>
        <h2 className="text-lg font-semibold">Comments</h2>
        <div className="mt-3 space-y-2">
          {comments.map((item) => (
            <p key={item.id} className="rounded-xl border border-border px-3 py-2 text-sm">
              {item.body}
              <span className="mt-1 block text-xs text-muted-foreground">
                {formatUtc(item.created_at)}
              </span>
            </p>
          ))}
        </div>
        <form
          className="mt-3 space-y-2"
          onSubmit={async (event) => {
            event.preventDefault();
            const result = await addArticleCommentAction({ requestId, body: comment });
            setMessage(result.error ?? result.success ?? null);
            setComment("");
            router.refresh();
          }}
        >
          <Textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Add a comment"
          />
          <Button type="submit" variant="secondary">
            Comment
          </Button>
        </form>
      </div>
      <div>
        <h2 className="text-lg font-semibold">Revision history</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {revisions.map((revision) => (
            <li key={revision.id} className="rounded-xl border border-border px-3 py-2">
              {revision.title} · {formatUtc(revision.created_at)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
