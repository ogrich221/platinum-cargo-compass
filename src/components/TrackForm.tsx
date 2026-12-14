import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";

export function TrackForm({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  const navigate = useNavigate();
  const go = (n: string) => navigate({ to: "/track", search: { n } });
  return (
    <div>
      <form
        onSubmit={(e) => { e.preventDefault(); if (value.trim()) go(value.trim()); }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <input
          aria-label="Tracking number"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter tracking number (e.g. CPC-EXP-2612-8492017)"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          className="h-12 min-w-0 flex-1 rounded-sm border border-input bg-card/70 px-4 font-mono text-foreground outline-hidden focus:ring-2 focus:ring-ring"
        />
        <button type="submit" className="inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/90">
          <Search className="h-4 w-4" /> Track Shipment
        </button>
      </form>

    </div>
  );
}
