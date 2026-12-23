"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Heart } from "lucide-react";

import { toggleFavoriteAction } from "@/features/matching/actions";
import { Button } from "@/components/ui/button";

export function FavoriteButton({
  websiteId,
  favorite,
}: {
  websiteId: string;
  favorite: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await toggleFavoriteAction(websiteId);
        setPending(false);
        router.refresh();
      }}
    >
      <Heart
        className={`h-4 w-4 ${favorite ? "fill-current text-error" : ""}`}
        aria-hidden="true"
      />
      {favorite ? "Saved" : "Favorite"}
    </Button>
  );
}
