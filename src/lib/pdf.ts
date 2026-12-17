import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib"

import { formatMoney, summarize, type InvoiceDraft } from "./invoice"

function pdfText(value: string): string {
  return value.replace(/[^\u0020-\u00FF]/g, "?").replace(/\s+/g, " ").trim()
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = pdfText(text).split(" ").filter(Boolean)
  if (words.length === 0) return []
  const lines: string[] = []
  let current = ""
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (font.widthOfTextAtSize(next, size) > width && current) {
      lines.push(current)
      current = word
    } else {
      current = next
    }
  }
  if (current) lines.push(current)
  return lines
}

type Pen = {
  doc: PDFDocument
  page: PDFPage
  y: number
  font: PDFFont
  bold: PDFFont
}

function nextPage(pen: Pen) {
  pen.page = pen.doc.addPage([612, 792])
  pen.y = 750
}

function room(pen: Pen, needed: number) {
  if (pen.y - needed < 56) nextPage(pen)
}

function dataUrlBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] ?? ""
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

export async function buildInvoicePdf(draft: InvoiceDraft): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const pen: Pen = { doc, page: doc.addPage([612, 792]), y: 740, font, bold }
  const ink = rgb(0.16, 0.12, 0.1)
  const muted = rgb(0.4, 0.36, 0.32)
  const totals = summarize(draft)
  const title = draft.kind === "receipt" ? "RECEIPT" : "INVOICE"

  if (draft.logoDataUrl?.startsWith("data:image/png") || draft.logoDataUrl?.startsWith("data:image/jpeg")) {
    try {
      const bytes = dataUrlBytes(draft.logoDataUrl)
      const image = draft.logoDataUrl.startsWith("data:image/png") ? await doc.embedPng(bytes) : await doc.embedJpg(bytes)
      const scale = Math.min(120 / image.width, 48 / image.height, 1)
      const width = image.width * scale
      const height = image.height * scale
      pen.page.drawImage(image, { x: 48, y: pen.y - height, width, height })
    } catch {
      // A broken logo should not block the PDF.
    }
  }

  pen.page.drawText(title, { x: 360, y: pen.y - 8, size: 22, font: bold, color: ink })
  pen.page.drawText(pdfText(`No. ${draft.number || "—"}`), { x: 360, y: pen.y - 28, size: 11, font, color: muted })
  pen.y -= 64

  const from = [draft.businessName, draft.businessEmail, draft.businessPhone, draft.businessAddress]
    .map((line) => pdfText(line))
    .filter(Boolean)
  room(pen, 80)
  pen.page.drawText("From", { x: 48, y: pen.y, size: 9, font: bold, color: muted })
  pen.page.drawText(draft.kind === "receipt" ? "Paid by" : "Bill to", { x: 320, y: pen.y, size: 9, font: bold, color: muted })
  pen.y -= 16
  const client = [draft.clientName, draft.clientEmail, draft.clientAddress].map((line) => pdfText(line)).filter(Boolean)
  const block = Math.max(from.length, client.length, 1)
  for (let index = 0; index < block; index += 1) {
    if (from[index]) pen.page.drawText(from[index], { x: 48, y: pen.y, size: 11, font, color: ink })
    if (client[index]) pen.page.drawText(client[index], { x: 320, y: pen.y, size: 11, font, color: ink })
    pen.y -= 14
  }
  pen.y -= 8
  pen.page.drawText(pdfText(`Issued ${draft.issuedOn || "—"}`), { x: 48, y: pen.y, size: 10, font, color: muted })
  if (draft.kind === "invoice") {
    pen.page.drawText(pdfText(`Due ${draft.dueOn || "—"}`), { x: 180, y: pen.y, size: 10, font, color: muted })
  } else {
    pen.page.drawText("Paid", { x: 180, y: pen.y, size: 10, font: bold, color: ink })
  }
  pen.y -= 28

  const columns = [48, 330, 400, 500]
  room(pen, 24)
  pen.page.drawText("Description", { x: columns[0], y: pen.y, size: 9, font: bold, color: muted })
  pen.page.drawText("Qty", { x: columns[1], y: pen.y, size: 9, font: bold, color: muted })
  pen.page.drawText("Rate", { x: columns[2], y: pen.y, size: 9, font: bold, color: muted })
  pen.page.drawText("Amount", { x: columns[3], y: pen.y, size: 9, font: bold, color: muted })
  pen.y -= 8
  pen.page.drawLine({ start: { x: 48, y: pen.y }, end: { x: 564, y: pen.y }, thickness: 0.6, color: muted })
  pen.y -= 16

  for (const row of totals.rows) {
    if (!row.line.description.trim() && (row.cents ?? 0) === 0) continue
    const description = wrap(row.line.description || "Item", font, 11, 260)
    room(pen, 16 * Math.max(description.length, 1))
    description.forEach((line, index) => {
      pen.page.drawText(line, { x: columns[0], y: pen.y, size: 11, font, color: ink })
      if (index === 0) {
        pen.page.drawText(pdfText(row.line.quantity || "0"), { x: columns[1], y: pen.y, size: 11, font, color: ink })
        pen.page.drawText(pdfText(row.line.rate || "0"), { x: columns[2], y: pen.y, size: 11, font, color: ink })
        pen.page.drawText(formatMoney(row.cents ?? 0), { x: columns[3], y: pen.y, size: 11, font, color: ink })
      }
      pen.y -= 15
    })
  }

  pen.y -= 8
  room(pen, 70)
  const summary = [
    ["Subtotal", formatMoney(totals.subtotalCents)],
    [`Tax ${draft.taxPercent || "0"}%`, formatMoney(totals.taxCents)],
    ["Total", formatMoney(totals.totalCents)],
  ] as const
  for (const [label, value] of summary) {
    const used = label === "Total" ? bold : font
    pen.page.drawText(label, { x: 390, y: pen.y, size: 11, font: used, color: ink })
    pen.page.drawText(value, { x: 500, y: pen.y, size: 11, font: used, color: ink })
    pen.y -= 16
  }

  if (draft.notes.trim()) {
    pen.y -= 8
    const notes = wrap(draft.notes, font, 10, 500)
    room(pen, 16 + notes.length * 13)
    pen.page.drawText("Notes", { x: 48, y: pen.y, size: 9, font: bold, color: muted })
    pen.y -= 14
    for (const line of notes) {
      room(pen, 14)
      pen.page.drawText(line, { x: 48, y: pen.y, size: 10, font, color: ink })
      pen.y -= 13
    }
  }

  room(pen, 28)
  pen.y -= 10
  pen.page.drawText("Created in this browser. Nothing from this document was uploaded.", {
    x: 48,
    y: Math.max(pen.y, 40),
    size: 8,
    font,
    color: muted,
  })

  return doc.save()
}

export function downloadPdf(bytes: Uint8Array, filename: string) {
  const copy = bytes.slice()
  const blob = new Blob([copy.buffer], { type: "application/pdf" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
