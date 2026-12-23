"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import {
  createWebsiteAction,
  updateWebsiteAction,
} from "@/features/websites/actions";
import { websiteSchema } from "@/features/websites/validators";
import type { Category, Website } from "@/features/websites/types";
import { countries, languages } from "@/config/locales";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type WebsiteValues = z.infer<typeof websiteSchema>;

export function WebsiteForm({
  categories,
  website,
}: {
  categories: Category[];
  website?: Website;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WebsiteValues>({
    resolver: zodResolver(websiteSchema),
    defaultValues: {
      url: website?.url ?? "",
      name: website?.name ?? "",
      categoryId: website?.category_id ?? "",
      niche: website?.niche ?? "",
      language: website?.language ?? "en",
      country: website?.country ?? "US",
      description: website?.description ?? "",
      monthlyTraffic: website?.monthly_traffic?.toString() ?? "",
      domainRating: website?.domain_rating?.toString() ?? "",
      acceptsGuestPosts: website?.accepts_guest_posts ?? true,
      acceptsLinkInserts: website?.accepts_link_inserts ?? true,
      preferredRel: website?.preferred_rel ?? "either",
      publisherGuidelines: website?.publisher_guidelines ?? "",
    },
  });

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        setFormError(null);
        const formData = new FormData();
        formData.set("url", values.url);
        formData.set("name", values.name);
        formData.set("categoryId", values.categoryId);
        formData.set("niche", values.niche);
        formData.set("language", values.language);
        formData.set("country", values.country);
        formData.set("description", values.description);
        formData.set("monthlyTraffic", values.monthlyTraffic);
        formData.set("domainRating", values.domainRating);
        formData.set("acceptsGuestPosts", values.acceptsGuestPosts ? "true" : "false");
        formData.set("acceptsLinkInserts", values.acceptsLinkInserts ? "true" : "false");
        formData.set("preferredRel", values.preferredRel);
        formData.set("publisherGuidelines", values.publisherGuidelines ?? "");
        if (imageFile) formData.set("image", imageFile);
        const result = website
          ? await updateWebsiteAction(website.id, formData)
          : await createWebsiteAction(formData);
        if (result?.error) setFormError(result.error);
      })}
    >
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Website identity</h2>
        <Field id="url" label="Website URL" error={errors.url?.message}>
          <Input id="url" placeholder="https://example.com" {...register("url")} />
        </Field>
        <Field id="name" label="Name" error={errors.name?.message}>
          <Input id="name" {...register("name")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="categoryId" label="Category" error={errors.categoryId?.message}>
            <Select id="categoryId" {...register("categoryId")}>
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="niche" label="Niche" error={errors.niche?.message}>
            <Input id="niche" {...register("niche")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="language" label="Language" error={errors.language?.message}>
            <Select id="language" {...register("language")}>
              {languages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="country" label="Country" error={errors.country?.message}>
            <Select id="country" {...register("country")}>
              {countries.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field
          id="image"
          label="Marketplace image"
          hint="JPG, PNG, or WebP up to 2 MB. This picture appears on marketplace cards."
        >
          {website?.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={website.image_url}
              alt=""
              className="mb-3 h-36 w-full rounded-xl object-cover"
            />
          ) : null}
          <Input
            id="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
          />
        </Field>
        <Field
          id="description"
          label="Description"
          hint="Tell partners what the site covers and who reads it."
          error={errors.description?.message}
        >
          <Textarea id="description" {...register("description")} />
        </Field>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Self-reported metrics</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="monthlyTraffic"
            label="Monthly traffic"
            hint="Self-reported unless fetched from a real API."
            error={errors.monthlyTraffic?.message}
          >
            <Input
              id="monthlyTraffic"
              inputMode="numeric"
              {...register("monthlyTraffic")}
            />
          </Field>
          <Field
            id="domainRating"
            label="Domain rating"
            hint="Self-reported unless fetched from a real API."
            error={errors.domainRating?.message}
          >
            <Input
              id="domainRating"
              inputMode="numeric"
              {...register("domainRating")}
            />
          </Field>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Collaboration options</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4"
              {...register("acceptsGuestPosts")}
            />
            <span>
              <span className="font-medium">Accept guest posts</span>
              <span className="mt-1 block text-muted-foreground">
                Partners can request a new article with their link.
              </span>
            </span>
          </label>
          <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4"
              {...register("acceptsLinkInserts")}
            />
            <span>
              <span className="font-medium">Accept link inserts</span>
              <span className="mt-1 block text-muted-foreground">
                Partners can request a link in an existing page.
              </span>
            </span>
          </label>
        </div>
        {errors.acceptsGuestPosts?.message ? (
          <p className="text-sm text-error" role="alert">
            {errors.acceptsGuestPosts.message}
          </p>
        ) : null}
        <Field
          id="preferredRel"
          label="Preferred rel value"
          error={errors.preferredRel?.message}
        >
          <Select id="preferredRel" {...register("preferredRel")}>
            <option value="either">sponsored or nofollow</option>
            <option value="sponsored">sponsored</option>
            <option value="nofollow">nofollow</option>
          </Select>
        </Field>
        <Field
          id="publisherGuidelines"
          label="Publisher guidelines"
          hint="Optional rules for topics, anchors, or pages you will not accept."
          error={errors.publisherGuidelines?.message}
        >
          <Textarea id="publisherGuidelines" {...register("publisherGuidelines")} />
        </Field>
      </section>

      {formError ? (
        <p className="text-sm text-error" role="alert">
          {formError}
        </p>
      ) : null}
      <Button type="submit" disabled={isSubmitting}>
        {website ? "Save website" : "Add website"}
      </Button>
    </form>
  );
}
