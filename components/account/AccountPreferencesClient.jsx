"use client";

import { AccountShell } from "@/components/account/AccountShell";
import { SUPPORTED_LANGUAGES } from "@/lib/accountConstants";
import { useStore } from "@/hooks/useStore";

export function AccountPreferencesClient() {
  const { accountPreferences, updateAccountPreferences } = useStore();
  const toggle = (key) => updateAccountPreferences({ [key]: !accountPreferences[key] });

  return (
    <AccountShell title="Preferences" subtitle="Promotional consent is strictly OFF by default. Essential transactional settings are separated clearly.">
      <section className="rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm">Transactional Notifications</h2>
        <div className="flex flex-col gap-2.5 text-body-sm">
          {[
            { key: "orderUpdates", label: "Order updates (essential transactional)" },
            { key: "emailTransactional", label: "Email updates (preview)" },
            { key: "smsTransactional", label: "SMS updates (preview)" },
            { key: "whatsappTransactional", label: "WhatsApp updates (preview)" },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between gap-3 cursor-pointer p-3 rounded-DEFAULT bg-surface-container">
              <span>{item.label}</span>
              <input type="checkbox" checked={Boolean(accountPreferences[item.key])} onChange={() => toggle(item.key)} className="rounded text-primary focus:ring-primary" />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-warm-cream border border-outline-variant p-6 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm">Optional Promotional Consent (Off by Default)</h2>
        <div className="flex flex-col gap-2.5 text-body-sm">
          {[
            { key: "promotionalEmail", label: "Promotional emails" },
            { key: "promotionalSms", label: "Promotional SMS" },
            { key: "promotionalWhatsapp", label: "Promotional WhatsApp messages" },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between gap-3 cursor-pointer p-3 rounded-DEFAULT bg-surface">
              <span>{item.label}</span>
              <input type="checkbox" checked={Boolean(accountPreferences[item.key])} onChange={() => toggle(item.key)} className="rounded text-primary focus:ring-primary" />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-surface border border-outline-variant p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">
        <div>
          <label htmlFor="pref-lang" className="font-label text-xs block mb-1">Preferred Language</label>
          <select id="pref-lang" value={accountPreferences.preferredLanguage} onChange={(e) => updateAccountPreferences({ preferredLanguage: e.target.value })} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2">
            {SUPPORTED_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="pref-motion" className="font-label text-xs block mb-1">Reduced Motion Preference</label>
          <select id="pref-motion" value={accountPreferences.reducedMotion} onChange={(e) => updateAccountPreferences({ reducedMotion: e.target.value })} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2">
            <option value="system">Follow system setting</option>
            <option value="reduce">Prefer reduced motion</option>
            <option value="no-preference">Standard animations</option>
          </select>
        </div>
      </section>
    </AccountShell>
  );
}
