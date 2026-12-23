"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { createRequestAction } from "@/features/requests/actions";
import type { RequestWebsite } from "@/features/requests/types";
import { createRequestSchema } from "@/features/requests/validators";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type RequestValues = z.infer<typeof createRequestSchema>;

export function RequestForm({
  targetWebsiteId,
  websites,
  acceptsGuestPosts,
  acceptsLinkInserts,
  preferredRel,
}: {
  targetWebsiteId: string;
  websites: RequestWebsite[];
  acceptsGuestPosts: boolean;
  acceptsLinkInserts: boolean;
  preferredRel: "sponsored" | "nofollow" | "either";
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const defaultPlacement = acceptsGuestPosts ? "guest_post" : "link_insert";
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RequestValues>({
    resolver: zodResolver(createRequestSchema),
    defaultValues: {
      requesterWebsiteId: websites[0]?.id ?? "",
      targetWebsiteId,
      targetPageUrl: "",
      anchorText: "",
      relValue: preferredRel === "nofollow" ? "nofollow" : "sponsored",
      placementType: defaultPlacement,
      message: "",
      returnPageUrl: "",
      returnAnchorText: "",
    },
  });

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        setFormError(null);
        const result = await createRequestAction(values);
        if (result?.error) setFormError(result.error);
      })}
    >
      <input type="hidden" {...register("targetWebsiteId")} />
      <Field
        id="requesterWebsiteId"
        label="Your website"
        hint="The approved site that will receive their link, and host your return link."
        error={errors.requesterWebsiteId?.message}
      >
        <Select id="requesterWebsiteId" {...register("requesterWebsiteId")}>
          {websites.map((website) => (
            <option key={website.id} value={website.id}>
              {website.name} ({website.domain})
            </option>
          ))}
        </Select>
      </Field>
      <Field
        id="placementType"
        label="Placement type"
        error={errors.placementType?.message}
      >
        <Select id="placementType" {...register("placementType")}>
          {acceptsGuestPosts ? (
            <option value="guest_post">Guest post</option>
          ) : null}
          {acceptsLinkInserts ? (
            <option value="link_insert">Link insert</option>
          ) : null}
        </Select>
      </Field>
      <Field
        id="targetPageUrl"
        label="Target page"
        hint="The page on this website where you want the link."
        error={errors.targetPageUrl?.message}
      >
        <Input
          id="targetPageUrl"
          placeholder="https://example.com/page"
          {...register("targetPageUrl")}
        />
      </Field>
      <Field
        id="anchorText"
        label="Anchor text"
        hint="The visible words that will point to your page."
        error={errors.anchorText?.message}
      >
        <Input id="anchorText" {...register("anchorText")} />
      </Field>
      <Field
        id="relValue"
        label="Rel value"
        hint="sponsored marks an arranged placement. nofollow asks search engines not to pass ranking credit."
        error={errors.relValue?.message}
      >
        <Select id="relValue" {...register("relValue")}>
          <option value="sponsored">sponsored</option>
          <option value="nofollow">nofollow</option>
        </Select>
      </Field>
      <Field
        id="returnPageUrl"
        label="Your return page"
        hint="The page on your website where you will place their link."
        error={errors.returnPageUrl?.message}
      >
        <Input
          id="returnPageUrl"
          placeholder="https://yoursite.com/page"
          {...register("returnPageUrl")}
        />
      </Field>
      <Field
        id="returnAnchorText"
        label="Return anchor text"
        hint="The visible words that will point to their website."
        error={errors.returnAnchorText?.message}
      >
        <Input id="returnAnchorText" {...register("returnAnchorText")} />
      </Field>
      <Field
        id="message"
        label="Message"
        hint="Optional note for the other website owner."
        error={errors.message?.message}
      >
        <Textarea id="message" {...register("message")} />
      </Field>
      {formError ? (
        <p className="text-sm text-error" role="alert">
          {formError}
        </p>
      ) : null}
      <Button type="submit" disabled={isSubmitting}>
        Send request
      </Button>
    </form>
  );
}
