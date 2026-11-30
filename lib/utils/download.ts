import { createZipArchive, ZipFileInput } from "./zip";

export interface DownloadItem {
  url: string;
  filename: string;
}

export interface DownloadProgress {
  current: number;
  total: number;
  percent: number;
  currentFilename?: string;
}

/**
 * Downloads a single photo directly to the user's device.
 * Handles cross-origin images by falling back to our Next.js streaming download proxy.
 */
export async function downloadSinglePhoto(
  url: string,
  filename: string
): Promise<boolean> {
  const safeFilename = filename || "photo.jpg";

  // Strategy 1: Try direct blob fetch
  try {
    const res = await fetch(url, { mode: "cors" });
    if (res.ok) {
      const blob = await res.blob();
      triggerBlobDownload(blob, safeFilename);
      return true;
    }
  } catch {
    // Direct fetch might be blocked by CORS; proceed to Strategy 2
  }

  // Strategy 2: Fetch via our same-origin API proxy
  try {
    const proxyUrl = `/api/download-photo?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(safeFilename)}`;
    const res = await fetch(proxyUrl);
    if (res.ok) {
      const blob = await res.blob();
      triggerBlobDownload(blob, safeFilename);
      return true;
    }
  } catch {
    // If fetch failed, proceed to Strategy 3
  }

  // Strategy 3: Direct browser attachment navigation
  try {
    const proxyUrl = `/api/download-photo?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(safeFilename)}`;
    const link = document.createElement("a");
    link.href = proxyUrl;
    link.download = safeFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch (err) {
    console.error("Failed to download photo:", err);
    return false;
  }
}

/**
 * Helper to trigger browser download of a Blob.
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
}

/**
 * Fetches an image's binary bytes via direct fetch or proxy.
 */
async function fetchPhotoBuffer(url: string, filename: string): Promise<Uint8Array | null> {
  // Try direct fetch
  try {
    const res = await fetch(url, { mode: "cors" });
    if (res.ok) {
      const buffer = await res.arrayBuffer();
      return new Uint8Array(buffer);
    }
  } catch {
    // fallback to proxy
  }

  // Try proxy fetch
  try {
    const proxyUrl = `/api/download-photo?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(filename)}`;
    const res = await fetch(proxyUrl);
    if (res.ok) {
      const buffer = await res.arrayBuffer();
      return new Uint8Array(buffer);
    }
  } catch {
    // failed
  }

  return null;
}

/**
 * Downloads multiple photos as a single organized .ZIP file.
 * Avoids browser popup blockers and gives the user one clean download archive.
 */
export async function downloadPhotosAsZip(
  items: DownloadItem[],
  zipFilename: string,
  onProgress?: (progress: DownloadProgress) => void,
  abortSignal?: AbortSignal
): Promise<boolean> {
  if (items.length === 0) return false;

  const total = items.length;
  const zipFiles: ZipFileInput[] = [];
  const usedFilenames = new Set<string>();

  for (let i = 0; i < total; i++) {
    if (abortSignal?.aborted) {
      return false;
    }

    const item = items[i];
    let uniqueName = item.filename || `photo-${i + 1}.jpg`;
    if (usedFilenames.has(uniqueName)) {
      uniqueName = `${i + 1}-${uniqueName}`;
    }
    usedFilenames.add(uniqueName);

    onProgress?.({
      current: i + 1,
      total,
      percent: Math.round(((i + 1) / total) * 90), // reserve 90-100% for zip packing
      currentFilename: uniqueName,
    });

    const fileData = await fetchPhotoBuffer(item.url, uniqueName);
    if (fileData) {
      zipFiles.push({
        name: uniqueName,
        data: fileData,
      });
    }
  }

  if (zipFiles.length === 0) {
    throw new Error("No photographs could be retrieved for archive download.");
  }

  onProgress?.({
    current: total,
    total,
    percent: 95,
    currentFilename: "Compressing into ZIP archive...",
  });

  const zipBlob = createZipArchive(zipFiles);
  const cleanZipName = zipFilename.endsWith(".zip") ? zipFilename : `${zipFilename}.zip`;

  triggerBlobDownload(zipBlob, cleanZipName);

  onProgress?.({
    current: total,
    total,
    percent: 100,
    currentFilename: "Download Complete!",
  });

  return true;
}

/**
 * Downloads multiple photos sequentially with small delays between each.
 */
export async function downloadPhotosSequentially(
  items: DownloadItem[],
  onProgress?: (progress: DownloadProgress) => void,
  abortSignal?: AbortSignal
): Promise<void> {
  const total = items.length;
  for (let i = 0; i < total; i++) {
    if (abortSignal?.aborted) return;
    const item = items[i];
    onProgress?.({
      current: i + 1,
      total,
      percent: Math.round(((i + 1) / total) * 100),
      currentFilename: item.filename,
    });
    await downloadSinglePhoto(item.url, item.filename);
    await new Promise((resolve) => setTimeout(resolve, 450));
  }
}

