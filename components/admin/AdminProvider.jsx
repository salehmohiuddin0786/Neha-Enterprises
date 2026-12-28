"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ALL_PRODUCTS } from "@/data/products";
import {
  SYNTHETIC_JOURNALS,
  SYNTHETIC_LOCATIONS,
  SYNTHETIC_STOCK_MOVEMENTS,
} from "@/data/adminFixtures";
import {
  createAdminDemoSession,
  hasAdminPermission,
  hasSensitiveAccess,
  isAdminSessionExpired,
} from "@/services/adminAuthService";
import {
  createAuditLogEntry,
  mergeEffectiveCatalogue,
  validateProductRecord,
} from "@/services/adminStoreService";
import {
  createBalancedTransfer,
  deriveStockBySku,
  postStockMovement,
} from "@/lib/inventoryLedger";
import { createReversalJournal, validateJournalEntry } from "@/lib/accountingEngine";
import {
  readVersionedStorage,
  removeStorageKey,
  writeVersionedStorage,
} from "@/lib/storage";
import { apiClient, isBackendAuthEnabled } from "@/lib/apiClient";

export const AdminContext = createContext(null);

const ADMIN_KEYS = {
  session: "neha_v3_admin_session",
  overrides: "neha_v3_admin_product_overrides",
  movements: "neha_v3_admin_stock_movements",
  journals: "neha_v3_admin_journals",
  audit: "neha_v3_admin_audit_logs",
  quotations: "neha_v3_admin_quotations",
  expenses: "neha_v3_admin_expenses",
  sales: "neha_v3_admin_sales",
  purchases: "neha_v3_admin_purchases",
  banners: "neha_v3_admin_cms_banners",
  settings: "neha_v3_admin_settings",
};

const DEFAULT_SETTINGS = {
  businessName: "Neha Enterprises (Placeholder)",
  currency: "INR",
  financialYear: "2026-27",
  lowStockThreshold: 5,
  gstin: "Not configured — owner approval required",
  orderPrefix: "DEMO-NEHA-",
  poPrefix: "PO-DEMO-",
  quotePrefix: "QT-DEMO-",
  invoicePrefix: "INV-DEMO-",
  taxInclusiveDefault: true,
};

export function AdminProvider({ children }) {
  const [adminSession, setAdminSession] = useState(null);
  const [adminAuthLoading, setAdminAuthLoading] = useState(() => isBackendAuthEnabled());
  const [productOverrides, setProductOverrides] = useState({ created: [], patches: {} });
  const [stockMovements, setStockMovements] = useState(SYNTHETIC_STOCK_MOVEMENTS);
  const [journals, setJournals] = useState(SYNTHETIC_JOURNALS);
  const [auditLogs, setAuditLogs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [posSales, setPosSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [cmsBanners, setCmsBanners] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [adminToast, setAdminToast] = useState(null);
  const toastTimer = useRef(null);
  const hydratedRef = useRef(false);

  const hydrateBackendAdminSession = useCallback((payload) => {
    const u = payload?.user;
    if (!u || !u.id) return null;
    const roles = Array.isArray(u.roles) ? u.roles : [];
    const primaryRole = typeof roles[0] === "string" ? roles[0] : roles[0]?.slug || "administrator";
    const sess = {
      adminId: u.id,
      isBackendSession: true,
      user: {
        id: u.id,
        name: u.fullName || u.name || u.email || "Admin Staff",
        email: u.email || "",
        role: primaryRole,
        department: u.department || "Backend Staff",
        location: u.location || "All Locations",
      },
    };
    setAdminSession(sess);
    return sess;
  }, []);

  useEffect(() => {
    if (isBackendAuthEnabled()) {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        setAdminAuthLoading(false);
      };
      // Safety net prevents infinite workspace loader if backend hangs
      const timeoutId = setTimeout(done, 8000);
      setAdminAuthLoading(true);
      apiClient
        .get("/admin/auth/me", { csrfContext: "admin" })
        .then((res) => {
          hydrateBackendAdminSession(res?.data);
        })
        .catch(() => {
          setAdminSession(null);
        })
        .finally(() => {
          clearTimeout(timeoutId);
          done();
        });
    } else {
      setAdminAuthLoading(false);
      const sess = readVersionedStorage(ADMIN_KEYS.session, {
        fallback: null,
        validate: (v) => v && typeof v === "object" && Boolean(v.adminId),
      });
      if (sess && !isAdminSessionExpired(sess)) {
        setAdminSession(sess);
      } else if (sess) {
        removeStorageKey(ADMIN_KEYS.session);
      }
    }

    const ov = readVersionedStorage(ADMIN_KEYS.overrides, { fallback: null });
    if (ov && typeof ov === "object") setProductOverrides(ov);

    const mov = readVersionedStorage(ADMIN_KEYS.movements, { fallback: null, validate: Array.isArray });
    if (mov) setStockMovements(mov);

    const jr = readVersionedStorage(ADMIN_KEYS.journals, { fallback: null, validate: Array.isArray });
    if (jr) setJournals(jr);

    const au = readVersionedStorage(ADMIN_KEYS.audit, { fallback: null, validate: Array.isArray });
    if (au) setAuditLogs(au);

    const qt = readVersionedStorage(ADMIN_KEYS.quotations, { fallback: null, validate: Array.isArray });
    if (qt) setQuotations(qt);

    const ex = readVersionedStorage(ADMIN_KEYS.expenses, { fallback: null, validate: Array.isArray });
    if (ex) setExpenses(ex);

    const sl = readVersionedStorage(ADMIN_KEYS.sales, { fallback: null, validate: Array.isArray });
    if (sl) setPosSales(sl);

    const po = readVersionedStorage(ADMIN_KEYS.purchases, { fallback: null, validate: Array.isArray });
    if (po) setPurchases(po);

    const bn = readVersionedStorage(ADMIN_KEYS.banners, { fallback: null, validate: Array.isArray });
    if (bn) setCmsBanners(bn);

    const st = readVersionedStorage(ADMIN_KEYS.settings, { fallback: null });
    if (st && typeof st === "object") setSettings({ ...DEFAULT_SETTINGS, ...st });

    hydratedRef.current = true;
  }, []);

  useEffect(() => { if (hydratedRef.current) writeVersionedStorage(ADMIN_KEYS.overrides, productOverrides); }, [productOverrides]);
  useEffect(() => { if (hydratedRef.current) writeVersionedStorage(ADMIN_KEYS.movements, stockMovements); }, [stockMovements]);
  useEffect(() => { if (hydratedRef.current) writeVersionedStorage(ADMIN_KEYS.journals, journals); }, [journals]);
  useEffect(() => { if (hydratedRef.current) writeVersionedStorage(ADMIN_KEYS.audit, auditLogs); }, [auditLogs]);
  useEffect(() => { if (hydratedRef.current) writeVersionedStorage(ADMIN_KEYS.quotations, quotations); }, [quotations]);
  useEffect(() => { if (hydratedRef.current) writeVersionedStorage(ADMIN_KEYS.expenses, expenses); }, [expenses]);
  useEffect(() => { if (hydratedRef.current) writeVersionedStorage(ADMIN_KEYS.sales, posSales); }, [posSales]);
  useEffect(() => { if (hydratedRef.current) writeVersionedStorage(ADMIN_KEYS.purchases, purchases); }, [purchases]);
  useEffect(() => { if (hydratedRef.current) writeVersionedStorage(ADMIN_KEYS.banners, cmsBanners); }, [cmsBanners]);
  useEffect(() => { if (hydratedRef.current) writeVersionedStorage(ADMIN_KEYS.settings, settings); }, [settings]);

  const notify = useCallback((msg) => {
    setAdminToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setAdminToast(null), 2600);
  }, []);

  const appendAudit = useCallback(
    (payload) => {
      const entry = createAuditLogEntry({
        actor: adminSession?.user?.name || "Demo Admin",
        ...payload,
      });
      setAuditLogs((prev) => [entry, ...prev].slice(0, 200));
      return entry;
    },
    [adminSession?.user?.name]
  );

  const adminLogin = useCallback(
    (adminId) => {
      const sess = createAdminDemoSession(adminId);
      setAdminSession(sess);
      writeVersionedStorage(ADMIN_KEYS.session, sess);
      notify(`Signed in as ${sess.user.name}`);
      return sess;
    },
    [notify]
  );

  const adminLogout = useCallback(() => {
    if (isBackendAuthEnabled()) {
      apiClient.post("/admin/auth/logout", {}, { csrfContext: "admin" }).catch(() => {});
    }
    setAdminSession(null);
    removeStorageKey(ADMIN_KEYS.session);
    notify("Signed out of admin portal");
  }, [notify]);

  const switchAdminRolePreview = useCallback(
    (roleId) => {
      setAdminSession((prev) => {
        if (!prev) return prev;
        const next = { ...prev, user: { ...prev.user, role: roleId } };
        writeVersionedStorage(ADMIN_KEYS.session, next);
        return next;
      });
      notify(`Previewing role: ${roleId}`);
    },
    [notify]
  );

  const allAdminProducts = useMemo(() => {
    const base = ALL_PRODUCTS.map((p) => ({
      ...p,
      sku: p.sku || p.modelRef?.split(" ")[0] || p.id.toUpperCase(),
      status: "Active",
    }));
    const custom = productOverrides.created || [];
    const patches = productOverrides.patches || {};
    return [...custom, ...base].map((p) => (patches[p.id] ? { ...p, ...patches[p.id] } : p));
  }, [productOverrides]);

  const effectiveStorefrontProducts = useMemo(
    () => mergeEffectiveCatalogue(ALL_PRODUCTS, productOverrides),
    [productOverrides]
  );

  const stockBySku = useMemo(() => deriveStockBySku(stockMovements), [stockMovements]);

  const createProduct = useCallback(
    (draft) => {
      const check = validateProductRecord(draft, allAdminProducts);
      if (!check.valid) return { ok: false, errors: check.errors };
      const record = {
        ...draft,
        id: draft.id || `adm-prod-${Date.now().toString(36)}`,
        status: draft.status || "Draft",
        isSample: true,
        image: draft.image || "/images/stitch/stitch-02-dfaa9f5d85d0.jpg",
        createdAt: new Date().toISOString(),
      };
      setProductOverrides((prev) => ({ ...prev, created: [record, ...(prev.created || [])] }));
      appendAudit({ action: "PRODUCT_CREATE", entity: record.sku, newValue: record.title });
      notify(`Created product "${record.title}"`);
      return { ok: true, record };
    },
    [allAdminProducts, appendAudit, notify]
  );

  const updateProduct = useCallback(
    (id, patch, reason = "Updated via Admin Portal") => {
      const current = allAdminProducts.find((p) => p.id === id);
      if (!current) return { ok: false, error: "Product not found." };
      setProductOverrides((prev) => ({
        ...prev,
        patches: { ...(prev.patches || {}), [id]: { ...(prev.patches?.[id] || {}), ...patch } },
      }));
      appendAudit({
        action: "PRODUCT_UPDATE",
        entity: current.sku || id,
        previousValue: current.price,
        newValue: patch.price ?? current.price,
        reason,
      });
      notify(`Updated ${current.title}`);
      return { ok: true };
    },
    [allAdminProducts, appendAudit, notify]
  );

  const recordMovement = useCallback(
    (movement) => {
      const res = postStockMovement(stockMovements, {
        ...movement,
        actor: adminSession?.user?.name || "Demo Admin",
      });
      if (!res.ok) {
        notify(res.error);
        return res;
      }
      setStockMovements(res.movements);
      appendAudit({
        action: "STOCK_MOVEMENT",
        entity: movement.sku,
        newValue: `${movement.type}: ${movement.quantity}`,
        reason: movement.note || "",
      });
      notify(`Stock movement posted (${movement.type})`);
      return res;
    },
    [stockMovements, adminSession?.user?.name, appendAudit, notify]
  );

  const transferStock = useCallback(
    (payload) => {
      const res = createBalancedTransfer({
        movements: stockMovements,
        actor: adminSession?.user?.name || "Demo Admin",
        ...payload,
      });
      if (!res.ok) {
        notify(res.error);
        return res;
      }
      setStockMovements(res.movements);
      appendAudit({
        action: "STOCK_TRANSFER",
        entity: payload.sku,
        newValue: `${payload.quantity} units (${payload.fromLocationId} → ${payload.toLocationId})`,
      });
      notify("Balanced transfer recorded");
      return res;
    },
    [stockMovements, adminSession?.user?.name, appendAudit, notify]
  );

  const postJournal = useCallback(
    (entry) => {
      const check = validateJournalEntry(entry.lines);
      if (!check.valid) {
        notify(check.error);
        return { ok: false, error: check.error };
      }
      const record = {
        id: `JRN-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        date: entry.date || new Date().toISOString().slice(0, 10),
        reference: entry.reference || "MANUAL-DEMO",
        description: entry.description || "Manual journal preview",
        posted: true,
        isSyntheticFixture: true,
        lines: entry.lines,
      };
      setJournals((prev) => [record, ...prev]);
      appendAudit({ action: "JOURNAL_POST", entity: record.id, newValue: record.description });
      notify(`Posted balanced journal ${record.id}`);
      return { ok: true, record };
    },
    [appendAudit, notify]
  );

  const reverseJournal = useCallback(
    (journalId, reason = "Controlled reversal") => {
      const target = journals.find((j) => j.id === journalId);
      if (!target) return;
      const rev = createReversalJournal(target, reason);
      setJournals((prev) => [rev, ...prev]);
      appendAudit({ action: "JOURNAL_REVERSAL", entity: journalId, newValue: rev.id, reason });
      notify(`Reversed journal ${journalId}`);
    },
    [journals, appendAudit, notify]
  );

  const addQuotation = useCallback(
    (quote) => {
      const record = {
        id: `QT-DEMO-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        createdAt: new Date().toISOString(),
        status: "Draft",
        ...quote,
      };
      setQuotations((prev) => [record, ...prev]);
      appendAudit({ action: "QUOTATION_CREATE", entity: record.id, newValue: record.customerName });
      notify(`Quotation ${record.id} saved as Draft`);
      return record;
    },
    [appendAudit, notify]
  );

  const addExpense = useCallback(
    (exp) => {
      const record = {
        id: `EXP-DEMO-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        createdAt: new Date().toISOString(),
        status: "Draft",
        ...exp,
      };
      setExpenses((prev) => [record, ...prev]);
      appendAudit({ action: "EXPENSE_CREATE", entity: record.id, newValue: `${exp.category}: ₹${exp.amount}` });
      notify(`Expense ${record.id} recorded (demo)`);
      return record;
    },
    [appendAudit, notify]
  );

  const addPosSale = useCallback(
    (sale) => {
      const record = {
        id: `POS-DEMO-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        createdAt: new Date().toISOString(),
        isDemoSale: true,
        ...sale,
      };
      setPosSales((prev) => [record, ...prev]);
      appendAudit({ action: "POS_SALE_PREVIEW", entity: record.id, newValue: `₹${sale.total}` });
      notify(`Demo sale ${record.id} recorded`);
      return record;
    },
    [appendAudit, notify]
  );

  const addPurchase = useCallback(
    (po) => {
      const record = {
        id: `PO-DEMO-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        createdAt: new Date().toISOString(),
        poStatus: "Draft",
        receiptStatus: "Pending",
        ...po,
      };
      setPurchases((prev) => [record, ...prev]);
      appendAudit({ action: "PO_CREATE", entity: record.id, newValue: po.supplierName });
      notify(`Purchase Order ${record.id} created (demo)`);
      return record;
    },
    [appendAudit, notify]
  );

  const updateSettings = useCallback(
    (patch) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        appendAudit({ action: "SETTINGS_UPDATE", entity: "BusinessSettings", newValue: Object.keys(patch).join(", ") });
        return next;
      });
      notify("Settings updated (local demo)");
    },
    [appendAudit, notify]
  );

  const can = useCallback(
    (moduleKey, action = "view") =>
      hasAdminPermission(adminSession?.user?.role || "", moduleKey, action),
    [adminSession?.user?.role]
  );

  const canSensitive = useCallback(
    (flagName) => hasSensitiveAccess(adminSession?.user?.role || "", flagName),
    [adminSession?.user?.role]
  );

  const value = useMemo(
    () => ({
      adminSession,
      adminAuthLoading,
      adminLogin,
      hydrateBackendAdminSession,
      adminLogout,
      switchAdminRolePreview,
      can,
      canSensitive,
      locations: SYNTHETIC_LOCATIONS,
      allAdminProducts,
      effectiveStorefrontProducts,
      createProduct,
      updateProduct,
      stockMovements,
      stockBySku,
      recordMovement,
      transferStock,
      journals,
      postJournal,
      reverseJournal,
      auditLogs,
      appendAudit,
      quotations,
      addQuotation,
      expenses,
      addExpense,
      posSales,
      addPosSale,
      purchases,
      addPurchase,
      cmsBanners,
      setCmsBanners,
      settings,
      updateSettings,
      adminToast,
      notify,
    }),
    [
      adminSession,
      adminAuthLoading,
      adminLogin,
      hydrateBackendAdminSession,
      adminLogout,
      switchAdminRolePreview,
      can,
      canSensitive,
      allAdminProducts,
      effectiveStorefrontProducts,
      createProduct,
      updateProduct,
      stockMovements,
      stockBySku,
      recordMovement,
      transferStock,
      journals,
      postJournal,
      reverseJournal,
      auditLogs,
      appendAudit,
      quotations,
      addQuotation,
      expenses,
      addExpense,
      posSales,
      addPosSale,
      purchases,
      addPurchase,
      cmsBanners,
      settings,
      updateSettings,
      adminToast,
      notify,
    ]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}
