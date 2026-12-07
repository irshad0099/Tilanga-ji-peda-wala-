// Turns a stored order into a normalised invoice model,
// and renders that model to a downloadable PDF with jsPDF.

import { shop as defaultShop } from "@/lib/config";
import { formatRupees } from "@/lib/format";
import { paymentStatusLabels } from "@/lib/orders";

/**
 * Normalise an order into the invoice shape used by the preview and the PDF.
 */
export function toInvoice(order) {
  const lines = order.items.map((i) => ({
    description: `${i.name} — ${i.weight}`,
    qty: i.qty,
    unit: (i.boxes || 1) > 1 ? "pack" : "box",
    rate: i.price,
    amount: i.price * i.qty,
  }));

  const total = order.total;
  const amountPaid = order.paymentStatus === "paid" ? total : 0;

  return {
    number: order.id,
    date: order.date,
    type: "Tax Invoice",
    customer: order.customer,
    lines,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee || 0,
    discount: order.discount || 0,
    total,
    amountPaid,
    balanceDue: total - amountPaid,
    paymentMethod: order.payment === "cod" ? "Cash on Delivery" : "Online (Razorpay)",
    paymentStatus:
      order.paymentStatus === "cod"
        ? "Due on delivery"
        : paymentStatusLabels[order.paymentStatus] || order.paymentStatus || "",
    paymentRef: order.razorpayPaymentId || "",
  };
}

// jsPDF is ~400 KB, so it stays out of the initial bundle. Both modules load
// in parallel, once: the invoice page calls preloadInvoicePdf() as soon as it
// mounts, so by the time someone taps Download the PDF builds instantly.
let pdfLibs;
export function preloadInvoicePdf() {
  pdfLibs ??= Promise.all([import("jspdf"), import("jspdf-autotable")]).then(([jspdfMod, autoTableMod]) => ({
    jsPDF: jspdfMod.jsPDF || jspdfMod.default,
    autoTable: autoTableMod.default || autoTableMod.autoTable,
  }));
  // A failed load (flaky network) shouldn't stick — let the next call retry.
  pdfLibs.catch(() => {
    pdfLibs = undefined;
  });
  return pdfLibs;
}

/**
 * Build and download a PDF for the given invoice model.
 * Pass live { shop } from useSettings() — falls back to lib/config.
 */
export async function downloadInvoicePdf(invoice, { shop = defaultShop } = {}) {
  const { jsPDF, autoTable } = await preloadInvoicePdf();

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const M = 48;
  const wine = [61, 90, 28];
  const ink = [58, 42, 28];
  const muted = [120, 105, 92];

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...wine);
  doc.text(shop.shortName, M, M);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  doc.text(shop.legalName, M, M + 16);
  doc.text(doc.splitTextToSize(shop.address, 240), M, M + 30);
  if (shop.gstin) doc.text(`GSTIN: ${shop.gstin}`, M, M + 56);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(...ink);
  doc.text(invoice.type, pageW - M, M, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  doc.text(`Invoice No:  ${invoice.number}`, pageW - M, M + 18, { align: "right" });
  doc.text(
    `Date:  ${new Date(invoice.date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })}`,
    pageW - M,
    M + 32,
    { align: "right" }
  );

  // Bill to
  const c = invoice.customer || {};
  let y = M + 82;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...ink);
  doc.text("Bill To", M, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...muted);
  y += 15;
  const billLines = [
    c.name,
    c.phone,
    c.email,
    [c.address, c.city].filter(Boolean).join(", "),
    c.pincode ? `PIN ${c.pincode}` : "",
  ].filter(Boolean);
  billLines.forEach((line) => {
    doc.text(String(line), M, y);
    y += 13;
  });

  // Line items
  autoTable(doc, {
    startY: y + 12,
    head: [["#", "Description", "Qty", "Rate", "Amount"]],
    body: invoice.lines.map((l, i) => [
      i + 1,
      l.description,
      `${l.qty} ${l.unit}`,
      formatRupees(l.rate),
      formatRupees(l.amount),
    ]),
    styles: { font: "helvetica", fontSize: 9, cellPadding: 6, textColor: ink },
    headStyles: { fillColor: wine, textColor: [255, 255, 255], halign: "left" },
    columnStyles: {
      0: { cellWidth: 28 },
      2: { halign: "right", cellWidth: 60 },
      3: { halign: "right", cellWidth: 80 },
      4: { halign: "right", cellWidth: 80 },
    },
    margin: { left: M, right: M },
  });

  // Totals
  let ty = doc.lastAutoTable.finalY + 18;
  const rightX = pageW - M;
  const labelX = pageW - M - 150;
  const row = (label, value, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setTextColor(...(bold ? ink : muted));
    doc.text(label, labelX, ty);
    doc.text(value, rightX, ty, { align: "right" });
    ty += bold ? 18 : 15;
  };
  row("Subtotal", formatRupees(invoice.subtotal));
  if (invoice.deliveryFee > 0) row("Delivery", formatRupees(invoice.deliveryFee));
  if (invoice.discount > 0) row("Online payment discount", `- ${formatRupees(invoice.discount)}`);
  row("Total", formatRupees(invoice.total), true);
  if (invoice.amountPaid > 0) {
    row("Paid", `- ${formatRupees(invoice.amountPaid)}`);
    row("Balance due", formatRupees(invoice.balanceDue), true);
  }

  // Payment box
  ty += 16;
  doc.setDrawColor(220, 210, 195);
  doc.setFillColor(250, 245, 235);
  doc.roundedRect(M, ty, pageW - 2 * M, 58, 4, 4, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...ink);
  doc.text("Payment", M + 12, ty + 18);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...muted);
  doc.text(
    `Method: ${invoice.paymentMethod}   |   Status: ${invoice.paymentStatus}`,
    M + 12,
    ty + 33
  );
  if (invoice.paymentRef) doc.text(`Payment ID: ${invoice.paymentRef}`, M + 12, ty + 47);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(...muted);
  doc.text(
    "This is a computer-generated document. Thank you for ordering from Tilanga Ji.",
    pageW / 2,
    doc.internal.pageSize.getHeight() - 30,
    { align: "center" }
  );

  doc.save(`${invoice.number}.pdf`);
}
