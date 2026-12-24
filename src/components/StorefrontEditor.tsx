"use client";

import { useEffect, useState } from "react";
import ImageUploader from "@/components/ImageUploader";
import VideoUploader from "@/components/VideoUploader";
import DomainVerificationPanel from "@/components/DomainVerificationPanel";
import { StorefrontFeatures } from "@/lib/storefront-tier";

type Settings = {
  storeBannerUrl: string | null;
  storeBannerVideoUrl: string | null;
  accentColor: string | null;
  storyText: string | null;
  storyImageUrl: string | null;
  customHandle: string | null;
  layoutStyle: string;
  announcementText: string | null;
  announcementActive: boolean;
  customDomain: string | null;
  customDomainVerified: boolean;
  customDomainVerificationToken: string | null;
  features: StorefrontFeatures;
};

function LockedOverlay({ requiredPlan }: { requiredPlan: string }) {
  return (
    <div className="absolute inset-0 bg-surface/80 backdrop-blur-[1px] rounded-xl flex flex-col items-center justify-center gap-2 z-10">
      <span className="badge-brass">Requires {requiredPlan}</span>
      <a href="/dashboard/seller/subscription" className="text-xs text-ink-600 underline">
        Upgrade to unlock
      </a>
    </div>
  );
}

export default function StorefrontEditor() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/seller/storefront")
      .then((res) => res.json())
      .then(setSettings);
  }, []);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function handleSave() {
    if (!settings) return;
    setStatus("saving");
    setErrorMsg(null);
    const { features, ...payload } = settings;
    const res = await fetch("/api/seller/storefront", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const data = await res.json();
      setErrorMsg(data.error ?? "Couldn't save your changes.");
      setStatus("error");
      return;
    }
    setStatus("saved");
    setTimeout(() => setStatus("idle"), 2000);
  }

  if (!settings) return <p className="text-sm text-ink-400">Loading…</p>;
  const f = settings.features;

  return (
    <div className="space-y-6 max-w-xl">
      <div className="relative card p-5">
        {!f.customBanner && <LockedOverlay requiredPlan="Basic" />}
        <h2 className="font-display text-base text-ink-900 mb-3">Banner &amp; branding</h2>

        <label className="label">Cover image</label>
        <ImageUploader
          urls={settings.storeBannerUrl ? [settings.storeBannerUrl] : []}
          onChange={(urls) => update("storeBannerUrl", urls[urls.length - 1] ?? null)}
        />

        {f.videoBanner ? (
          <div className="mt-3">
            <label className="label">Or a short video banner instead</label>
            <VideoUploader url={settings.storeBannerVideoUrl} onChange={(url) => update("storeBannerVideoUrl", url)} />
          </div>
        ) : (
          <p className="text-xs text-ink-400 mt-3">Video banners require the Pro plan.</p>
        )}

        <label className="label mt-3">Accent color</label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={settings.accentColor ?? "#c89b3c"}
            onChange={(e) => update("accentColor", e.target.value)}
            className="h-9 w-14 rounded border border-ink-200"
          />
          <span className="text-xs text-ink-400">Tints your storefront's buttons and badges</span>
        </div>
      </div>

      <div className="relative card p-5">
        {!f.storySection && <LockedOverlay requiredPlan="Basic" />}
        <h2 className="font-display text-base text-ink-900 mb-3">Your story</h2>
        <label className="label">Photo</label>
        <ImageUploader
          urls={settings.storyImageUrl ? [settings.storyImageUrl] : []}
          onChange={(urls) => update("storyImageUrl", urls[urls.length - 1] ?? null)}
        />
        <label className="label mt-3">About your store</label>
        <textarea
          className="input"
          rows={4}
          maxLength={600}
          value={settings.storyText ?? ""}
          onChange={(e) => update("storyText", e.target.value)}
          placeholder="Tell buyers who you are and what makes your store worth trusting."
        />
      </div>

      <div className="relative card p-5">
        {!f.customHandle && <LockedOverlay requiredPlan="Pro" />}
        <h2 className="font-display text-base text-ink-900 mb-3">Custom store URL</h2>
        <div className="flex items-center gap-1 text-sm">
          <span className="text-ink-400">marketplace.com/store/</span>
          <input
            className="input flex-1"
            value={settings.customHandle ?? ""}
            onChange={(e) => update("customHandle", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
            placeholder="your-store-name"
          />
        </div>
      </div>

      <div className="relative card p-5">
        {!f.customBanner && <LockedOverlay requiredPlan="Basic" />}
        <h2 className="font-display text-base text-ink-900 mb-3">Layout</h2>
        <div className="flex gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              checked={settings.layoutStyle === "grid"}
              onChange={() => update("layoutStyle", "grid")}
            />
            Grid
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              checked={settings.layoutStyle === "magazine"}
              onChange={() => update("layoutStyle", "magazine")}
            />
            Magazine (featured + grid)
          </label>
        </div>
      </div>

      <div className="relative card p-5">
        {!f.announcementBanner && <LockedOverlay requiredPlan="Pro" />}
        <h2 className="font-display text-base text-ink-900 mb-3">Announcement banner</h2>
        <label className="flex items-center gap-2 text-sm mb-2">
          <input
            type="checkbox"
            checked={settings.announcementActive}
            onChange={(e) => update("announcementActive", e.target.checked)}
          />
          Show a banner at the top of my storefront
        </label>
        <input
          className="input"
          maxLength={140}
          value={settings.announcementText ?? ""}
          onChange={(e) => update("announcementText", e.target.value)}
          placeholder="e.g. Free delivery this week only"
        />
      </div>

      <div className="relative card p-5">
        {!f.customDomain && <LockedOverlay requiredPlan="Premium" />}
        <h2 className="font-display text-base text-ink-900 mb-3">Custom domain</h2>
        <input
          className="input mb-3"
          value={settings.customDomain ?? ""}
          onChange={(e) => update("customDomain", e.target.value)}
          placeholder="www.yourbrand.com"
        />
        <DomainVerificationPanel
          domain={settings.customDomain}
          verified={settings.customDomainVerified}
          token={settings.customDomainVerificationToken}
          onVerified={() => update("customDomainVerified", true)}
        />
      </div>

      {errorMsg && <p className="text-sm text-red-600">{errorMsg}</p>}

      <button onClick={handleSave} disabled={status === "saving"} className="btn-accent w-full">
        {status === "saving" ? "Saving…" : status === "saved" ? "Saved ✓" : "Save changes"}
      </button>
    </div>
  );
}
