"use client";

import { useState } from "react";
import { AdminShell } from "./AdminShell";
import { DataTable } from "./DataTable";
import { FormSection, StatusBadge } from "./AdminPrimitives";
import { useAdmin } from "./AdminProvider";

export function AdminInventoryView({ mode = "hub" }) {
  const { stockBySku, stockMovements, locations, recordMovement, transferStock, settings } = useAdmin();
  const rows = Object.values(stockBySku);

  const [adjForm, setAdjForm] = useState({ sku: "NE-MOB-X1P", type: "adjustment_in", quantity: 2, locationId: locations[0].id, note: "" });
  const [trfForm, setTrfForm] = useState({ sku: "NE-MOB-X1P", fromLocationId: locations[0].id, toLocationId: locations[1].id, quantity: 1 });

  return (
    <AdminShell
      title={
        mode === "movements" ? "Stock Movement Ledger" :
        mode === "adjustments" ? "Stock Adjustments" :
        mode === "transfers" ? "Stock Transfers" :
        mode === "low-stock" ? "Low-Stock Alerts" :
        mode === "locations" ? "Locations & Warehouses" :
        "Inventory Hub"
      }
      subtitle="Single perpetual stock movement ledger — stock totals are always derived, never duplicated."
    >
      {(mode === "hub" || mode === "stock" || mode === "low-stock") && (
        <DataTable
          rows={mode === "low-stock" ? rows.filter((r) => r.available <= settings.lowStockThreshold) : rows}
          columns={[
            { key: "sku", label: "SKU", sortable: true, render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
            { key: "opening", label: "Opening", sortable: true },
            { key: "purchased", label: "Purchased" },
            { key: "sold", label: "Sold" },
            { key: "reserved", label: "Reserved" },
            { key: "onHand", label: "On Hand", sortable: true },
            { key: "available", label: "Available", sortable: true },
            {
              key: "status",
              label: "Alert",
              render: (r) => <StatusBadge status={r.available <= 0 ? "Error" : r.available <= settings.lowStockThreshold ? "Warning" : "Active"} />,
            },
          ]}
        />
      )}

      {mode === "adjustments" && (
        <FormSection title="Post Stock Adjustment (Audit Logged)">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              recordMovement({ ...adjForm, quantity: Number(adjForm.quantity), sourceRef: `ADJ-${Date.now()}` });
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-body-sm"
          >
            <input type="text" value={adjForm.sku} onChange={(e) => setAdjForm((p) => ({ ...p, sku: e.target.value }))} placeholder="SKU" className="rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
            <select value={adjForm.type} onChange={(e) => setAdjForm((p) => ({ ...p, type: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2">
              <option value="adjustment_in">Adjustment IN</option>
              <option value="adjustment_out">Adjustment OUT</option>
              <option value="damage">Damaged</option>
            </select>
            <input type="number" min={1} value={adjForm.quantity} onChange={(e) => setAdjForm((p) => ({ ...p, quantity: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
            <input type="text" value={adjForm.note} onChange={(e) => setAdjForm((p) => ({ ...p, note: e.target.value }))} placeholder="Reason / note" className="rounded-DEFAULT border border-outline-variant px-3 py-2 sm:col-span-2" />
            <button type="submit" className="py-2 rounded-full bg-primary text-on-primary font-label text-xs">Post Movement</button>
          </form>
        </FormSection>
      )}

      {mode === "transfers" && (
        <FormSection title="Balanced Inter-Location Transfer">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              transferStock({ ...trfForm, quantity: Number(trfForm.quantity), sourceRef: `TRF-${Date.now()}` });
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-body-sm"
          >
            <input type="text" value={trfForm.sku} onChange={(e) => setTrfForm((p) => ({ ...p, sku: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
            <select value={trfForm.fromLocationId} onChange={(e) => setTrfForm((p) => ({ ...p, fromLocationId: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2">
              {locations.map((l) => <option key={l.id} value={l.id}>From: {l.name}</option>)}
            </select>
            <select value={trfForm.toLocationId} onChange={(e) => setTrfForm((p) => ({ ...p, toLocationId: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2">
              {locations.map((l) => <option key={l.id} value={l.id}>To: {l.name}</option>)}
            </select>
            <button type="submit" className="py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-xs">Post Balanced Transfer</button>
          </form>
        </FormSection>
      )}

      {mode === "locations" && (
        <DataTable
          rows={locations}
          columns={[
            { key: "name", label: "Location Name", sortable: true },
            { key: "type", label: "Type" },
            { key: "address", label: "Address (Placeholder)" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      )}

      {(mode === "movements" || mode === "hub") && (
        <FormSection title="Recent Movement Entries">
          <DataTable
            rows={stockMovements}
            pageSize={8}
            columns={[
              { key: "id", label: "Entry ID", render: (r) => <span className="font-mono text-xs">{r.id}</span> },
              { key: "sku", label: "SKU", render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
              { key: "type", label: "Type", render: (r) => <StatusBadge status={r.type} /> },
              { key: "quantity", label: "Qty" },
              { key: "locationId", label: "Location" },
              { key: "actor", label: "Actor" },
            ]}
          />
        </FormSection>
      )}
    </AdminShell>
  );
}
