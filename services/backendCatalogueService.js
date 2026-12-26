/**
 * Backend Catalogue, Media, CMS, Ads & Offers Service (Phase 2B).
 *
 * Uses `lib/apiClient.js` (HTTP-only cookies + CSRF + AbortController).
 * NEVER silently falls back to demo/mock products when backend mode is enabled.
 */

import { apiClient, API_BASE_URL } from "@/lib/apiClient";

export function isBackendCatalogueEnabled() {
  return process.env.NEXT_PUBLIC_AUTH_MODE === "backend";
}

export const publicCatalogueApi = {
  getCategories: () => apiClient.get("/categories"),
  getBrands: () => apiClient.get("/brands"),
  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v) !== "") qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiClient.get(`/products${suffix}`);
  },
  getProductBySlug: (slug) => apiClient.get(`/products/${encodeURIComponent(slug)}`),
  suggest: (q) => apiClient.get(`/search/suggest?q=${encodeURIComponent(q)}`),
  getCmsHome: () => apiClient.get("/cms/home"),
};

export const adminCatalogueApi = {
  listCategories: () => apiClient.get("/admin/categories", { csrfContext: "admin" }),
  createCategory: (body) => apiClient.post("/admin/categories", body, { csrfContext: "admin" }),
  updateCategory: (id, body) => apiClient.patch(`/admin/categories/${id}`, body, { csrfContext: "admin" }),
  archiveCategory: (id) => apiClient.post(`/admin/categories/${id}/archive`, {}, { csrfContext: "admin" }),

  listBrands: () => apiClient.get("/admin/brands", { csrfContext: "admin" }),
  createBrand: (body) => apiClient.post("/admin/brands", body, { csrfContext: "admin" }),

  listAttributes: () => apiClient.get("/admin/attributes", { csrfContext: "admin" }),
  createAttribute: (body) => apiClient.post("/admin/attributes", body, { csrfContext: "admin" }),

  listProducts: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiClient.get(`/admin/products${qs ? `?${qs}` : ""}`, { csrfContext: "admin" });
  },
  createProduct: (body) => apiClient.post("/admin/products", body, { csrfContext: "admin" }),
  updateProduct: (id, body) => apiClient.patch(`/admin/products/${id}`, body, { csrfContext: "admin" }),
  publishProduct: (id) => apiClient.post(`/admin/products/${id}/publish`, {}, { csrfContext: "admin" }),
  archiveProduct: (id) => apiClient.post(`/admin/products/${id}/archive`, {}, { csrfContext: "admin" }),
  updatePricing: (id, body) => apiClient.put(`/admin/products/${id}/pricing`, body, { csrfContext: "admin" }),
  getPriceHistory: (id) => apiClient.get(`/admin/products/${id}/price-history`, { csrfContext: "admin" }),

  listMedia: () => apiClient.get("/admin/media", { csrfContext: "admin" }),
  archiveMedia: (id) => apiClient.post(`/admin/media/${id}/archive`, {}, { csrfContext: "admin" }),

  listCmsPages: () => apiClient.get("/admin/cms/pages", { csrfContext: "admin" }),
  saveCmsPage: (body) => apiClient.post("/admin/cms/pages", body, { csrfContext: "admin" }),
  listBanners: () => apiClient.get("/admin/banners", { csrfContext: "admin" }),
  createBanner: (body) => apiClient.post("/admin/banners", body, { csrfContext: "admin" }),
  updateBanner: (id, body) => apiClient.patch(`/admin/banners/${id}`, body, { csrfContext: "admin" }),
  listAds: () => apiClient.get("/admin/advertisements", { csrfContext: "admin" }),
  createAd: (body) => apiClient.post("/admin/advertisements", body, { csrfContext: "admin" }),
  listOffers: () => apiClient.get("/admin/offers", { csrfContext: "admin" }),
  createOffer: (body) => apiClient.post("/admin/offers", body, { csrfContext: "admin" }),
  exportCsvUrl: (format = "csv") => `${API_BASE_URL}/admin/products/export?format=${format}`,
  importTemplateUrl: (format = "xlsx") => `${API_BASE_URL}/admin/products/import-template?format=${format}`,
};
