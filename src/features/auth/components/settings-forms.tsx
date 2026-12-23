"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import {
  changePasswordAction,
  signOutAction,
  updateSettingsAction,
} from "@/features/auth/actions";
import {
  changePasswordSchema,
  settingsSchema,
} from "@/features/auth/validators";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type SettingsValues = z.infer<typeof settingsSchema>;
type PasswordValues = z.infer<typeof changePasswordSchema>;

export function SettingsForm({
  displayName,
  emailNotifications,
}: {
  displayName: string;
  emailNotifications: boolean;
}) {
  const { toast } = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { displayName, emailNotifications },
  });

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        setFormError(null);
        const result = await updateSettingsAction(values);
        if (result.error) {
          setFormError(result.error);
          return;
        }
        toast({ tone: "success", title: "Settings saved" });
      })}
    >
      <Field id="displayName" label="Name" error={errors.displayName?.message}>
        <Input id="displayName" {...register("displayName")} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...register("emailNotifications")} />
        Email notifications
      </label>
      {formError ? (
        <p className="text-sm text-error" role="alert">
          {formError}
        </p>
      ) : null}
      <Button type="submit" disabled={isSubmitting}>
        Save settings
      </Button>
    </form>
  );
}

export function ChangePasswordForm() {
  const { toast } = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        setFormError(null);
        const result = await changePasswordAction(values);
        if (result.error) {
          setFormError(result.error);
          return;
        }
        reset();
        toast({ tone: "success", title: "Password updated" });
      })}
    >
      <Field
        id="password"
        label="New password"
        hint="Use at least 8 characters, including a letter and a number."
        error={errors.password?.message}
      >
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          {...register("password")}
        />
      </Field>
      <Field
        id="confirmPassword"
        label="Confirm password"
        error={errors.confirmPassword?.message}
      >
        <Input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          {...register("confirmPassword")}
        />
      </Field>
      {formError ? (
        <p className="text-sm text-error" role="alert">
          {formError}
        </p>
      ) : null}
      <Button type="submit" disabled={isSubmitting}>
        Update password
      </Button>
    </form>
  );
}

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <Button type="submit" variant="secondary">
        Sign out
      </Button>
    </form>
  );
}
