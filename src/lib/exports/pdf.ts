import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface PDFColumn {
  header: string;
  dataKey: string;
}

interface PDFExportOptions {
  title: string;
  subtitle?: string;
  columns: PDFColumn[];
  data: Record<string, unknown>[];
  filename: string;
  orientation?: "portrait" | "landscape";
}

export function exportToPDF(options: PDFExportOptions) {
  const { title, subtitle, columns, data, filename, orientation } = options;

  const doc = new jsPDF({
    orientation: orientation || "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(12, 30, 58);
  doc.text("Sekolah Kebangsaan SF(X)", pageWidth / 2, 20, { align: "center" });

  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(title, pageWidth / 2, 30, { align: "center" });

  if (subtitle) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(107, 114, 128);
    doc.text(subtitle, pageWidth / 2, 37, { align: "center" });
  }

  const lineY = subtitle ? 42 : 38;
  doc.setDrawColor(12, 30, 58);
  doc.setLineWidth(0.5);
  doc.line(14, lineY, pageWidth - 14, lineY);

  autoTable(doc, {
    startY: lineY + 5,
    columns: columns,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    body: data as any,
    headStyles: {
      fillColor: [12, 30, 58],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [31, 41, 55],
    },
    alternateRowStyles: {
      fillColor: [243, 244, 246],
    },
    styles: {
      cellPadding: 3,
      lineColor: [229, 231, 235],
      lineWidth: 0.1,
    },
    margin: { top: 5, left: 14, right: 14 },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.text(
      `Halaman ${i} daripada ${pageCount}`,
      pageWidth / 2,
      pageHeight - 10,
      { align: "center" }
    );
    doc.text(
      `Dijana pada: ${new Date().toLocaleString("ms-MY", { timeZone: "Asia/Kuala_Lumpur" })}`,
      14,
      pageHeight - 10
    );
  }

  doc.save(`${filename}.pdf`);
}
