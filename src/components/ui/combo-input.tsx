import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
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
 * Text input with a dropdown of preset suggestions rendered via a portal.
 * Portaling the dropdown to document.body ensures it escapes overflow and
 * transform contexts (e.g. animated dialogs), preventing scroll hijacking.
 * Shows all options on focus, filters as the user types,
 * and always allows free-form custom input.
 */
export function ComboInput({ value = "", onChange, options, placeholder, className }: ComboInputProps) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [rect, setRect] = useState<DOMRect | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const filtered = typed
    ? options.filter((o) => o.toLowerCase().includes(typed.toLowerCase()))
    : options;

  const updateRect = () => {
    if (wrapperRef.current) setRect(wrapperRef.current.getBoundingClientRect());
  };

  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", updateRect, true);
    window.addEventListener("resize", updateRect);
    return () => {
      window.removeEventListener("scroll", updateRect, true);
      window.removeEventListener("resize", updateRect);
    };
  }, [open]);

  const dropdown = open && filtered.length > 0 && rect ? createPortal(
    <div
      style={{ position: "fixed", top: rect.bottom + 4, left: rect.left, width: rect.width, zIndex: 9999 }}
      className="rounded-md border bg-popover shadow-md max-h-48 overflow-y-auto"
    >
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
    </div>,
    document.body
  ) : null;

  return (
    <div ref={wrapperRef} className="relative">
      <Input
        value={value}
        placeholder={placeholder}
        className={cn("pr-8", className)}
        onChange={(e) => {
          setTyped(e.target.value);
          onChange?.(e.target.value);
        }}
        onFocus={() => { setTyped(""); updateRect(); setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 100)}
      />
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      {dropdown}
    </div>
  );
}
