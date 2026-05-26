import fs from "node:fs/promises";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const workbook = Workbook.create();
const sheet = workbook.worksheets.add("Leads");

sheet.getRange("A1:H1").values = [[
  "Timestamp",
  "Name",
  "Phone",
  "Email",
  "Address",
  "Service",
  "Message",
  "Source",
]];

sheet.getRange("A2:H2").values = [[
  "2026-05-26T12:00:00.000Z",
  "Example Customer",
  "514-555-0100",
  "customer@example.com",
  "Montreal, QC",
  "Nettoyage de fenetres",
  "Example row. Delete this after setup.",
  "Website",
]];

sheet.getRange("A1:H1").format.fill = "#1f7a5c";
sheet.getRange("A1:H1").format.font = { bold: true, color: "#ffffff" };
sheet.getRange("A1:H200").format.verticalAlignment = "top";
sheet.getRange("A1:H200").format.borders = { preset: "insideHorizontal", style: "thin", color: "#dfe7e2" };
sheet.getRange("A:H").format.columnWidthPx = 160;
sheet.getRange("G:G").format.columnWidthPx = 320;
sheet.getRange("A1:H1").format.wrapText = true;

const outputDir = "/Users/check/Documents/Codex/2026-05-26/https-www-teamkbservices-com-yes-give/outputs";
await fs.mkdir(outputDir, { recursive: true });
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(`${outputDir}/team-kb-leads-template.xlsx`);
