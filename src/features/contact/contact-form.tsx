"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name."),
  email: z.email("Enter a valid email address."),
  topic: z.string().trim().min(3, "Enter a topic."),
  message: z.string().trim().min(20, "Enter at least 20 characters."),
});

type ContactValues = z.infer<typeof contactSchema>;

export function ContactForm() {
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      topic: "",
      message: "",
    },
  });

  const onSubmit = handleSubmit(() => {
    toast({
      tone: "warning",
      title: "Message not sent",
      description:
        "Contact delivery is not configured yet. Your details were checked, but no email was sent.",
    });
  });

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      <Field id="name" label="Name" error={errors.name?.message}>
        <Input
          id="name"
          autoComplete="name"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "name-error" : undefined}
          {...register("name")}
        />
      </Field>
      <Field id="email" label="Email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
      </Field>
      <Field id="topic" label="Topic" error={errors.topic?.message}>
        <Input
          id="topic"
          aria-invalid={Boolean(errors.topic)}
          aria-describedby={errors.topic ? "topic-error" : undefined}
          {...register("topic")}
        />
      </Field>
      <Field
        id="message"
        label="Message"
        hint="Include the website URL and any request details you have."
        error={errors.message?.message}
      >
        <Textarea
          id="message"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={
            errors.message ? "message-error" : "message-hint"
          }
          {...register("message")}
        />
      </Field>
      <Button type="submit" disabled={isSubmitting}>
        Validate message
      </Button>
    </form>
  );
}
