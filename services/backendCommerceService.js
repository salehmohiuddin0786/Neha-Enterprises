/**
 * Backend Commerce, Cart, Checkout, Orders, POS, Delivery, Returns, Refunds,
 * B2B Quotations & PC Builder Service Adapter (Phase 2D).
 */
import { apiClient } from "@/lib/apiClient";

export const backendCommerceApi = {
  checkPincode: (pin) => apiClient.get(`/delivery/check/${encodeURIComponent(pin)}`),
  getCart: (pin) => apiClient.get(`/cart${pin ? `?pincode=${encodeURIComponent(pin)}` : ""}`),
  addCartItem: (body) => apiClient.post("/cart/items", body),
  applyCoupon: (code) => apiClient.post("/cart/coupon", { code }),
  mergeGuestCart: () => apiClient.post("/cart/merge", {}),
  checkout: (body) => apiClient.post("/checkout", body),
  savePcBuild: (body) => apiClient.post("/pc-builds", body),
  listMyOrders: () => apiClient.get("/account/orders"),
  getMyOrder: (ref) => apiClient.get(`/account/orders/${encodeURIComponent(ref)}`),
  listMyAddresses: () => apiClient.get("/account/addresses"),
  addMyAddress: (body) => apiClient.post("/account/addresses", body),
  requestReturn: (body) => apiClient.post("/account/returns", body),

  // Admin ERP
  listCustomers: (q = "") => apiClient.get(`/admin/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`, { csrfContext: "admin" }),
  createCustomer: (body) => apiClient.post("/admin/customers", body, { csrfContext: "admin" }),
  listOrders: () => apiClient.get("/admin/orders", { csrfContext: "admin" }),
  transitionOrder: (id, body) => apiClient.post(`/admin/orders/${id}/status`, body, { csrfContext: "admin" }),
  fulfillOrder: (id, body) => apiClient.post(`/admin/orders/${id}/fulfill`, body, { csrfContext: "admin" }),
  openPosSession: (body) => apiClient.post("/admin/pos/sessions", body, { csrfContext: "admin" }),
  closePosSession: (id, body) => apiClient.post(`/admin/pos/sessions/${id}/close`, body, { csrfContext: "admin" }),
  completePosSale: (body) => apiClient.post("/admin/pos/sales", body, { csrfContext: "admin" }),
  upsertDeliveryZone: (body) => apiClient.post("/admin/delivery/zones", body, { csrfContext: "admin" }),
  createRefund: (body) => apiClient.post("/admin/refunds", body, { csrfContext: "admin" }),
  createQuotation: (body) => apiClient.post("/admin/quotations", body, { csrfContext: "admin" }),
  convertQuotation: (id, body) => apiClient.post(`/admin/quotations/${id}/convert`, body, { csrfContext: "admin" }),
  getSalesSummary: () => apiClient.get("/admin/reports/sales-summary", { csrfContext: "admin" }),
  listDocuments: () => apiClient.get("/admin/documents", { csrfContext: "admin" }),
};
