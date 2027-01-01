import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";
import tailwindcssAnimate from "tailwindcss-animate";

const withForeground = (token: string) => ({
  DEFAULT: `hsl(var(--${token}))`,
  foreground: `hsl(var(--${token}-foreground))`,
});

export default {
  darkMode: ["class"],
  content: ["./src/components/**/*.{ts,tsx}", "./src/app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", ...defaultTheme.fontFamily.sans],
        mono: ["var(--font-geist-mono)", ...defaultTheme.fontFamily.mono],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: withForeground("card"),
        popover: withForeground("popover"),
        primary: {
          ...withForeground("primary"),
          soft: "hsl(var(--primary-soft))",
        },
        secondary: withForeground("secondary"),
        muted: withForeground("muted"),
        accent: withForeground("accent"),
        destructive: withForeground("destructive"),
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;
