import { useState, useRef, useCallback } from "react";

const CURRENCIES = [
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

const genId = () => Math.random().toString(36).slice(2, 8);

const defaultItem = () => ({ id: genId(), description: "", qty: 1, rate: 0 });

const defaultInvoice = {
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

const fmt = (amount, currency) => {
  const cur = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${cur.symbol}${amount.toFixed(2)}`;
  }
};

const Input = ({ label, value, onChange, type = "text", placeholder = "" }) => (
  <div style={{ marginBottom: 10 }}>
    {label && (
      <label style={{ display: "block", fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--color-text-secondary)", marginBottom: 4 }}>
        {label}
      </label>
    )}
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", fontSize: 13, border: "1px solid var(--color-border-tertiary)", borderRadius: 6, background: "var(--color-background-primary)", color: "var(--color-text-primary)" }}
    />
  </div>
);

const Textarea = ({ label, value, onChange, rows = 3, placeholder = "" }) => (
  <div style={{ marginBottom: 10 }}>
    {label && (
      <label style={{ display: "block", fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--color-text-secondary)", marginBottom: 4 }}>
        {label}
      </label>
    )}
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      placeholder={placeholder}
      style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", fontSize: 13, border: "1px solid var(--color-border-tertiary)", borderRadius: 6, background: "var(--color-background-primary)", color: "var(--color-text-primary)", resize: "vertical" }}
    />
  </div>
);

const Section = ({ title, children }) => (
  <div style={{ marginBottom: 24 }}>
    <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-text-secondary)", margin: "0 0 12px", borderBottom: "0.5px solid var(--color-border-tertiary)", paddingBottom: 6 }}>
      {title}
    </p>
    {children}
  </div>
);

export default function InvoiceGenerator() {
  const [inv, setInv] = useState(defaultInvoice);
  const [view, setView] = useState("edit"); // "edit" | "preview"
  const logoRef = useRef();

  const set = (key, val) => setInv((p) => ({ ...p, [key]: val }));
  const setParty = (party, key, val) =>
    setInv((p) => ({ ...p, [party]: { ...p[party], [key]: val } }));
  const setItem = (id, key, val) =>
    setInv((p) => ({ ...p, items: p.items.map((it) => (it.id === id ? { ...it, [key]: val } : it)) }));
  const addItem = () => setInv((p) => ({ ...p, items: [...p.items, defaultItem()] }));
  const removeItem = (id) => setInv((p) => ({ ...p, items: p.items.filter((it) => it.id !== id) }));

  const subtotal = inv.items.reduce((s, it) => s + Number(it.qty) * Number(it.rate), 0);
  const discount = subtotal * (Number(inv.discountRate) / 100);
  const taxBase = subtotal - discount;
  const tax = taxBase * (Number(inv.taxRate) / 100);
  const total = taxBase + tax;

  const handleLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => set("logo", ev.target.result);
    reader.readAsDataURL(file);
  };

  const handlePrint = () => {
    setView("preview");
    setTimeout(() => window.print(), 400);
  };

  return (
    <div style={{ fontFamily: "var(--font-sans)", color: "var(--color-text-primary)", maxWidth: 900, margin: "0 auto", padding: "1.5rem 1rem" }}>
      <h2 className="sr-only">Invoice Generator</h2>

      {/* Header bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <p style={{ fontSize: 20, fontWeight: 500, margin: 0 }}>Invoice generator</p>
          <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "2px 0 0" }}>Build, preview, and print professional invoices</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setView("edit")} style={{ padding: "8px 16px", fontSize: 13, borderRadius: 6, border: "1px solid var(--color-border-secondary)", background: view === "edit" ? "var(--color-background-secondary)" : "transparent", color: "var(--color-text-primary)", cursor: "pointer" }}>
            <i className="ti ti-edit" style={{ marginRight: 6, fontSize: 14, verticalAlign: -2 }} aria-hidden />
            Edit
          </button>
          <button onClick={() => setView("preview")} style={{ padding: "8px 16px", fontSize: 13, borderRadius: 6, border: "1px solid var(--color-border-secondary)", background: view === "preview" ? "var(--color-background-secondary)" : "transparent", color: "var(--color-text-primary)", cursor: "pointer" }}>
            <i className="ti ti-eye" style={{ marginRight: 6, fontSize: 14, verticalAlign: -2 }} aria-hidden />
            Preview
          </button>
          <button onClick={handlePrint} style={{ padding: "8px 16px", fontSize: 13, borderRadius: 6, border: "1px solid var(--color-border-secondary)", background: "transparent", color: "var(--color-text-primary)", cursor: "pointer" }}>
            <i className="ti ti-printer" style={{ marginRight: 6, fontSize: 14, verticalAlign: -2 }} aria-hidden />
            Print / Save PDF
          </button>
        </div>
      </div>

      {view === "edit" ? (
        <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 24 }}>
          {/* Left panel */}
          <div>
            <Section title="Invoice details">
              <Input label="Invoice number" value={inv.number} onChange={(v) => set("number", v)} />
              <Input label="Invoice date" type="date" value={inv.date} onChange={(v) => set("date", v)} />
              <Input label="Due date" type="date" value={inv.dueDate} onChange={(v) => set("dueDate", v)} />
              <div style={{ marginBottom: 10 }}>
                <label style={{ display: "block", fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--color-text-secondary)", marginBottom: 4 }}>
                  Currency
                </label>
                <select
                  value={inv.currency}
                  onChange={(e) => set("currency", e.target.value)}
                  style={{ width: "100%", padding: "8px 10px", fontSize: 13, border: "1px solid var(--color-border-tertiary)", borderRadius: 6, background: "var(--color-background-primary)", color: "var(--color-text-primary)" }}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.code} — {c.name} ({c.symbol})</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={{ display: "block", fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--color-text-secondary)", marginBottom: 4 }}>
                  Logo / Brand image
                </label>
                <div
                  onClick={() => logoRef.current.click()}
                  style={{ border: "1.5px dashed var(--color-border-secondary)", borderRadius: 8, padding: "12px", cursor: "pointer", textAlign: "center", background: "var(--color-background-secondary)", minHeight: 72, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 6 }}
                >
                  {inv.logo ? (
                    <img src={inv.logo} alt="Logo" style={{ maxHeight: 56, maxWidth: "100%", objectFit: "contain" }} />
                  ) : (
                    <>
                      <i className="ti ti-upload" style={{ fontSize: 22, color: "var(--color-text-secondary)" }} aria-hidden />
                      <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>Click to upload logo</span>
                    </>
                  )}
                </div>
                <input ref={logoRef} type="file" accept="image/*" onChange={handleLogo} style={{ display: "none" }} />
                {inv.logo && (
                  <button onClick={() => set("logo", null)} style={{ marginTop: 6, fontSize: 12, color: "var(--color-text-danger)", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                    Remove image
                  </button>
                )}
              </div>
            </Section>

            <Section title="From (your business)">
              <Input label="Name / Company" value={inv.from.name} onChange={(v) => setParty("from", "name", v)} placeholder="Acme Ltd." />
              <Textarea label="Address" value={inv.from.address} onChange={(v) => setParty("from", "address", v)} rows={2} placeholder="123 Main St, City" />
              <Input label="Email" type="email" value={inv.from.email} onChange={(v) => setParty("from", "email", v)} placeholder="hello@acme.com" />
              <Input label="Phone" value={inv.from.phone} onChange={(v) => setParty("from", "phone", v)} placeholder="+255 712 000 000" />
            </Section>

            <Section title="Bill to (client)">
              <Input label="Name / Company" value={inv.to.name} onChange={(v) => setParty("to", "name", v)} placeholder="Client Corp" />
              <Textarea label="Address" value={inv.to.address} onChange={(v) => setParty("to", "address", v)} rows={2} placeholder="456 Client Ave, City" />
              <Input label="Email" type="email" value={inv.to.email} onChange={(v) => setParty("to", "email", v)} placeholder="billing@client.com" />
              <Input label="Phone" value={inv.to.phone} onChange={(v) => setParty("to", "phone", v)} />
            </Section>

            <Section title="Adjustments">
              <Input label="Discount (%)" type="number" value={inv.discountRate} onChange={(v) => set("discountRate", v)} />
              <Input label="Tax / VAT (%)" type="number" value={inv.taxRate} onChange={(v) => set("taxRate", v)} />
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                <input type="checkbox" id="paid" checked={inv.paid} onChange={(e) => set("paid", e.target.checked)} style={{ cursor: "pointer" }} />
                <label htmlFor="paid" style={{ fontSize: 13, cursor: "pointer" }}>Mark as paid</label>
              </div>
            </Section>

            <Section title="Notes">
              <Textarea value={inv.notes} onChange={(v) => set("notes", v)} rows={3} placeholder="Payment terms, bank details, thank-you note…" />
            </Section>
          </div>

          {/* Right panel — line items */}
          <div>
            <Section title="Line items">
              <div style={{ border: "0.5px solid var(--color-border-tertiary)", borderRadius: 10, overflow: "hidden" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 120px 120px 36px", gap: 0, background: "var(--color-background-secondary)", padding: "8px 12px", fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--color-text-secondary)" }}>
                  <span>Description</span>
                  <span style={{ textAlign: "center" }}>Qty</span>
                  <span style={{ textAlign: "right" }}>Rate</span>
                  <span style={{ textAlign: "right" }}>Amount</span>
                  <span />
                </div>
                {inv.items.map((item, idx) => (
                  <div key={item.id} style={{ display: "grid", gridTemplateColumns: "1fr 80px 120px 120px 36px", gap: 0, borderTop: "0.5px solid var(--color-border-tertiary)", padding: "8px 12px", alignItems: "center" }}>
                    <input
                      value={item.description}
                      onChange={(e) => setItem(item.id, "description", e.target.value)}
                      placeholder={`Item ${idx + 1}`}
                      style={{ border: "none", background: "transparent", fontSize: 13, color: "var(--color-text-primary)", width: "100%", outline: "none", padding: "4px 0" }}
                    />
                    <input
                      type="number"
                      value={item.qty}
                      onChange={(e) => setItem(item.id, "qty", e.target.value)}
                      style={{ border: "none", background: "transparent", fontSize: 13, color: "var(--color-text-primary)", width: "100%", outline: "none", textAlign: "center", padding: "4px 0" }}
                    />
                    <input
                      type="number"
                      value={item.rate}
                      onChange={(e) => setItem(item.id, "rate", e.target.value)}
                      style={{ border: "none", background: "transparent", fontSize: 13, color: "var(--color-text-primary)", width: "100%", outline: "none", textAlign: "right", padding: "4px 0" }}
                    />
                    <span style={{ fontSize: 13, textAlign: "right", color: "var(--color-text-secondary)" }}>
                      {fmt(Number(item.qty) * Number(item.rate), inv.currency)}
                    </span>
                    <button onClick={() => removeItem(item.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)", padding: 4, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <i className="ti ti-x" style={{ fontSize: 14 }} aria-hidden />
                    </button>
                  </div>
                ))}
                <div style={{ borderTop: "0.5px solid var(--color-border-tertiary)", padding: "8px 12px" }}>
                  <button onClick={addItem} style={{ fontSize: 13, background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)", padding: 0, display: "flex", alignItems: "center", gap: 4 }}>
                    <i className="ti ti-plus" style={{ fontSize: 14 }} aria-hidden />
                    Add line item
                  </button>
                </div>
              </div>

              {/* Totals */}
              <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
                <div style={{ width: 280 }}>
                  {[
                    { label: "Subtotal", value: fmt(subtotal, inv.currency) },
                    inv.discountRate > 0 && { label: `Discount (${inv.discountRate}%)`, value: `− ${fmt(discount, inv.currency)}` },
                    inv.taxRate > 0 && { label: `Tax / VAT (${inv.taxRate}%)`, value: fmt(tax, inv.currency) },
                  ].filter(Boolean).map((row) => (
                    <div key={row.label} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 13, color: "var(--color-text-secondary)", borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                      <span>{row.label}</span>
                      <span>{row.value}</span>
                    </div>
                  ))}
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0 0", fontSize: 16, fontWeight: 500 }}>
                    <span>Total</span>
                    <span>{fmt(total, inv.currency)}</span>
                  </div>
                  {inv.paid && (
                    <div style={{ marginTop: 8, background: "var(--color-background-success)", color: "var(--color-text-success)", fontSize: 12, fontWeight: 600, textAlign: "center", padding: "4px 10px", borderRadius: 20, letterSpacing: "0.08em" }}>
                      PAID
                    </div>
                  )}
                </div>
              </div>
            </Section>
          </div>
        </div>
      ) : (
        /* ---- PREVIEW ---- */
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 12, padding: "40px 48px", maxWidth: 740, margin: "0 auto" }}>
          {/* Invoice top */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 40 }}>
            <div>
              {inv.logo && <img src={inv.logo} alt="Logo" style={{ maxHeight: 64, maxWidth: 200, objectFit: "contain", marginBottom: 12 }} />}
              <p style={{ fontSize: 28, fontWeight: 500, margin: 0, letterSpacing: "-0.02em" }}>INVOICE</p>
              <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "4px 0 0" }}>{inv.number}</p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "0 0 2px" }}>Date: <strong>{inv.date}</strong></p>
              <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "0 0 2px" }}>Due: <strong>{inv.dueDate}</strong></p>
              <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: 0 }}>Currency: <strong>{inv.currency}</strong></p>
              {inv.paid && (
                <div style={{ marginTop: 10, background: "#d1fae5", color: "#065f46", fontSize: 11, fontWeight: 700, padding: "3px 12px", borderRadius: 20, display: "inline-block", letterSpacing: "0.1em" }}>
                  PAID
                </div>
              )}
            </div>
          </div>

          {/* Parties */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, marginBottom: 36 }}>
            {[{ label: "From", party: inv.from }, { label: "Bill to", party: inv.to }].map(({ label, party }) => (
              <div key={label}>
                <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-text-secondary)", margin: "0 0 8px" }}>{label}</p>
                <p style={{ fontSize: 14, fontWeight: 500, margin: "0 0 2px" }}>{party.name || "—"}</p>
                {party.address && <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "0 0 2px", whiteSpace: "pre-line" }}>{party.address}</p>}
                {party.email && <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "0 0 2px" }}>{party.email}</p>}
                {party.phone && <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: 0 }}>{party.phone}</p>}
              </div>
            ))}
          </div>

          {/* Items table */}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 24 }}>
            <thead>
              <tr style={{ background: "var(--color-background-secondary)" }}>
                {["Description", "Qty", "Rate", "Amount"].map((h, i) => (
                  <th key={h} style={{ padding: "8px 10px", textAlign: i === 0 ? "left" : "right", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--color-text-secondary)", borderBottom: "0.5px solid var(--color-border-tertiary)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inv.items.map((item) => (
                <tr key={item.id} style={{ borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                  <td style={{ padding: "10px 10px" }}>{item.description || "—"}</td>
                  <td style={{ padding: "10px 10px", textAlign: "right", color: "var(--color-text-secondary)" }}>{item.qty}</td>
                  <td style={{ padding: "10px 10px", textAlign: "right", color: "var(--color-text-secondary)" }}>{fmt(Number(item.rate), inv.currency)}</td>
                  <td style={{ padding: "10px 10px", textAlign: "right", fontWeight: 500 }}>{fmt(Number(item.qty) * Number(item.rate), inv.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 32 }}>
            <div style={{ width: 260 }}>
              {[
                { label: "Subtotal", value: fmt(subtotal, inv.currency) },
                inv.discountRate > 0 && { label: `Discount (${inv.discountRate}%)`, value: `− ${fmt(discount, inv.currency)}` },
                inv.taxRate > 0 && { label: `Tax / VAT (${inv.taxRate}%)`, value: fmt(tax, inv.currency) },
              ].filter(Boolean).map((r) => (
                <div key={r.label} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", fontSize: 13, color: "var(--color-text-secondary)", borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
                  <span>{r.label}</span>
                  <span>{r.value}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0 0", fontSize: 17, fontWeight: 500 }}>
                <span>Total</span>
                <span>{fmt(total, inv.currency)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {inv.notes && (
            <div style={{ borderTop: "0.5px solid var(--color-border-tertiary)", paddingTop: 20 }}>
              <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-text-secondary)", margin: "0 0 6px" }}>Notes</p>
              <p style={{ fontSize: 13, color: "var(--color-text-secondary)", whiteSpace: "pre-line", margin: 0 }}>{inv.notes}</p>
            </div>
          )}
        </div>
      )}

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #invoice-preview, #invoice-preview * { visibility: visible; }
        }
        input[type=number]::-webkit-inner-spin-button { opacity: 0.3; }
      `}</style>
    </div>
  );
}
