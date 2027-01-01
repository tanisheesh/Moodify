import { Input } from "@/components/ui/input";
import { LANGUAGE_OPTIONS } from "@/config/studio";
import { cn } from "@/lib/utils";

interface LanguagePickerProps {
  value: string;
  isCustom: boolean;
  onChange: (language: string, isCustom: boolean) => void;
}

export function LanguagePicker({
  value,
  isCustom,
  onChange,
}: LanguagePickerProps) {
  const options = [
    ...LANGUAGE_OPTIONS.map((language) => ({
      label: language,
      isActive: !isCustom && value === language,
      select: () => onChange(language, false),
    })),
    {
      label: "Other...",
      isActive: isCustom,
      select: () => onChange("", true),
    },
  ];

  return (
    <fieldset className="border-t border-white/[0.06] pt-3">
      <legend className="sr-only">Preferred language</legend>
      <div
        className="mb-2.5 flex items-center justify-between font-mono text-xs text-zinc-400"
        aria-hidden="true"
      >
        <span className="uppercase tracking-wider">Preferred Language</span>
        <span>{value || "None"}</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {options.map(({ label, isActive, select }) => (
          <button
            key={label}
            type="button"
            aria-pressed={isActive}
            onClick={select}
            className={cn(
              "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3",
              isActive
                ? "border-primary bg-primary text-primary-foreground"
                : "border-white/[0.07] bg-zinc-950/60 text-zinc-300 hover:border-white/20 hover:text-zinc-100",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {isCustom && (
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value, true)}
          aria-label="Custom language"
          placeholder="Enter language (e.g., Tamil, French, Bengali, Marathi)..."
          maxLength={40}
          required
          className="mt-2.5 h-9 border-white/[0.1] bg-zinc-950/90 text-sm text-zinc-100"
        />
      )}
    </fieldset>
  );
}
