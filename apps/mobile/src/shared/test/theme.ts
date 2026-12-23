import { Uniwind } from "uniwind";

/**
 * A value for every semantic role the app reads.
 *
 * `useThemeColor` throws for a role this table misses, so a role the app starts
 * reading has to be added here too.
 *
 * These are stand-ins, not the product palette. The real values live in
 * `global.css`, which Jest never loads; what tests need is that every role
 * resolves to something a renderer accepts, and that roles meant to contrast do.
 */
export const testThemeVariables = {
  "--color-accent": "#4285f4",
  "--color-accent-foreground": "#ffffff",
  "--color-accent-hover": "#3277e6",
  "--color-accent-soft-foreground": "#1d4ed8",
  "--color-background": "#f4f4f6",
  "--color-border": "#d4d4d8",
  "--color-danger": "#dc2626",
  "--color-danger-foreground": "#ffffff",
  "--color-danger-hover": "#b91c1c",
  "--color-danger-soft-foreground": "#b91c1c",
  "--color-danger-soft-hover": "#fee2e2",
  "--color-default-foreground": "#111114",
  "--color-default-hover": "#e5e7eb",
  "--color-foreground": "#111114",
  "--color-link": "#2563eb",
  "--color-muted": "#6b7280",
  "--color-success": "#16a34a",
  "--color-success-foreground": "#ffffff",
  "--color-surface": "#ffffff",
  "--color-surface-foreground": "#111114",
  "--color-warning": "#ca8a04",
};

/**
 * Put the theme in front of every test, not only the ones that render through
 * `renderWithProviders`.
 *
 * `renderRouter` from `expo-router/testing-library` draws the real screens
 * without that helper, and those screens read the same roles. Leaving the
 * variables to the helper left every colour in a routing test unresolved.
 */
export function applyTestTheme() {
  Uniwind.updateCSSVariables("light", testThemeVariables);
  Uniwind.updateCSSVariables("dark", testThemeVariables);
}
