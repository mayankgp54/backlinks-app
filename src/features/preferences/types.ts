export type ThemePreference = "light" | "dark" | "system";
export type MarketplaceView = "grid" | "list";

export type OnboardingState = {
  visitedMarketplace?: boolean;
  dismissed?: boolean;
};

export type UserPreferences = {
  user_id: string;
  theme: ThemePreference;
  sidebar_collapsed: boolean;
  marketplace_view: MarketplaceView;
  table_columns: Record<string, string[]>;
  onboarding: OnboardingState;
};

export const defaultPreferences = {
  theme: "system" as ThemePreference,
  sidebar_collapsed: false,
  marketplace_view: "grid" as MarketplaceView,
  table_columns: {} as Record<string, string[]>,
  onboarding: {} as OnboardingState,
};
