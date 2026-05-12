import { createDraft, normalizeInvoice } from "./invoiceModel.js";

export const STORAGE_KEY = "invoice_generator_drafts_v1";

function safeParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function normalizeDraft(d) {
  if (!d || typeof d !== "object") return null;
  const id = typeof d.id === "string" && d.id.length ? d.id : null;
  if (!id) return null;
  const inv = normalizeInvoice(d.inv);
  return {
    id,
    label: typeof d.label === "string" && d.label.trim() ? d.label.trim() : inv.number || "Untitled",
    updatedAt: typeof d.updatedAt === "string" ? d.updatedAt : new Date().toISOString(),
    inv,
  };
}

/** @returns {{ drafts: object[], activeDraftId: string }} */
export function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const d = createDraft();
      return { drafts: [d], activeDraftId: d.id };
    }
    const data = safeParse(raw);
    if (!data || !Array.isArray(data.drafts) || data.drafts.length === 0) {
      const d = createDraft();
      return { drafts: [d], activeDraftId: d.id };
    }
    const drafts = data.drafts.map(normalizeDraft).filter(Boolean);
    if (drafts.length === 0) {
      const d = createDraft();
      return { drafts: [d], activeDraftId: d.id };
    }
    const activeDraftId =
      typeof data.activeDraftId === "string" && drafts.some((x) => x.id === data.activeDraftId)
        ? data.activeDraftId
        : drafts[0].id;
    return { drafts, activeDraftId };
  } catch (err) {
    console.error("[invoiceStorage] load failed", err);
    const d = createDraft();
    return { drafts: [d], activeDraftId: d.id };
  }
}

export function writePersistedState(drafts, activeDraftId) {
  try {
    const payload = JSON.stringify({
      version: 1,
      activeDraftId,
      drafts,
    });
    localStorage.setItem(STORAGE_KEY, payload);
    return { ok: true };
  } catch (err) {
    console.error("[invoiceStorage] save failed", err);
    return { ok: false, error: err };
  }
}

/** Full app state blob for JSON file export/import. */
export function buildExportBlob(drafts, activeDraftId) {
  return JSON.stringify({ version: 1, activeDraftId, drafts }, null, 2);
}

export function parseImportFile(text) {
  const data = safeParse(text);
  if (!data || !Array.isArray(data.drafts)) return { ok: false, error: "Invalid file: missing drafts array." };
  const drafts = data.drafts.map(normalizeDraft).filter(Boolean);
  if (drafts.length === 0) return { ok: false, error: "No valid drafts in file." };
  const activeDraftId =
    typeof data.activeDraftId === "string" && drafts.some((x) => x.id === data.activeDraftId)
      ? data.activeDraftId
      : drafts[0].id;
  return { ok: true, drafts, activeDraftId };
}
