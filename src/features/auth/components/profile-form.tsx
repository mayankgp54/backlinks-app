"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { updateProfileAction } from "@/features/auth/actions";
import { profileSchema } from "@/features/auth/validators";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type ProfileValues = z.infer<typeof profileSchema>;

export function ProfileForm({
  displayName,
  bio,
}: {
  displayName: string;
  bio: string;
}) {
  const { toast } = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName, bio },
  });

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        setFormError(null);
        const result = await updateProfileAction(values);
        if (result.error) {
          setFormError(result.error);
          return;
        }
        toast({
          tone: "success",
          title: "Profile updated",
        });
      })}
    >
      <Field id="displayName" label="Name" error={errors.displayName?.message}>
        <Input id="displayName" {...register("displayName")} />
      </Field>
      <Field id="bio" label="Bio" error={errors.bio?.message}>
        <Textarea id="bio" {...register("bio")} />
      </Field>
      {formError ? (
        <p className="text-sm text-error" role="alert">
          {formError}
        </p>
      ) : null}
      <Button type="submit" disabled={isSubmitting}>
        Save profile
      </Button>
    </form>
  );
}
