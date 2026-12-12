export const qk = {
  products: (filters?: object) => ["products", filters ?? {}] as const,
  adminProducts: (filters?: object) =>
    ["admin", "products", filters ?? {}] as const,
  adminProduct: (id: string) => ["admin", "product", id] as const,
  order: (code: string) => ["order", code] as const,
  myOrders: (codes: string[]) => ["my-orders", [...codes].sort()] as const,
  adminOrders: (filters?: object) =>
    ["admin", "orders", filters ?? {}] as const,
  adminOrder: (id: string) => ["admin", "order", id] as const,
  dashboard: (range: { from: string; to: string }) =>
    ["admin", "dashboard", range] as const,
};
