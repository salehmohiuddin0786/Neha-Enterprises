"use client";

import { useState } from "react";
import { AccountShell } from "@/components/account/AccountShell";
import { SUPPORTED_LANGUAGES } from "@/lib/accountConstants";
import { useStore } from "@/hooks/useStore";

export function ProfileClient() {
  const { demoSession, updateDemoProfile } = useStore();
  const profile = demoSession?.profile;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    displayName: profile?.displayName || "",
    mobile: profile?.mobile || "",
    email: profile?.email || "",
    preferredLanguage: profile?.preferredLanguage || "en-IN",
  });

  const handleEdit = () => {
    setDraft({
      displayName: profile?.displayName || "",
      mobile: profile?.mobile || "",
      email: profile?.email || "",
      preferredLanguage: profile?.preferredLanguage || "en-IN",
    });
    setEditing(true);
  };

  return (
    <AccountShell
      title="Customer Profile"
      subtitle="Synthetic profile preview. Email and mobile remain unverified without backend verification."
    >
      <section className="rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-5">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="w-16 h-16 rounded-full bg-deep-charcoal text-tertiary font-display text-headline-md flex items-center justify-center shrink-0">
            {profile?.initials || "D"}
          </div>
          <div>
            <p className="font-headline text-headline-md">{profile?.displayName}</p>
            <p className="text-xs text-muted-text">Avatar upload requires backend media storage (preview only).</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">
          <div>
            <label htmlFor="prof-name" className="font-label text-label-sm block mb-1">Full Name</label>
            <input
              id="prof-name"
              type="text"
              disabled={!editing}
              value={editing ? draft.displayName : profile?.displayName || ""}
              onChange={(e) => setDraft((p) => ({ ...p, displayName: e.target.value }))}
              className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 disabled:bg-surface-container"
            />
          </div>
          <div>
            <label htmlFor="prof-lang" className="font-label text-label-sm block mb-1">Preferred Language</label>
            <select
              id="prof-lang"
              disabled={!editing}
              value={editing ? draft.preferredLanguage : profile?.preferredLanguage || "en-IN"}
              onChange={(e) => setDraft((p) => ({ ...p, preferredLanguage: e.target.value }))}
              className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 disabled:bg-surface-container"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="prof-mobile" className="font-label text-label-sm">Mobile Number</label>
              <span className="px-2 py-0.5 rounded-full bg-warm-cream text-[11px] font-label">Unverified (demo)</span>
            </div>
            <input
              id="prof-mobile"
              type="tel"
              disabled={!editing}
              value={editing ? draft.mobile : profile?.mobile || ""}
              onChange={(e) => setDraft((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))}
              className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 disabled:bg-surface-container"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="prof-email" className="font-label text-label-sm">Email Address</label>
              <span className="px-2 py-0.5 rounded-full bg-warm-cream text-[11px] font-label">Unverified (demo)</span>
            </div>
            <input
              id="prof-email"
              type="email"
              disabled={!editing}
              value={editing ? draft.email : profile?.email || ""}
              onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
              className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 disabled:bg-surface-container"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2">
          {!editing ? (
            <button type="button" onClick={handleEdit} className="px-6 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm">
              Edit Profile
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  updateDemoProfile(draft);
                  setEditing(false);
                }}
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-6 py-2.5 rounded-full border border-outline-variant font-label text-label-sm"
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </section>
    </AccountShell>
  );
}
