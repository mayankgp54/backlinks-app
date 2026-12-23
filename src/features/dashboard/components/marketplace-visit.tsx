"use client";

import { useEffect } from "react";

import { saveOnboardingAction } from "@/features/preferences/actions";

export function MarketplaceVisitTracker() {
  useEffect(() => {
    void saveOnboardingAction({ visitedMarketplace: true });
  }, []);

  return null;
}
