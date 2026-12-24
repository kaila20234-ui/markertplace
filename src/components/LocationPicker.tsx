"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { NIGERIAN_STATES } from "@/lib/nigerian-states";

export default function LocationPicker({ currentLocation }: { currentLocation: string | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  async function setLocation(location: string | null) {
    setSaving(true);
    await fetch("/api/location", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ location })
    });
    setSaving(false);
    setEditing(false);
    router.refresh();
  }

  if (currentLocation && !editing) {
    return (
      <p className="text-xs text-brass-300">
        Showing listings near <span className="font-medium">{currentLocation}</span> ·{" "}
        <button onClick={() => setEditing(true)} className="underline">
          Change
        </button>
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-xs text-brass-300">Set your location:</p>
      <select
        disabled={saving}
        defaultValue=""
        onChange={(e) => e.target.value && setLocation(e.target.value)}
        className="text-xs rounded-full px-3 py-1 text-ink-900"
      >
        <option value="" disabled>
          Choose a state
        </option>
        {NIGERIAN_STATES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      {currentLocation && (
        <button onClick={() => setLocation(null)} className="text-xs text-brass-300 underline">
          Clear
        </button>
      )}
    </div>
  );
}
