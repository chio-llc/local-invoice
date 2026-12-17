export type LineItem = {
  id: string
  description: string
  quantity: string
  rate: string
}

export type InvoiceDraft = {
  kind: "invoice" | "receipt"
  businessName: string
  businessEmail: string
  businessPhone: string
  businessAddress: string
  logoDataUrl: string | null
  clientName: string
  clientEmail: string
  clientAddress: string
  number: string
  issuedOn: string
  dueOn: string
  taxPercent: string
  notes: string
  lines: LineItem[]
}

const STORAGE_KEY = "local-invoice-v1"

export function formatMoney(cents: number): string {
  const sign = cents < 0 ? "-" : ""
  return `${sign}$${(Math.abs(Math.round(cents)) / 100).toFixed(2)}`
}

export function emptyDraft(now = new Date()): InvoiceDraft {
  const issued = now.toISOString().slice(0, 10)
  const due = new Date(now)
  due.setUTCDate(due.getUTCDate() + 14)
  return {
    kind: "invoice",
    businessName: "",
    businessEmail: "",
    businessPhone: "",
    businessAddress: "",
    logoDataUrl: null,
    clientName: "",
    clientEmail: "",
    clientAddress: "",
    number: "1001",
    issuedOn: issued,
    dueOn: due.toISOString().slice(0, 10),
    taxPercent: "0",
    notes: "Thank you.",
    lines: [{ id: crypto.randomUUID(), description: "", quantity: "1", rate: "" }],
  }
}

function isLine(value: unknown): value is LineItem {
  if (!value || typeof value !== "object") return false
  const line = value as LineItem
  return (
    typeof line.id === "string" &&
    typeof line.description === "string" &&
    typeof line.quantity === "string" &&
    typeof line.rate === "string"
  )
}

export function loadDraft(): InvoiceDraft {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyDraft()
    const parsed = JSON.parse(raw) as Partial<InvoiceDraft>
    const base = emptyDraft()
    const lines = Array.isArray(parsed.lines) ? parsed.lines.filter(isLine) : []
    return {
      ...base,
      ...parsed,
      kind: parsed.kind === "receipt" ? "receipt" : "invoice",
      logoDataUrl: typeof parsed.logoDataUrl === "string" ? parsed.logoDataUrl : null,
      lines: lines.length > 0 ? lines : base.lines,
    }
  } catch {
    return emptyDraft()
  }
}

export function saveDraft(draft: InvoiceDraft) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
}

export function lineCents(line: LineItem): number | null {
  if (!line.description.trim() && !line.quantity.trim() && !line.rate.trim()) return 0
  const quantity = Number(line.quantity)
  const rate = Number(line.rate.replace(/[$,\s]/g, ""))
  if (!Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(rate) || rate < 0) return null
  return Math.round(quantity * Math.round(rate * 100))
}

export type Totals = {
  rows: { line: LineItem; cents: number | null }[]
  subtotalCents: number
  taxCents: number
  totalCents: number
}

export function summarize(draft: InvoiceDraft): Totals {
  const rows = draft.lines.map((line) => ({ line, cents: lineCents(line) }))
  const subtotalCents = rows.reduce((sum, row) => sum + (row.cents ?? 0), 0)
  const percent = Number(draft.taxPercent)
  const taxCents = Number.isFinite(percent) && percent > 0 ? Math.round((subtotalCents * percent) / 100) : 0
  return { rows, subtotalCents, taxCents, totalCents: subtotalCents + taxCents }
}
