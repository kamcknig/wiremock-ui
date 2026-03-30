import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ComboInputProps {
  value?: string;
  onChange?: (value: string) => void;
  options: string[];
  placeholder?: string;
  className?: string;
}

/**
 * Text input with a dropdown of preset suggestions.
 * Shows all options on focus, filters as the user types,
 * and always allows free-form custom input.
 */
export function ComboInput({ value = "", onChange, options, placeholder, className }: ComboInputProps) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  const filtered = typed
    ? options.filter((o) => o.toLowerCase().includes(typed.toLowerCase()))
    : options;

  return (
    <div className="relative">
      <Input
        value={value}
        placeholder={placeholder}
        className={cn("pr-8", className)}
        onChange={(e) => {
          setTyped(e.target.value);
          onChange?.(e.target.value);
        }}
        onFocus={() => { setTyped(""); setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 100)}
      />
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      {open && filtered.length > 0 && (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md">
          {filtered.map((option) => (
            <button
              key={option}
              type="button"
              className={cn(
                "w-full text-left px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground",
                value === option && "bg-accent text-accent-foreground"
              )}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange?.(option);
                setOpen(false);
              }}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
