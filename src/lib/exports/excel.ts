import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

interface ExcelColumn {
  header: string;
  key: string;
  width?: number;
}

interface ExcelExportOptions {
  sheetName: string;
  title: string;
  subtitle?: string;
  columns: ExcelColumn[];
  data: Record<string, unknown>[];
  filename: string;
}

export async function exportToExcel(options: ExcelExportOptions) {
  const { sheetName, title, subtitle, columns, data, filename } = options;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SK SF(X) - Sistem Keputusan Murid";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName);

  sheet.mergeCells(1, 1, 1, columns.length);
  const titleCell = sheet.getCell("A1");
  titleCell.value = title;
  titleCell.font = { size: 16, bold: true, color: { argb: "FF0C1E3A" } };
  titleCell.alignment = { horizontal: "center" };

  let startRow = 2;
  if (subtitle) {
    sheet.mergeCells(2, 1, 2, columns.length);
    const subtitleCell = sheet.getCell("A2");
    subtitleCell.value = subtitle;
    subtitleCell.font = { size: 11, color: { argb: "FF6B7280" } };
    subtitleCell.alignment = { horizontal: "center" };
    startRow = 3;
  }

  startRow += 1;

  const headerRow = sheet.getRow(startRow);
  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0C1E3A" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FFE5E7EB" } },
    };
    sheet.getColumn(idx + 1).width = col.width || 20;
  });

  data.forEach((row, rowIdx) => {
    const dataRow = sheet.getRow(startRow + 1 + rowIdx);
    columns.forEach((col, colIdx) => {
      const cell = dataRow.getCell(colIdx + 1);
      cell.value = (row[col.key] as ExcelJS.CellValue) ?? "";
      cell.font = { size: 10 };
      cell.alignment = { vertical: "middle" };
      if (rowIdx % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF3F4F6" },
        };
      }
    });
  });

  const footerRow = startRow + 1 + data.length + 1;
  sheet.mergeCells(footerRow, 1, footerRow, columns.length);
  const footerCell = sheet.getCell(footerRow, 1);
  footerCell.value = `Dijana pada: ${new Date().toLocaleString("ms-MY", { timeZone: "Asia/Kuala_Lumpur" })}`;
  footerCell.font = { size: 9, italic: true, color: { argb: "FF9CA3AF" } };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(blob, `${filename}.xlsx`);
}
