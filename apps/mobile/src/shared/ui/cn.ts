import { twMerge } from "tailwind-merge";

/**
 * Joins class names and lets a later utility win over an earlier one, so a
 * caller's `className` can override a component's own.
 */
export function cn(...classNames: (string | false | null | undefined)[]) {
  return twMerge(classNames);
}
