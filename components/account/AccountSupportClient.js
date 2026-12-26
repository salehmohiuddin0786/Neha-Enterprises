"use client";

import { useState } from "react";
import { AccountShell } from "@/components/account/AccountShell";
import { SUPPORT_CATEGORIES } from "@/lib/accountConstants";
import { filterOrdersForAccount, validateSupportTicketInput } from "@/services/accountDataService";
import { useStore } from "@/hooks/useStore";

export function AccountSupportClient() {
  const { demoSession, demoOrders, accountSupportTickets, createSupportTicket } = useStore();
  const orders = filterOrdersForAccount(demoOrders, { accountId: demoSession?.accountId });
  const [form, setForm] = useState({ category: SUPPORT_CATEGORIES[0], orderRef: "", subject: "", description: "", attachmentName: "" });
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = validateSupportTicketInput(form);
    setErrors(res.errors);
    if (!res.valid) return;
    createSupportTicket(form);
    setForm({ category: SUPPORT_CATEGORIES[0], orderRef: "", subject: "", description: "", attachmentName: "" });
  };

  return (
    <AccountShell title="Customer Support Requests" subtitle="Local preview only — no ticket is transmitted and no replies are fabricated.">
      <form onSubmit={handleSubmit} className="rounded-xl bg-surface border border-outline-variant p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">
        <div>
          <label className="font-label text-xs block mb-1">Category *</label>
          <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2">
            {SUPPORT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="font-label text-xs block mb-1">Related Order (Optional)</label>
          <select value={form.orderRef} onChange={(e) => setForm((p) => ({ ...p, orderRef: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono">
            <option value="">None</option>
            {orders.map((o) => <option key={o.reference} value={o.reference}>{o.reference}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="font-label text-xs block mb-1">Subject *</label>
          <input type="text" value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2" />
          {errors.subject && <p className="text-xs text-error mt-1">{errors.subject}</p>}
        </div>
        <div className="sm:col-span-2">
          <label className="font-label text-xs block mb-1">Description *</label>
          <textarea rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2" />
          {errors.description && <p className="text-xs text-error mt-1">{errors.description}</p>}
        </div>
        <div className="sm:col-span-2">
          <label className="font-label text-xs block mb-1">Optional Attachment (Local Filename Preview — Never Uploaded)</label>
          <input type="file" onChange={(e) => setForm((p) => ({ ...p, attachmentName: e.target.files?.[0]?.name || "" }))} className="text-xs" />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-sm">Record Support Request Preview</button>
        </div>
      </form>

      <section className="rounded-xl bg-surface border border-outline-variant p-6">
        <h2 className="font-headline text-headline-sm mb-3">Ticket History ({accountSupportTickets.length})</h2>
        {accountSupportTickets.length === 0 ? (
          <p className="text-xs text-muted-text">No local support preview tickets yet.</p>
        ) : (
          <ul className="flex flex-col gap-2.5 text-body-sm">
            {accountSupportTickets.map((t) => (
              <li key={t.id} className="rounded-DEFAULT bg-surface-container border border-outline-variant p-3.5">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-mono font-label text-xs">{t.id} · {t.category}</span>
                  <span className="text-xs text-muted-text">{t.status}</span>
                </div>
                <p className="font-headline text-label-lg mt-1">{t.subject}</p>
                <p className="text-xs text-muted-text mt-0.5">{t.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AccountShell>
  );
}
