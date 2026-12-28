/**
 * Phase 2E Backend Finance, Accounting, AR/AP, GST, Reconciliation,
 * Warranty & Background Worker Service Adapter.
 */
import { apiClient } from "@/lib/apiClient";

export const backendFinanceApi = {
  // Chart of Accounts & Periods
  listAccounts: () => apiClient.get("/admin/finance/accounts", { csrfContext: "admin" }),
  initStandardCoa: () => apiClient.post("/admin/finance/accounts/init", {}, { csrfContext: "admin" }),
  createAccount: (body) => apiClient.post("/admin/finance/accounts", body, { csrfContext: "admin" }),
  listPeriods: () => apiClient.get("/admin/finance/periods", { csrfContext: "admin" }),
  createFinancialYear: (body) => apiClient.post("/admin/finance/financial-years", body, { csrfContext: "admin" }),
  setPeriodStatus: (id, status) => apiClient.patch(`/admin/finance/periods/${id}/status`, { status }, { csrfContext: "admin" }),

  // Journals & Outbox
  listJournals: () => apiClient.get("/admin/finance/journals", { csrfContext: "admin" }),
  createJournal: (body) => apiClient.post("/admin/finance/journals", body, { csrfContext: "admin" }),
  reverseJournal: (id, reason) => apiClient.post(`/admin/finance/journals/${id}/reverse`, { reason }, { csrfContext: "admin" }),
  listOutbox: (status = "") => apiClient.get(`/admin/finance/outbox${status ? `?status=${encodeURIComponent(status)}` : ""}`, { csrfContext: "admin" }),
  runOutbox: () => apiClient.post("/admin/finance/outbox/run", {}, { csrfContext: "admin" }),
  retryOutbox: (id) => apiClient.post(`/admin/finance/outbox/${id}/retry`, {}, { csrfContext: "admin" }),

  // Cash/Bank, Expenses & AR/AP
  listCashBank: () => apiClient.get("/admin/finance/cash-bank", { csrfContext: "admin" }),
  createCashBank: (body) => apiClient.post("/admin/finance/cash-bank", body, { csrfContext: "admin" }),
  transferCashBank: (body) => apiClient.post("/admin/finance/cash-bank/transfer", body, { csrfContext: "admin" }),
  listExpenses: () => apiClient.get("/admin/finance/expenses", { csrfContext: "admin" }),
  createExpenseCategory: (body) => apiClient.post("/admin/finance/expense-categories", body, { csrfContext: "admin" }),
  recordExpense: (body) => apiClient.post("/admin/finance/expenses", body, { csrfContext: "admin" }),
  reverseExpense: (id, reason) => apiClient.post(`/admin/finance/expenses/${id}/reverse`, { reason }, { csrfContext: "admin" }),
  listPartyLedger: (partyType = "customer") => apiClient.get(`/admin/finance/party-ledger?partyType=${partyType}`, { csrfContext: "admin" }),
  allocatePartyPayment: (body) => apiClient.post("/admin/finance/party-ledger/allocate", body, { csrfContext: "admin" }),

  // Bank Recon
  createBankRecon: (body) => apiClient.post("/admin/finance/bank-recon", body, { csrfContext: "admin" }),
  matchBankLine: (lineId, cashBankTxnId) => apiClient.post(`/admin/finance/bank-recon/lines/${lineId}/match`, { cashBankTxnId }, { csrfContext: "admin" }),

  // Financial Statements, GST, Reconciliation & Dashboard
  getTrialBalance: () => apiClient.get("/admin/finance/trial-balance", { csrfContext: "admin" }),
  getProfitAndLoss: () => apiClient.get("/admin/finance/profit-loss", { csrfContext: "admin" }),
  getBalanceSheet: () => apiClient.get("/admin/finance/balance-sheet", { csrfContext: "admin" }),
  getCashFlow: () => apiClient.get("/admin/finance/cash-flow", { csrfContext: "admin" }),
  getGstSummary: () => apiClient.get("/admin/finance/gst-summary", { csrfContext: "admin" }),
  upsertHsnCode: (body) => apiClient.post("/admin/finance/hsn-codes", body, { csrfContext: "admin" }),
  getReconciliation: () => apiClient.get("/admin/finance/reconciliation", { csrfContext: "admin" }),
  getDashboardSummary: () => apiClient.get("/admin/dashboard/summary", { csrfContext: "admin" }),

  // Warranty, Service & Workers
  registerWarranty: (body) => apiClient.post("/admin/warranties", body, { csrfContext: "admin" }),
  listWarrantyClaims: () => apiClient.get("/admin/warranty-claims", { csrfContext: "admin" }),
  createWarrantyClaim: (body) => apiClient.post("/admin/warranty-claims", body, { csrfContext: "admin" }),
  updateWarrantyClaim: (id, body) => apiClient.patch(`/admin/warranty-claims/${id}`, body, { csrfContext: "admin" }),
  runReservationExpiry: () => apiClient.post("/admin/workers/reservation-expiry/run", {}, { csrfContext: "admin" }),
  runNotificationWorker: () => apiClient.post("/admin/workers/notifications/run", {}, { csrfContext: "admin" }),
  listWorkerRuns: () => apiClient.get("/admin/workers/runs", { csrfContext: "admin" }),
};
