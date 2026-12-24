"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteCategoryButton({ categoryId, disabled }: { categoryId: string; disabled: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm("Remove this category?")) return;
    setLoading(true);
    await fetch(`/api/admin/categories/${categoryId}`, { method: "DELETE" });
    setLoading(false);
    router.refresh();
  }

  if (disabled) {
    return <span className="text-xs text-ink-300" title="Move or remove its listings first">In use</span>;
  }

  return (
    <button onClick={handleDelete} disabled={loading} className="text-xs text-ink-400 hover:text-red-600">
      {loading ? "…" : "Remove"}
    </button>
  );
}
