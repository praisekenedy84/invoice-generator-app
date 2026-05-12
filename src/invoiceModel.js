export const CURRENCIES = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "TZS", symbol: "TSh", name: "Tanzanian Shilling" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "KES", symbol: "KSh", name: "Kenyan Shilling" },
  { code: "UGX", symbol: "USh", name: "Ugandan Shilling" },
  { code: "ZAR", symbol: "R", name: "South African Rand" },
  { code: "NGN", symbol: "₦", name: "Nigerian Naira" },
  { code: "GHS", symbol: "₵", name: "Ghanaian Cedi" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen" },
  { code: "CNY", symbol: "¥", name: "Chinese Yuan" },
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham" },
  { code: "CAD", symbol: "CA$", name: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
];

export const genId = () => Math.random().toString(36).slice(2, 10);

export const defaultItem = () => ({ id: genId(), description: "", qty: 1, rate: 0 });

/** Fresh invoice with current dates (call when creating a new draft). */
export function createDefaultInvoice() {
  return {
    number: "INV-001",
    date: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
    currency: "USD",
    logo: null,
    from: { name: "", address: "", email: "", phone: "" },
    to: { name: "", address: "", email: "", phone: "" },
    items: [defaultItem()],
    notes: "",
    taxRate: 0,
    discountRate: 0,
    paid: false,
  };
}

export function normalizeInvoice(raw) {
  const base = createDefaultInvoice();
  if (!raw || typeof raw !== "object") return base;
  const items =
    Array.isArray(raw.items) && raw.items.length > 0
      ? raw.items.map((it) => ({
          id: it.id && String(it.id).length ? it.id : genId(),
          description: it.description != null ? String(it.description) : "",
          qty: it.qty === "" || it.qty == null ? 1 : Number(it.qty) || 0,
          rate: it.rate === "" || it.rate == null ? 0 : Number(it.rate) || 0,
        }))
      : [defaultItem()];
  return {
    ...base,
    number: raw.number != null ? String(raw.number) : base.number,
    date: raw.date != null ? String(raw.date) : base.date,
    dueDate: raw.dueDate != null ? String(raw.dueDate) : base.dueDate,
    currency: raw.currency != null ? String(raw.currency) : base.currency,
    logo: raw.logo != null ? raw.logo : null,
    from: { ...base.from, ...(raw.from && typeof raw.from === "object" ? raw.from : {}) },
    to: { ...base.to, ...(raw.to && typeof raw.to === "object" ? raw.to : {}) },
    items,
    notes: raw.notes != null ? String(raw.notes) : "",
    taxRate: raw.taxRate === "" || raw.taxRate == null ? 0 : Number(raw.taxRate) || 0,
    discountRate: raw.discountRate === "" || raw.discountRate == null ? 0 : Number(raw.discountRate) || 0,
    paid: Boolean(raw.paid),
  };
}

export function createDraft() {
  const inv = createDefaultInvoice();
  return {
    id: genId(),
    label: inv.number,
    updatedAt: new Date().toISOString(),
    inv,
  };
}
