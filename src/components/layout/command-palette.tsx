"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { adminNav } from "@/config/admin-navigation";
import { appNav } from "@/config/navigation";
import { cn } from "@/lib/cn";

const OPEN_EVENT = "linkbridge:open-command-palette";

const actions = [
  { href: "/websites/new", label: "Add website" },
  { href: "/marketplace", label: "Find partners" },
  { href: "/requests", label: "Open requests" },
  { href: "/chat", label: "Open chats" },
  { href: "/links", label: "Open active links" },
  { href: "/settings", label: "Open settings" },
];

export function CommandPaletteTrigger() {
  return (
    <button
      type="button"
      className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      aria-haspopup="dialog"
    >
      <Search className="h-4 w-4" aria-hidden="true" />
      <span className="hidden sm:inline">Search</span>
      <kbd className="hidden rounded border border-border px-1.5 text-[11px] text-muted-foreground md:inline">
        Ctrl K
      </kbd>
    </button>
  );
}

export function CommandPalette({ isAdmin }: { isAdmin: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const items = useMemo(() => {
    const nav = [
      ...appNav.map((item) => ({ href: item.href, label: item.label })),
      ...(isAdmin ? adminNav.map((item) => ({ href: item.href, label: item.label })) : []),
      ...actions,
    ];
    const unique = nav.filter(
      (item, index) => nav.findIndex((other) => other.href === item.href && other.label === item.label) === index,
    );
    const needle = query.trim().toLowerCase();
    return needle
      ? unique.filter((item) => item.label.toLowerCase().includes(needle))
      : unique;
  }, [isAdmin, query]);

  useEffect(() => {
    function openPalette() {
      setOpen(true);
      setQuery("");
      setActive(0);
    }

    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
        setQuery("");
        setActive(0);
      }
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, openPalette);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, openPalette);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/50 px-4 pt-[12vh]">
      <button
        type="button"
        className="absolute inset-0"
        aria-label="Close command palette"
        onClick={() => setOpen(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-xl"
      >
        <div className="border-b border-border p-3">
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((value) => Math.min(items.length - 1, value + 1));
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((value) => Math.max(0, value - 1));
              }
              if (event.key === "Enter" && items[active]) {
                event.preventDefault();
                go(items[active].href);
              }
            }}
            placeholder="Go to a page or action"
            className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none ring-primary focus:ring-2"
            aria-label="Search commands"
          />
        </div>
        <ul className="max-h-80 overflow-y-auto p-2" role="listbox">
          {items.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">No matching commands.</li>
          ) : (
            items.map((item, index) => (
              <li key={`${item.href}-${item.label}`}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full rounded-lg px-3 py-2 text-left text-sm",
                    index === active ? "bg-primary/10 text-primary" : "hover:bg-muted",
                  )}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(item.href)}
                >
                  {item.label}
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
