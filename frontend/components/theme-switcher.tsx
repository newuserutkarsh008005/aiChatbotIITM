"use client";

import { useTheme } from "next-themes";
import { LaptopMinimal, Moon, Sun, SunMoon } from "lucide-react";

const themeOptions = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: LaptopMinimal },
] as const;

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();

  return (
    <label className={`theme-switcher${compact ? " is-compact" : ""}`}>
      <SunMoon aria-hidden="true" size={16} />
      <span className={compact ? "sr-only" : "theme-switcher-label"}>Theme</span>
      <select
        aria-label="Color theme"
        value={theme ?? "system"}
        onChange={(event) => setTheme(event.target.value)}
        className="theme-select"
      >
        {themeOptions.map((option) => (
          <option value={option.value} key={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}
