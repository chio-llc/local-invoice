import { Plus, Trash2 } from "lucide-react"
import { useEffect, useState, type ComponentProps } from "react"

import { DonateButton } from "@/components/DonateButton"
import { ShareButton } from "@/components/ShareButton"
import { StepList, type GuideStep } from "@/components/StepList"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { site } from "@/config"
import {
  emptyDraft,
  formatMoney,
  loadDraft,
  saveDraft,
  summarize,
  type InvoiceDraft,
  type LineItem,
} from "@/lib/invoice"

function Field({
  label,
  className,
  ...props
}: { label: string; className?: string } & ComponentProps<"input">) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 text-xs text-muted-foreground ${className ?? ""}`}>
      {label}
      <Input {...props} />
    </label>
  )
}

function exampleDraft(): InvoiceDraft {
  const base = emptyDraft()
  return {
    ...base,
    kind: "invoice",
    businessName: "Person 1",
    businessEmail: "person1@example.com",
    businessAddress: "12 Oak Street\nChicago, IL",
    clientName: "Person 2",
    clientEmail: "person2@example.com",
    number: "1042",
    taxPercent: "0",
    notes: "Payment due in 14 days. Thank you.",
    lines: [
      { id: crypto.randomUUID(), description: "Logo and wordmark", quantity: "1", rate: "800" },
      { id: crypto.randomUUID(), description: "Source files", quantity: "1", rate: "150" },
    ],
  }
}

export function App() {
  const [draft, setDraft] = useState<InvoiceDraft>(() => loadDraft())
  const [active, setActive] = useState(1)
  const [reached, setReached] = useState(1)
  const [message, setMessage] = useState<string | null>(null)
  const [savingPdf, setSavingPdf] = useState(false)
  const totals = summarize(draft)

  useEffect(() => {
    const saved = loadDraft()
    const hasBusiness = saved.businessName.trim().length > 0
    const hasClient = saved.clientName.trim().length > 0
    const hasLine = summarize(saved).rows.some((row) => (row.cents ?? 0) > 0 && row.line.description.trim())
    const step = hasLine ? 4 : hasClient ? 3 : hasBusiness ? 2 : 1
    setActive(step)
    setReached(step)
  }, [])

  useEffect(() => {
    try {
      saveDraft(draft)
      setMessage((current) => (current?.startsWith("Could not save") ? null : current))
    } catch {
      setMessage("Could not save in this browser. The PDF can still be downloaded during this visit.")
    }
  }, [draft])

  const patch = (partial: Partial<InvoiceDraft>) => setDraft((current) => ({ ...current, ...partial }))
  const patchLine = (id: string, partial: Partial<LineItem>) =>
    setDraft((current) => ({
      ...current,
      lines: current.lines.map((line) => (line.id === id ? { ...line, ...partial } : line)),
    }))

  const open = (step: number) => {
    setReached((current) => Math.max(current, step))
    setActive(step)
  }

  const download = async () => {
    setSavingPdf(true)
    setMessage(null)
    try {
      const pdf = await import("@/lib/pdf")
      const bytes = await pdf.buildInvoicePdf(draft)
      const safeNumber = draft.number.replace(/[^\w.-]+/g, "") || "document"
      pdf.downloadPdf(bytes, `${draft.kind}-${safeNumber}.pdf`)
      setMessage(draft.kind === "receipt" ? "Receipt downloaded." : "Invoice downloaded.")
    } catch {
      setMessage("The PDF could not be built. Remove the logo and try again.")
    } finally {
      setSavingPdf(false)
    }
  }

  const onLogo = (file: File) => {
    if (file.type !== "image/png" && file.type !== "image/jpeg") {
      setMessage("Use a PNG or JPEG logo. Those are the formats the PDF can embed.")
      return
    }
    if (file.size > 400_000) {
      setMessage("Use a logo under 400 KB so it fits in this browser.")
      return
    }
    const reader = new FileReader()
    reader.onload = () => patch({ logoDataUrl: typeof reader.result === "string" ? reader.result : null })
    reader.readAsDataURL(file)
  }

  const steps: GuideStep[] = [
    {
      title: "Your business",
      detail: "Name, contact, and an optional logo. This stays in the browser.",
      summary: draft.businessName.trim() || "No business name yet.",
      body: (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Business name" value={draft.businessName} className="sm:col-span-2" onChange={(event) => patch({ businessName: event.target.value })} />
          <Field label="Email" type="email" inputMode="email" value={draft.businessEmail} onChange={(event) => patch({ businessEmail: event.target.value })} />
          <Field label="Phone" type="tel" inputMode="tel" value={draft.businessPhone} onChange={(event) => patch({ businessPhone: event.target.value })} />
          <label className="flex flex-col gap-1 text-xs text-muted-foreground sm:col-span-2">
            Address
            <textarea
              value={draft.businessAddress}
              rows={3}
              className="rounded-xl border border-input bg-white px-3 py-2 text-base text-foreground"
              onChange={(event) => patch({ businessAddress: event.target.value })}
            />
          </label>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border bg-white px-4 text-sm font-medium text-foreground">
              Add a PNG or JPEG logo
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ""
                  if (file) onLogo(file)
                }}
              />
            </label>
            {draft.logoDataUrl && (
              <img src={draft.logoDataUrl} alt="Business logo" className="h-14 max-w-28 rounded-md border object-contain" />
            )}
          </div>
          <Button type="button" variant="secondary" className="sm:col-span-2 sm:justify-self-start" onClick={() => { setDraft(exampleDraft()); open(4) }}>
            Try a sample invoice
          </Button>
        </div>
      ),
      action: {
        label: "Continue",
        disabled: draft.businessName.trim().length === 0,
        onClick: () => open(2),
      },
    },
    {
      title: "Who it's for",
      detail: "An invoice asks to be paid. A receipt records a payment that already happened.",
      summary: `${draft.kind === "receipt" ? "Receipt" : "Invoice"} ${draft.number} for ${draft.clientName.trim() || "a client"}.`,
      body: (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex gap-2 sm:col-span-2">
            <Button type="button" className="flex-1" variant={draft.kind === "invoice" ? "default" : "outline"} onClick={() => patch({ kind: "invoice" })}>
              Invoice
            </Button>
            <Button type="button" className="flex-1" variant={draft.kind === "receipt" ? "default" : "outline"} onClick={() => patch({ kind: "receipt" })}>
              Receipt
            </Button>
          </div>
          <Field label="Client name" value={draft.clientName} className="sm:col-span-2" onChange={(event) => patch({ clientName: event.target.value })} />
          <Field label="Client email" type="email" inputMode="email" value={draft.clientEmail} onChange={(event) => patch({ clientEmail: event.target.value })} />
          <Field label="Number" value={draft.number} onChange={(event) => patch({ number: event.target.value })} />
          <label className="flex flex-col gap-1 text-xs text-muted-foreground sm:col-span-2">
            Client address
            <textarea
              value={draft.clientAddress}
              rows={2}
              className="rounded-xl border border-input bg-white px-3 py-2 text-base text-foreground"
              onChange={(event) => patch({ clientAddress: event.target.value })}
            />
          </label>
          <Field label="Issued" type="date" value={draft.issuedOn} onChange={(event) => patch({ issuedOn: event.target.value })} />
          {draft.kind === "invoice" && (
            <Field label="Due" type="date" value={draft.dueOn} onChange={(event) => patch({ dueOn: event.target.value })} />
          )}
        </div>
      ),
      action: {
        label: "Continue",
        disabled: draft.clientName.trim().length === 0,
        onClick: () => open(3),
      },
    },
    {
      title: "What you're charging",
      detail: "Description, quantity, and the price for one. Tax is a percent of the subtotal.",
      summary: `${formatMoney(totals.totalCents)} total.`,
      body: (
        <div className="flex flex-col gap-3">
          {draft.lines.map((line, index) => (
            <div key={line.id} className="grid grid-cols-2 gap-2 rounded-2xl border bg-white p-3 sm:grid-cols-6">
              <Field
                label="Description"
                className="col-span-2 sm:col-span-3"
                value={line.description}
                placeholder="Logo design"
                onChange={(event) => patchLine(line.id, { description: event.target.value })}
              />
              <Field label="Qty" inputMode="decimal" value={line.quantity} onChange={(event) => patchLine(line.id, { quantity: event.target.value })} />
              <Field label="Price" inputMode="decimal" value={line.rate} placeholder="0.00" onChange={(event) => patchLine(line.id, { rate: event.target.value })} />
              <div className="col-span-2 flex items-end justify-between gap-2 sm:col-span-1 sm:flex-col sm:items-stretch">
                <p className="text-sm font-medium tabular-nums">{formatMoney(totals.rows[index]?.cents ?? 0)}</p>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove line ${index + 1}`}
                  disabled={draft.lines.length === 1}
                  onClick={() => patch({ lines: draft.lines.filter((candidate) => candidate.id !== line.id) })}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            className="self-start"
            onClick={() => patch({ lines: [...draft.lines, { id: crypto.randomUUID(), description: "", quantity: "1", rate: "" }] })}
          >
            <Plus />
            Add a line
          </Button>
          <Field label="Tax percent" inputMode="decimal" className="max-w-40" value={draft.taxPercent} onChange={(event) => patch({ taxPercent: event.target.value })} />
          <p className="text-sm">
            Subtotal {formatMoney(totals.subtotalCents)} · Tax {formatMoney(totals.taxCents)} ·{" "}
            <span className="font-medium">Total {formatMoney(totals.totalCents)}</span>
          </p>
        </div>
      ),
      action: {
        label: "Preview the PDF",
        disabled: !totals.rows.some((row) => (row.cents ?? 0) > 0),
        onClick: () => open(4),
      },
    },
    {
      title: "Download",
      detail: "The file is built on this phone or computer. Nothing in the invoice is uploaded.",
      summary: `${formatMoney(totals.totalCents)} ${draft.kind}.`,
      body: (
        <div className="flex flex-col gap-4">
          <article className="rounded-2xl border bg-white p-4 text-sm shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                {draft.logoDataUrl && <img src={draft.logoDataUrl} alt="" className="mb-2 h-12 object-contain" />}
                <p className="font-heading text-xl">{draft.businessName || "Your business"}</p>
                <p className="whitespace-pre-wrap text-muted-foreground">{[draft.businessEmail, draft.businessPhone, draft.businessAddress].filter(Boolean).join("\n")}</p>
              </div>
              <div className="text-right">
                <p className="font-heading text-2xl tracking-tight">{draft.kind === "receipt" ? "Receipt" : "Invoice"}</p>
                <p className="text-muted-foreground">No. {draft.number}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <p>
                <span className="block text-xs text-muted-foreground">{draft.kind === "receipt" ? "Paid by" : "Bill to"}</span>
                {draft.clientName}
                {draft.clientEmail ? ` · ${draft.clientEmail}` : ""}
              </p>
              <p className="sm:text-right">
                <span className="block text-xs text-muted-foreground">Issued {draft.issuedOn}</span>
                {draft.kind === "invoice" ? `Due ${draft.dueOn}` : "Paid"}
              </p>
            </div>
            <ul className="mt-4 divide-y">
              {totals.rows
                .filter((row) => row.line.description.trim() || (row.cents ?? 0) > 0)
                .map((row) => (
                  <li key={row.line.id} className="flex items-baseline justify-between gap-3 py-2">
                    <span className="min-w-0">
                      {row.line.description || "Item"}
                      <span className="block text-xs text-muted-foreground">
                        {row.line.quantity} × {row.line.rate || "0"}
                      </span>
                    </span>
                    <span className="shrink-0 tabular-nums">{formatMoney(row.cents ?? 0)}</span>
                  </li>
                ))}
            </ul>
            <p className="mt-3 text-right text-lg font-medium tabular-nums">Total {formatMoney(totals.totalCents)}</p>
            {draft.notes.trim() && <p className="mt-3 whitespace-pre-wrap text-muted-foreground">{draft.notes}</p>}
          </article>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Note on the PDF
            <textarea
              value={draft.notes}
              rows={2}
              className="rounded-xl border border-input bg-white px-3 py-2 text-base text-foreground"
              onChange={(event) => patch({ notes: event.target.value })}
            />
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" className="h-12 sm:flex-1" disabled={savingPdf} onClick={() => void download()}>
              {savingPdf ? "Building PDF…" : "Download PDF"}
            </Button>
            <DonateButton className="h-12 justify-center border border-[#241c18] bg-[#241c18] text-white hover:bg-[#241c18]/90" />
          </div>
          <p className="text-sm text-muted-foreground">
            {draft.kind === "receipt" ? "Glad you got paid." : "Ready to send."} This tool is free. Donate is next to the download.
          </p>
        </div>
      ),
    },
  ]

  return (
    <div className="min-h-svh bg-[radial-gradient(900px_420px_at_0%_-10%,oklch(0.93_0.03_70),transparent_55%),radial-gradient(700px_380px_at_100%_0%,oklch(0.94_0.025_40),transparent_50%),oklch(0.965_0.01_85)] text-foreground">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#241c18]/95 text-[#f6f1ea] backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 px-4 py-3 sm:py-4">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-[0.22em] text-[#e4cbb8] uppercase">In the browser</p>
            <h1 className="font-heading text-2xl leading-none tracking-tight sm:text-3xl">Local Invoice</h1>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11 border border-white/25 text-[#f6f1ea] hover:bg-white/10 hover:text-white"
            onClick={() => {
              setDraft(emptyDraft())
              setActive(1)
              setReached(1)
              setMessage(null)
            }}
          >
            Start over
          </Button>
          <ShareButton className="bg-white text-[#241c18] hover:bg-white/90" />
          <DonateButton className="bg-white text-[#241c18] hover:bg-white/90" />
        </div>
      </header>
      <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6 pb-16">
        <p className="text-sm text-muted-foreground">
          Four steps. The document stays on this device, and the next step opens when this one is filled in.
          {message ? ` ${message}` : ""}
        </p>
        <StepList steps={steps} active={active} reached={reached} onEdit={setActive} />
        <footer className="text-xs text-muted-foreground">
          Share this tool:{" "}
          <a className="break-all underline underline-offset-2" href={site.shareUrl}>
            {site.shareUrl}
          </a>
        </footer>
      </main>
    </div>
  )
}

export default App
