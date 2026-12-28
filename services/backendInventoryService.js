/**
 * Backend Inventory, Warehouses, Serial/IMEI & Procurement Service (Phase 2C).
 */
import { apiClient } from "@/lib/apiClient";

export const backendInventoryApi = {
  getPublicAvailability: (slug) => apiClient.get(`/products/${encodeURIComponent(slug)}/availability`),
  listLocations: () => apiClient.get("/admin/locations", { csrfContext: "admin" }),
  createLocation: (body) => apiClient.post("/admin/locations", body, { csrfContext: "admin" }),
  listWarehouses: () => apiClient.get("/admin/warehouses", { csrfContext: "admin" }),
  createWarehouse: (body) => apiClient.post("/admin/warehouses", body, { csrfContext: "admin" }),
  listBalances: () => apiClient.get("/admin/inventory/balances", { csrfContext: "admin" }),
  listMovements: () => apiClient.get("/admin/inventory/movements", { csrfContext: "admin" }),
  listLowStock: () => apiClient.get("/admin/inventory/low-stock", { csrfContext: "admin" }),
  getValuation: (productId, issueQty = 0) =>
    apiClient.get(`/admin/inventory/valuation?productId=${encodeURIComponent(productId)}&issueQty=${issueQty}`, { csrfContext: "admin" }),
  postOpeningStock: (body) => apiClient.post("/admin/inventory/opening-stock", body, { csrfContext: "admin" }),
  createTransfer: (body) => apiClient.post("/admin/inventory/transfers", body, { csrfContext: "admin" }),
  dispatchTransfer: (id) => apiClient.post(`/admin/inventory/transfers/${id}/dispatch`, {}, { csrfContext: "admin" }),
  receiveTransfer: (id) => apiClient.post(`/admin/inventory/transfers/${id}/receive`, {}, { csrfContext: "admin" }),
  postAdjustment: (body) => apiClient.post("/admin/inventory/adjustments", body, { csrfContext: "admin" }),
  createStockCount: (body) => apiClient.post("/admin/inventory/stock-counts", body, { csrfContext: "admin" }),
  listSerials: (reveal = false) => apiClient.get(`/admin/inventory/serials${reveal ? "?reveal=true" : ""}`, { csrfContext: "admin" }),
  registerSerial: (body) => apiClient.post("/admin/inventory/serials", body, { csrfContext: "admin" }),
  inspectSerial: (id, body) => apiClient.post(`/admin/inventory/serials/${id}/inspect`, body, { csrfContext: "admin" }),
  listSuppliers: () => apiClient.get("/admin/suppliers", { csrfContext: "admin" }),
  createSupplier: (body) => apiClient.post("/admin/suppliers", body, { csrfContext: "admin" }),
  listPurchaseOrders: () => apiClient.get("/admin/purchase-orders", { csrfContext: "admin" }),
  createPurchaseOrder: (body) => apiClient.post("/admin/purchase-orders", body, { csrfContext: "admin" }),
  approvePurchaseOrder: (id) => apiClient.post(`/admin/purchase-orders/${id}/approve`, {}, { csrfContext: "admin" }),
  postGoodsReceipt: (body) => apiClient.post("/admin/goods-receipts", body, { csrfContext: "admin" }),
  postPurchaseReturn: (body) => apiClient.post("/admin/purchase-returns", body, { csrfContext: "admin" }),
};
