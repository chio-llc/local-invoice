import assert from "node:assert/strict"
import test from "node:test"

import { lineCents, summarize, type InvoiceDraft } from "../src/lib/invoice.ts"
import { buildInvoicePdf } from "../src/lib/pdf.ts"

const draft: InvoiceDraft = {
  kind: "invoice",
  businessName: "North Studio",
  businessEmail: "hello@north.studio",
  businessPhone: "",
  businessAddress: "12 Oak St",
  logoDataUrl: null,
  clientName: "Ada Client",
  clientEmail: "ada@client.test",
  clientAddress: "",
  number: "1001",
  issuedOn: "2026-12-17",
  dueOn: "2026-12-31",
  taxPercent: "8.5",
  notes: "Thanks for the project.",
  lines: [
    { id: "a", description: "Logo design", quantity: "1", rate: "800" },
    { id: "b", description: "Extra hour", quantity: "1.5", rate: "100" },
    { id: "c", description: "", quantity: "", rate: "" },
  ],
}

test("line totals stay in cents", () => {
  assert.equal(lineCents(draft.lines[0]), 80000)
  assert.equal(lineCents(draft.lines[1]), 15000)
  assert.equal(lineCents(draft.lines[2]), 0)
})

test("tax is rounded to the nearest cent", () => {
  const totals = summarize(draft)
  assert.equal(totals.subtotalCents, 95000)
  assert.equal(totals.taxCents, 8075)
  assert.equal(totals.totalCents, 103075)
})

test("a blank or invalid line does not invent a price", () => {
  assert.equal(lineCents({ id: "d", description: "Oops", quantity: "x", rate: "10" }), null)
  const totals = summarize({
    ...draft,
    taxPercent: "0",
    lines: [{ id: "d", description: "Oops", quantity: "x", rate: "10" }],
  })
  assert.equal(totals.totalCents, 0)
})

test("the pdf is built without a server", async () => {
  const bytes = await buildInvoicePdf(draft)
  assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), "%PDF-")
})
