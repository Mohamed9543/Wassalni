import { Platform } from "react-native";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function buildCsv(headers: string[], rows: (string | number)[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(","));
  return lines.join("\r\n");
}

// Exports tabular admin data (lines, vehicles, users, reports, audit) as a
// real UTF-8 CSV file: shared via the native share sheet on iOS/Android,
// downloaded directly in the browser on web. Never fabricates rows - callers
// pass the exact data they already fetched from the API.
export async function exportCsv(filenameBase: string, headers: string[], rows: (string | number)[][]) {
  const date = new Date().toISOString().slice(0, 10);
  const filename = `${filenameBase}_${date}.csv`;
  const csv = "﻿" + buildCsv(headers, rows);

  if (Platform.OS === "web") {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  const fileUri = FileSystem.cacheDirectory + filename;
  await FileSystem.writeAsStringAsync(fileUri, csv, { encoding: FileSystem.EncodingType.UTF8 });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, { mimeType: "text/csv", dialogTitle: filename });
  }
}
