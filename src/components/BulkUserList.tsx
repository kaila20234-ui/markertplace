"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import SuspendUserButton from "@/components/SuspendUserButton";

type UserRow = {
  id: string;
  name: string;
  email: string;
  isVerified: boolean;
  isSuspended: boolean;
  createdAt: string;
};

function formatUserDate(value: string) {
  const date = new Date(value);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getUTCFullYear()}`;
}

export default function BulkUserList({ users }: { users: UserRow[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function bulkSuspend(suspend: boolean) {
    setLoading(true);
    await fetch("/api/admin/users/bulk-suspend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userIds: Array.from(selected), suspend })
    });
    setLoading(false);
    setSelected(new Set());
    router.refresh();
  }

  return (
    <div>
      {selected.size > 0 && (
        <div className="card p-3 mb-3 flex items-center justify-between bg-ink-50">
          <span className="text-sm text-ink-700">{selected.size} selected</span>
          <div className="flex gap-2">
            <button onClick={() => bulkSuspend(true)} disabled={loading} className="btn-ghost btn-sm">
              Suspend selected
            </button>
            <button onClick={() => bulkSuspend(false)} disabled={loading} className="btn-ghost btn-sm">
              Reinstate selected
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {users.map((user) => (
          <div key={user.id} className="card p-3.5 flex items-center gap-3">
            <input
              type="checkbox"
              checked={selected.has(user.id)}
              onChange={() => toggle(user.id)}
              className="h-4 w-4"
              aria-label={`Select ${user.name}`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-ink-800 flex items-center gap-1.5">
                {user.name}
                {user.isVerified && <span className="badge-verified">✓ Verified</span>}
                {user.isSuspended && <span className="badge-status-danger">Suspended</span>}
              </p>
              <p className="text-xs text-ink-400">{user.email}</p>
            </div>
            <span className="text-xs text-ink-400">{formatUserDate(user.createdAt)}</span>
            <SuspendUserButton userId={user.id} isSuspended={user.isSuspended} />
          </div>
        ))}
      </div>
    </div>
  );
}
