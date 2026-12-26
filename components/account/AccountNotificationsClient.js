"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { NOTIFICATION_CATEGORIES } from "@/lib/accountConstants";
import { useStore } from "@/hooks/useStore";

export function AccountNotificationsClient() {
  const { accountNotifications, markNotificationRead, markAllNotificationsRead, clearNotifications } = useStore();
  const [cat, setCat] = useState("all");

  const filtered = accountNotifications.filter((n) => (cat === "all" ? true : n.category === cat));

  return (
    <AccountShell
      title="Notifications"
      subtitle="Generated strictly from actual local demo actions — no fabricated shipping updates or external delivery claims."
    >
      <div className="rounded-xl bg-surface border border-outline-variant p-4 flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {NOTIFICATION_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`px-3 py-1 rounded-full font-label text-xs border ${cat === c.id ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal" : "border-outline-variant text-muted-text"}`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-label">
          <Link href="/account/preferences" className="underline text-on-surface">Notification Preferences →</Link>
          {accountNotifications.length > 0 && (
            <div className="flex gap-2">
              <button type="button" onClick={markAllNotificationsRead} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-outline-variant">
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
              <button type="button" onClick={clearNotifications} className="px-3 py-1.5 rounded-full border border-error text-error">
                Clear all
              </button>
            </div>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10 text-center">
          <Bell className="w-9 h-9 mx-auto text-muted-text mb-2" />
          <p className="font-headline text-headline-sm">No notifications yet</p>
          <p className="text-xs text-muted-text mt-1">Place a demo order or record a support preview ticket to see local notifications appear.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {filtered.map((n) => (
            <li
              key={n.id}
              className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                n.read ? "bg-surface border-outline-variant" : "bg-warm-cream border-primary/50"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="font-headline text-label-lg">{n.title}</p>
                <p className="text-xs text-muted-text mt-0.5">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.href && (
                  <Link href={n.href} className="text-xs font-label underline">View</Link>
                )}
                {!n.read && (
                  <button type="button" onClick={() => markNotificationRead(n.id)} className="px-3 py-1 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-xs">
                    Mark read
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
