import { useCSSVariable } from "uniwind";

/**
 * The colour roles read as values rather than through a class.
 *
 * The values are in `global.css`. This is only the list of names, for the few
 * consumers that take a colour and not a `className`: icons, the Markdown
 * renderer, the navigation theme.
 */
export type ThemeColor =
  | "accent"
  | "accent-foreground"
  | "accent-soft-foreground"
  | "background"
  | "border"
  | "danger"
  | "foreground"
  | "link"
  | "muted"
  | "success-foreground"
  | "surface"
  | "surface-foreground";

/** Answers in the order asked, and again whenever the colour scheme changes. */
export function useThemeColors<const Names extends readonly ThemeColor[]>(
  names: Names
): { [Index in keyof Names]: string } {
  const values = useCSSVariable(names.map((name) => `--color-${name}`));

  return values.map((value, index) => {
    if (value === undefined) {
      throw new Error(`global.css does not define --color-${names[index]}`);
    }

    return String(value);
  }) as { [Index in keyof Names]: string };
}

export function useThemeColor(name: ThemeColor): string {
  const [color] = useThemeColors([name]);

  return color;
}
