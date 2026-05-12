import { useState, useRef, useEffect, useCallback } from "react";
import { CURRENCIES, createDefaultInvoice, createDraft, defaultItem, genId } from "./invoiceModel.js";
import {
  buildExportBlob,
  loadPersistedState,
  parseImportFile,
  writePersistedState,
} from "./invoiceStorage.js";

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

function IconEdit({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function IconEye({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconPrinter({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

function IconDownload({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function IconUpload({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function IconPlus({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function IconX({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

const Input = ({ label, value, onChange, type = "text", placeholder = "" }) => (
  <div style={{ marginBottom: 10 }}>
    {label && (
      <label
        style={{
          display: "block",
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: "var(--color-text-secondary)",
          marginBottom: 4,
        }}
      >
        {label}
      </label>
    )}
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        width: "100%",
        boxSizing: "border-box",
        padding: "8px 10px",
        fontSize: 13,
        border: "1px solid var(--color-border-tertiary)",
        borderRadius: 6,
        background: "var(--color-background-primary)",
        color: "var(--color-text-primary)",
      }}
    />
  </div>
);

const Textarea = ({ label, value, onChange, rows = 3, placeholder = "" }) => (
  <div style={{ marginBottom: 10 }}>
    {label && (
      <label
        style={{
          display: "block",
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: "var(--color-text-secondary)",
          marginBottom: 4,
        }}
      >
        {label}
      </label>
    )}
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      placeholder={placeholder}
      style={{
        width: "100%",
        boxSizing: "border-box",
        padding: "8px 10px",
        fontSize: 13,
        border: "1px solid var(--color-border-tertiary)",
        borderRadius: 6,
        background: "var(--color-background-primary)",
        color: "var(--color-text-primary)",
        resize: "vertical",
      }}
    />
  </div>
);

const Section = ({ title, children }) => (
  <div style={{ marginBottom: 24 }}>
    <p
      style={{
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        color: "var(--color-text-secondary)",
        margin: "0 0 12px",
        borderBottom: "0.5px solid var(--color-border-tertiary)",
        paddingBottom: 6,
      }}
    >
      {title}
    </p>
    {children}
  </div>
);

const btnBase = {
  padding: "8px 16px",
  fontSize: 13,
  borderRadius: 6,
  border: "1px solid var(--color-border-secondary)",
  color: "var(--color-text-primary)",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
};

export default function InvoiceGenerator() {
  const initOnce = useRef(null);
  const [drafts, setDrafts] = useState(() => {
    if (!initOnce.current) initOnce.current = loadPersistedState();
    return initOnce.current.drafts;
  });
  const [activeDraftId, setActiveDraftId] = useState(() => {
    if (!initOnce.current) initOnce.current = loadPersistedState();
    return initOnce.current.activeDraftId;
  });
  const [view, setView] = useState("edit");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [storageError, setStorageError] = useState(null);
  const logoRef = useRef(null);
  const importRef = useRef(null);
  const saveTimerRef = useRef(null);
  const printPendingRef = useRef(false);
  const pdfPendingRef = useRef(false);

  const inv =
    drafts.find((d) => d.id === activeDraftId)?.inv ?? createDefaultInvoice();

  const setInv = useCallback((arg) => {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== activeDraftId) return d;
        const nextInv = typeof arg === "function" ? arg(d.inv) : { ...d.inv, ...arg };
        return {
          ...d,
          inv: nextInv,
          updatedAt: new Date().toISOString(),
          label: nextInv.number?.trim() || "Untitled",
        };
      }),
    );
  }, [activeDraftId]);

  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const result = writePersistedState(drafts, activeDraftId);
      if (!result.ok) {
        setStorageError(
          "Could not auto-save (storage may be full). Export a JSON backup or remove the logo image.",
        );
      } else {
        setStorageError(null);
      }
    }, 650);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [drafts, activeDraftId]);

  const selectDraft = (id) => {
    if (id === activeDraftId) return;
    setActiveDraftId(id);
    setView("edit");
  };

  const addNewDraft = () => {
    const d = createDraft();
    setDrafts((prev) => [...prev, d]);
    setActiveDraftId(d.id);
    setView("edit");
  };

  const duplicateActiveDraft = () => {
    const cur = drafts.find((d) => d.id === activeDraftId);
    if (!cur) return;
    const invCopy = JSON.parse(JSON.stringify(cur.inv));
    invCopy.items = invCopy.items.map((it) => ({ ...it, id: genId() }));
    const baseNum = String(invCopy.number || "INV").trim() || "INV";
    invCopy.number = `${baseNum}-copy`;
    const copy = {
      id: genId(),
      label: invCopy.number,
      updatedAt: new Date().toISOString(),
      inv: invCopy,
    };
    setDrafts((prev) => [...prev, copy]);
    setActiveDraftId(copy.id);
    setView("edit");
  };

  const deleteActiveDraft = () => {
    if (drafts.length <= 1) return;
    const idx = drafts.findIndex((d) => d.id === activeDraftId);
    const next = drafts.filter((d) => d.id !== activeDraftId);
    const nextActive = next[Math.max(0, idx - 1)] ?? next[0];
    setDrafts(next);
    setActiveDraftId(nextActive.id);
    setView("edit");
  };

  const exportJsonFile = () => {
    const blob = new Blob([buildExportBlob(drafts, activeDraftId)], { type: "application/json" });
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = `invoice-drafts-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImportJson = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const res = parseImportFile(text);
      if (!res.ok) {
        window.alert(res.error);
        return;
      }
      setDrafts(res.drafts);
      setActiveDraftId(res.activeDraftId);
      setStorageError(null);
      writePersistedState(res.drafts, res.activeDraftId);
      setView("edit");
    } catch (err) {
      console.error("[InvoiceGenerator] import failed", err);
      window.alert("Could not read that file.");
    }
  };

  const set = (key, val) => setInv((p) => ({ ...p, [key]: val }));
  const setParty = (party, key, val) =>
    setInv((p) => ({ ...p, [party]: { ...p[party], [key]: val } }));
  const setItem = (id, key, val) =>
    setInv((p) => ({
      ...p,
      items: p.items.map((it) => (it.id === id ? { ...it, [key]: val } : it)),
    }));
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

  const runPdfExport = useCallback(async () => {
    const el = document.getElementById("invoice-preview");
    if (!el) {
      console.error("[InvoiceGenerator] PDF export: missing #invoice-preview");
      return;
    }
    setPdfBusy(true);
    try {
      const { exportInvoicePdf } = await import("./exportInvoicePdf.js");
      await exportInvoicePdf(el, { invoiceNumber: inv.number });
    } catch (err) {
      console.error("[InvoiceGenerator] PDF export failed", err);
    } finally {
      setPdfBusy(false);
    }
  }, [inv.number]);

  const handleDownloadPdf = () => {
    if (view !== "preview") {
      pdfPendingRef.current = true;
      setView("preview");
      return;
    }
    void runPdfExport();
  };

  const handlePrint = () => {
    printPendingRef.current = true;
    setView("preview");
  };

  useEffect(() => {
    if (view !== "preview") return;
    if (!printPendingRef.current && !pdfPendingRef.current) return;
    let canceled = false;
    const outer = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (canceled) return;
        if (printPendingRef.current) {
          printPendingRef.current = false;
          window.print();
          return;
        }
        if (pdfPendingRef.current) {
          pdfPendingRef.current = false;
          void runPdfExport();
        }
      });
    });
    return () => {
      canceled = true;
      window.cancelAnimationFrame(outer);
    };
  }, [view, runPdfExport]);

  return (
    <div
      style={{
        fontFamily: "var(--font-sans)",
        color: "var(--color-text-primary)",
        maxWidth: 900,
        margin: "0 auto",
        padding: "1.5rem 1rem",
      }}
    >
      <h1 className="sr-only invoice-no-print">Invoice Generator</h1>

      <div
        className="invoice-no-print"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <p style={{ fontSize: 20, fontWeight: 500, margin: 0 }}>Invoice generator</p>
          <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "2px 0 0" }}>
            Preview your invoice, download a clean PDF, or use Print for paper
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setView("edit")}
            style={{
              ...btnBase,
              background: view === "edit" ? "var(--color-background-secondary)" : "transparent",
            }}
          >
            <span className="icon-btn">
              <IconEdit />
            </span>
            Edit
          </button>
          <button
            type="button"
            onClick={() => setView("preview")}
            style={{
              ...btnBase,
              background: view === "preview" ? "var(--color-background-secondary)" : "transparent",
            }}
          >
            <span className="icon-btn">
              <IconEye />
            </span>
            Preview
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={pdfBusy}
            style={{
              ...btnBase,
              background: "var(--color-background-secondary)",
              opacity: pdfBusy ? 0.65 : 1,
              cursor: pdfBusy ? "wait" : "pointer",
            }}
          >
            <span className="icon-btn">
              <IconDownload />
            </span>
            {pdfBusy ? "Building PDF…" : "Download PDF"}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            style={{ ...btnBase, background: "transparent" }}
            title="Opens the system print dialog. “Save as PDF” there may add page URL, title, and date in the margins — use Download PDF for a clean file."
          >
            <span className="icon-btn">
              <IconPrinter />
            </span>
            Print
          </button>
        </div>
      </div>

      <div
        className="invoice-no-print"
        style={{
          marginBottom: 20,
          padding: "12px 14px",
          borderRadius: 10,
          border: "1px solid var(--color-border-tertiary)",
          background: "var(--color-background-secondary)",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, rowGap: 10 }}>
          <label htmlFor="draft-select" style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
            Saved draft
          </label>
          <select
            id="draft-select"
            value={activeDraftId}
            onChange={(e) => selectDraft(e.target.value)}
            style={{
              minWidth: 220,
              maxWidth: "100%",
              padding: "8px 10px",
              fontSize: 13,
              borderRadius: 6,
              border: "1px solid var(--color-border-tertiary)",
              background: "var(--color-background-primary)",
              color: "var(--color-text-primary)",
            }}
          >
            {[...drafts]
              .slice()
              .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
              .map((d) => (
              <option key={d.id} value={d.id}>
                {d.label} · {new Date(d.updatedAt).toLocaleString()}
              </option>
            ))}
          </select>
          <button type="button" onClick={addNewDraft} style={{ ...btnBase, background: "transparent" }}>
            New draft
          </button>
          <button type="button" onClick={duplicateActiveDraft} style={{ ...btnBase, background: "transparent" }}>
            Duplicate
          </button>
          <button
            type="button"
            onClick={deleteActiveDraft}
            disabled={drafts.length <= 1}
            style={{
              ...btnBase,
              background: "transparent",
              opacity: drafts.length <= 1 ? 0.45 : 1,
              cursor: drafts.length <= 1 ? "not-allowed" : "pointer",
            }}
          >
            Delete
          </button>
          <button type="button" onClick={exportJsonFile} style={{ ...btnBase, background: "transparent" }}>
            Export JSON
          </button>
          <button type="button" onClick={() => importRef.current?.click()} style={{ ...btnBase, background: "transparent" }}>
            Import JSON
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            onChange={onImportJson}
            style={{ display: "none" }}
          />
        </div>
        <p
          style={{
            fontSize: 11,
            color: "var(--color-text-secondary)",
            margin: "10px 0 0",
            maxWidth: 720,
            lineHeight: 1.45,
          }}
        >
          Drafts auto-save in this browser. Export JSON for a backup or to open your invoices on another device.
        </p>
        {storageError ? (
          <p style={{ fontSize: 12, color: "var(--color-text-danger)", margin: "8px 0 0", fontWeight: 500 }}>{storageError}</p>
        ) : null}
      </div>

      {view === "edit" ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 280px) 1fr",
            gap: 24,
          }}
          className="invoice-edit-grid"
        >
          <div>
            <Section title="Invoice details">
              <Input label="Invoice number" value={inv.number} onChange={(v) => set("number", v)} />
              <Input label="Invoice date" type="date" value={inv.date} onChange={(v) => set("date", v)} />
              <Input label="Due date" type="date" value={inv.dueDate} onChange={(v) => set("dueDate", v)} />
              <div style={{ marginBottom: 10 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: "var(--color-text-secondary)",
                    marginBottom: 4,
                  }}
                >
                  Currency
                </label>
                <select
                  value={inv.currency}
                  onChange={(e) => set("currency", e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    fontSize: 13,
                    border: "1px solid var(--color-border-tertiary)",
                    borderRadius: 6,
                    background: "var(--color-background-primary)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: 10 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: "var(--color-text-secondary)",
                    marginBottom: 4,
                  }}
                >
                  Logo / Brand image
                </label>
                <div
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      logoRef.current?.click();
                    }
                  }}
                  onClick={() => logoRef.current?.click()}
                  style={{
                    border: "1.5px dashed var(--color-border-secondary)",
                    borderRadius: 8,
                    padding: "12px",
                    cursor: "pointer",
                    textAlign: "center",
                    background: "var(--color-background-secondary)",
                    minHeight: 72,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  {inv.logo ? (
                    <img src={inv.logo} alt="Logo" style={{ maxHeight: 56, maxWidth: "100%", objectFit: "contain" }} />
                  ) : (
                    <>
                      <span style={{ color: "var(--color-text-secondary)" }}>
                        <IconUpload />
                      </span>
                      <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>Click to upload logo</span>
                    </>
                  )}
                </div>
                <input ref={logoRef} type="file" accept="image/*" onChange={handleLogo} style={{ display: "none" }} />
                {inv.logo && (
                  <button
                    type="button"
                    onClick={() => set("logo", null)}
                    style={{
                      marginTop: 6,
                      fontSize: 12,
                      color: "var(--color-text-danger)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    Remove image
                  </button>
                )}
              </div>
            </Section>

            <Section title="From (your business)">
              <Input
                label="Name / Company"
                value={inv.from.name}
                onChange={(v) => setParty("from", "name", v)}
                placeholder="Acme Ltd."
              />
              <Textarea
                label="Address"
                value={inv.from.address}
                onChange={(v) => setParty("from", "address", v)}
                rows={2}
                placeholder="123 Main St, City"
              />
              <Input
                label="Email"
                type="email"
                value={inv.from.email}
                onChange={(v) => setParty("from", "email", v)}
                placeholder="hello@acme.com"
              />
              <Input
                label="Phone"
                value={inv.from.phone}
                onChange={(v) => setParty("from", "phone", v)}
                placeholder="+255 712 000 000"
              />
            </Section>

            <Section title="Bill to (client)">
              <Input
                label="Name / Company"
                value={inv.to.name}
                onChange={(v) => setParty("to", "name", v)}
                placeholder="Client Corp"
              />
              <Textarea
                label="Address"
                value={inv.to.address}
                onChange={(v) => setParty("to", "address", v)}
                rows={2}
                placeholder="456 Client Ave, City"
              />
              <Input
                label="Email"
                type="email"
                value={inv.to.email}
                onChange={(v) => setParty("to", "email", v)}
                placeholder="billing@client.com"
              />
              <Input label="Phone" value={inv.to.phone} onChange={(v) => setParty("to", "phone", v)} />
            </Section>

            <Section title="Adjustments">
              <Input label="Discount (%)" type="number" value={inv.discountRate} onChange={(v) => set("discountRate", v)} />
              <Input label="Tax / VAT (%)" type="number" value={inv.taxRate} onChange={(v) => set("taxRate", v)} />
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                <input
                  type="checkbox"
                  id="paid"
                  checked={inv.paid}
                  onChange={(e) => set("paid", e.target.checked)}
                  style={{ cursor: "pointer" }}
                />
                <label htmlFor="paid" style={{ fontSize: 13, cursor: "pointer" }}>
                  Mark as paid
                </label>
              </div>
            </Section>

            <Section title="Notes">
              <Textarea
                value={inv.notes}
                onChange={(v) => set("notes", v)}
                rows={3}
                placeholder="Payment terms, bank details, thank-you note…"
              />
            </Section>
          </div>

          <div>
            <Section title="Line items">
              <div style={{ border: "0.5px solid var(--color-border-tertiary)", borderRadius: 10, overflow: "hidden" }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 80px 120px 120px 36px",
                    gap: 0,
                    background: "var(--color-background-secondary)",
                    padding: "8px 12px",
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: "var(--color-text-secondary)",
                  }}
                  className="line-items-header"
                >
                  <span>Description</span>
                  <span style={{ textAlign: "center" }}>Qty</span>
                  <span style={{ textAlign: "right" }}>Rate</span>
                  <span style={{ textAlign: "right" }}>Amount</span>
                  <span />
                </div>
                {inv.items.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 80px 120px 120px 36px",
                      gap: 0,
                      borderTop: "0.5px solid var(--color-border-tertiary)",
                      padding: "8px 12px",
                      alignItems: "center",
                    }}
                    className="line-item-row"
                  >
                    <input
                      value={item.description}
                      onChange={(e) => setItem(item.id, "description", e.target.value)}
                      placeholder={`Item ${idx + 1}`}
                      style={{
                        border: "none",
                        background: "transparent",
                        fontSize: 13,
                        color: "var(--color-text-primary)",
                        width: "100%",
                        outline: "none",
                        padding: "4px 0",
                      }}
                    />
                    <input
                      type="number"
                      value={item.qty}
                      onChange={(e) => setItem(item.id, "qty", e.target.value)}
                      style={{
                        border: "none",
                        background: "transparent",
                        fontSize: 13,
                        color: "var(--color-text-primary)",
                        width: "100%",
                        outline: "none",
                        textAlign: "center",
                        padding: "4px 0",
                      }}
                    />
                    <input
                      type="number"
                      value={item.rate}
                      onChange={(e) => setItem(item.id, "rate", e.target.value)}
                      style={{
                        border: "none",
                        background: "transparent",
                        fontSize: 13,
                        color: "var(--color-text-primary)",
                        width: "100%",
                        outline: "none",
                        textAlign: "right",
                        padding: "4px 0",
                      }}
                    />
                    <span style={{ fontSize: 13, textAlign: "right", color: "var(--color-text-secondary)" }}>
                      {fmt(Number(item.qty) * Number(item.rate), inv.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      title="Remove line"
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--color-text-secondary)",
                        padding: 4,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <IconX />
                    </button>
                  </div>
                ))}
                <div style={{ borderTop: "0.5px solid var(--color-border-tertiary)", padding: "8px 12px" }}>
                  <button
                    type="button"
                    onClick={addItem}
                    style={{
                      fontSize: 13,
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "var(--color-text-secondary)",
                      padding: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <IconPlus />
                    Add line item
                  </button>
                </div>
              </div>

              <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
                <div style={{ width: 280, maxWidth: "100%" }}>
                  {[
                    { label: "Subtotal", value: fmt(subtotal, inv.currency) },
                    Number(inv.discountRate) > 0 && {
                      label: `Discount (${inv.discountRate}%)`,
                      value: `− ${fmt(discount, inv.currency)}`,
                    },
                    Number(inv.taxRate) > 0 && { label: `Tax / VAT (${inv.taxRate}%)`, value: fmt(tax, inv.currency) },
                  ]
                    .filter(Boolean)
                    .map((row) => (
                      <div
                        key={row.label}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          padding: "5px 0",
                          fontSize: 13,
                          color: "var(--color-text-secondary)",
                          borderBottom: "0.5px solid var(--color-border-tertiary)",
                        }}
                      >
                        <span>{row.label}</span>
                        <span>{row.value}</span>
                      </div>
                    ))}
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0 0", fontSize: 16, fontWeight: 500 }}>
                    <span>Total</span>
                    <span>{fmt(total, inv.currency)}</span>
                  </div>
                  {inv.paid && (
                    <div
                      style={{
                        marginTop: 8,
                        background: "var(--color-background-success)",
                        color: "var(--color-text-success)",
                        fontSize: 12,
                        fontWeight: 600,
                        textAlign: "center",
                        padding: "4px 10px",
                        borderRadius: 20,
                        letterSpacing: "0.08em",
                      }}
                    >
                      PAID
                    </div>
                  )}
                </div>
              </div>
            </Section>
          </div>
        </div>
      ) : (
        <div
          id="invoice-preview"
          className="invoice-preview-sheet"
          style={{
            borderRadius: 12,
            padding: "40px 48px",
            maxWidth: 740,
            margin: "0 auto",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 40 }}>
            <div>
              {inv.logo && (
                <img src={inv.logo} alt="Logo" style={{ maxHeight: 64, maxWidth: 200, objectFit: "contain", marginBottom: 12 }} />
              )}
              <p style={{ fontSize: 28, fontWeight: 500, margin: 0, letterSpacing: "-0.02em" }}>INVOICE</p>
              <p className="invoice-muted" style={{ fontSize: 13, margin: "4px 0 0" }}>
                {inv.number}
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p className="invoice-muted" style={{ fontSize: 13, margin: "0 0 2px" }}>
                Date: <strong style={{ color: "#0f172a" }}>{inv.date}</strong>
              </p>
              <p className="invoice-muted" style={{ fontSize: 13, margin: "0 0 2px" }}>
                Due: <strong style={{ color: "#0f172a" }}>{inv.dueDate}</strong>
              </p>
              <p className="invoice-muted" style={{ fontSize: 13, margin: 0 }}>
                Currency: <strong style={{ color: "#0f172a" }}>{inv.currency}</strong>
              </p>
              {inv.paid && (
                <div
                  style={{
                    marginTop: 10,
                    background: "#d1fae5",
                    color: "#065f46",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 12px",
                    borderRadius: 20,
                    display: "inline-block",
                    letterSpacing: "0.1em",
                  }}
                >
                  PAID
                </div>
              )}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, marginBottom: 36 }}>
            {[
              { label: "From", party: inv.from },
              { label: "Bill to", party: inv.to },
            ].map(({ label, party }) => (
              <div key={label}>
                <p
                  className="invoice-muted"
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    margin: "0 0 8px",
                  }}
                >
                  {label}
                </p>
                <p style={{ fontSize: 14, fontWeight: 500, margin: "0 0 2px" }}>{party.name || "—"}</p>
                {party.address && (
                  <p className="invoice-muted" style={{ fontSize: 13, margin: "0 0 2px", whiteSpace: "pre-line" }}>
                    {party.address}
                  </p>
                )}
                {party.email && (
                  <p className="invoice-muted" style={{ fontSize: 13, margin: "0 0 2px" }}>
                    {party.email}
                  </p>
                )}
                {party.phone && (
                  <p className="invoice-muted" style={{ fontSize: 13, margin: 0 }}>
                    {party.phone}
                  </p>
                )}
              </div>
            ))}
          </div>

          <table className="invoice-preview-table">
            <thead>
              <tr>
                {["Description", "Qty", "Rate", "Amount"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inv.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.description || "—"}</td>
                  <td className="invoice-muted">{item.qty}</td>
                  <td className="invoice-muted">{fmt(Number(item.rate), inv.currency)}</td>
                  <td style={{ fontWeight: 500 }}>{fmt(Number(item.qty) * Number(item.rate), inv.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 32 }}>
            <div style={{ width: 260 }}>
              {[
                { label: "Subtotal", value: fmt(subtotal, inv.currency) },
                Number(inv.discountRate) > 0 && {
                  label: `Discount (${inv.discountRate}%)`,
                  value: `− ${fmt(discount, inv.currency)}`,
                },
                Number(inv.taxRate) > 0 && { label: `Tax / VAT (${inv.taxRate}%)`, value: fmt(tax, inv.currency) },
              ]
                .filter(Boolean)
                .map((r) => (
                  <div
                    key={r.label}
                    className="invoice-muted"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "4px 0",
                      fontSize: 13,
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <span>{r.label}</span>
                    <span>{r.value}</span>
                  </div>
                ))}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "12px 0 0",
                  marginTop: 4,
                  fontSize: 17,
                  fontWeight: 600,
                  borderTop: "2px solid #0f172a",
                }}
              >
                <span>Total</span>
                <span>{fmt(total, inv.currency)}</span>
              </div>
            </div>
          </div>

          {inv.notes && (
            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 20 }}>
              <p
                className="invoice-muted"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  margin: "0 0 6px",
                }}
              >
                Notes
              </p>
              <p className="invoice-muted" style={{ fontSize: 13, whiteSpace: "pre-line", margin: 0 }}>
                {inv.notes}
              </p>
            </div>
          )}
        </div>
      )}

      <style>{`
        input[type=number]::-webkit-inner-spin-button { opacity: 0.3; }
        @media (max-width: 720px) {
          .invoice-edit-grid {
            grid-template-columns: 1fr !important;
          }
          .line-items-header,
          .line-item-row {
            grid-template-columns: 1fr 56px 72px 72px 32px !important;
            font-size: 10px !important;
          }
        }
      `}</style>
    </div>
  );
}
