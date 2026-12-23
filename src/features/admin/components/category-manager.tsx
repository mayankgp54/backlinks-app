"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  deleteCategoryAction,
  saveCategoryAction,
  setCategoryActiveAction,
} from "@/features/admin/actions";
import type { AdminCategory } from "@/features/admin/types";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { slugify } from "@/lib/format";

export function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function startEdit(category: AdminCategory) {
    setEditing(category);
    setName(category.name);
    setSlug(category.slug);
    setDescription(category.description ?? "");
    setError(null);
  }

  function resetForm() {
    setEditing(null);
    setName("");
    setSlug("");
    setDescription("");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setError(null);
          const result = await saveCategoryAction({
            id: editing?.id ?? "",
            name,
            slug: slug || slugify(name),
            description,
          });
          if (result.error) {
            setError(result.error);
            setPending(false);
            return;
          }
          resetForm();
          setPending(false);
          router.refresh();
        }}
      >
        <h2 className="text-lg font-semibold">
          {editing ? "Edit category" : "Add category"}
        </h2>
        <Field id="categoryName" label="Name">
          <Input
            id="categoryName"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (!editing) setSlug(slugify(event.target.value));
            }}
          />
        </Field>
        <Field id="categorySlug" label="Slug">
          <Input
            id="categorySlug"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
          />
        </Field>
        <Field id="categoryDescription" label="Description">
          <Textarea
            id="categoryDescription"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {editing ? "Save category" : "Add category"}
          </Button>
          {editing ? (
            <Button type="button" variant="secondary" onClick={resetForm}>
              Cancel
            </Button>
          ) : null}
        </div>
        {error ? (
          <p className="text-sm text-error" role="alert">
            {error}
          </p>
        ) : null}
      </form>
      <div className="grid gap-3">
        {categories.map((category) => (
          <div
            key={category.id}
            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-start sm:justify-between"
          >
            <div>
              <p className="font-semibold">
                {category.name}
                {category.active ? "" : " · Disabled"}
              </p>
              <p className="text-sm text-muted-foreground">{category.slug}</p>
              {category.description ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {category.description}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => startEdit(category)}
              >
                Edit
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={async () => {
                  const nextActive = !category.active;
                  if (
                    !nextActive &&
                    !window.confirm(
                      "Disable this category? Members will no longer see it when listing a website.",
                    )
                  ) {
                    return;
                  }
                  setPending(true);
                  setError(null);
                  const result = await setCategoryActiveAction({
                    id: category.id,
                    active: nextActive,
                  });
                  if (result.error) setError(result.error);
                  setPending(false);
                  router.refresh();
                }}
              >
                {category.active ? "Disable" : "Enable"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="danger"
                disabled={pending}
                onClick={async () => {
                  if (!window.confirm("Delete this category?")) return;
                  setPending(true);
                  setError(null);
                  const result = await deleteCategoryAction({ id: category.id });
                  if (result.error) setError(result.error);
                  setPending(false);
                  router.refresh();
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
