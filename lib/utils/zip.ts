/**
 * Pure client-side zero-dependency ZIP archive generator.
 * Implements the standard PKZIP format (Compression method 0: Stored).
 * Runs natively in modern browsers without external packages.
 */

// Precomputed CRC32 Lookup Table
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c;
}

function calculateCrc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipFileInput {
  name: string;
  data: Uint8Array;
}

export function createZipArchive(files: ZipFileInput[]): Blob {
  const encoder = new TextEncoder();
  const fileChunks: BlobPart[] = [];
  const centralEntries: BlobPart[] = [];
  let currentOffset = 0;

  // DOS Date & Time (current time)
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((now.getFullYear() - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0xf) << 5) |
    (now.getDate() & 0x1f);

  for (const file of files) {
    const filenameBytes = encoder.encode(file.name);
    const fileBytes = file.data;
    const fileCrc = calculateCrc32(fileBytes);
    const fileLength = fileBytes.length;

    // 1. Local File Header (30 bytes)
    const localHeader = new Uint8Array(30);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true); // Local file header signature
    localView.setUint16(4, 20, true); // Version needed to extract (2.0)
    localView.setUint16(6, 0x0800, true); // Bit flag (UTF-8 enabled)
    localView.setUint16(8, 0, true); // Compression method (0 = Stored)
    localView.setUint16(10, dosTime, true);
    localView.setUint16(12, dosDate, true);
    localView.setUint32(14, fileCrc, true);
    localView.setUint32(18, fileLength, true); // Compressed size
    localView.setUint32(22, fileLength, true); // Uncompressed size
    localView.setUint16(26, filenameBytes.length, true);
    localView.setUint16(28, 0, true); // Extra field length

    fileChunks.push(
      localHeader as unknown as BlobPart,
      filenameBytes as unknown as BlobPart,
      fileBytes as unknown as BlobPart
    );

    // 2. Central Directory Header (46 bytes)
    const cdHeader = new Uint8Array(46);
    const cdView = new DataView(cdHeader.buffer);
    cdView.setUint32(0, 0x02014b50, true); // Central directory file header signature
    cdView.setUint16(4, 20, true); // Version made by
    cdView.setUint16(6, 20, true); // Version needed to extract
    cdView.setUint16(8, 0x0800, true); // Bit flag (UTF-8)
    cdView.setUint16(10, 0, true); // Compression method (Stored)
    cdView.setUint16(12, dosTime, true);
    cdView.setUint16(14, dosDate, true);
    cdView.setUint32(16, fileCrc, true);
    cdView.setUint32(20, fileLength, true); // Compressed size
    cdView.setUint32(24, fileLength, true); // Uncompressed size
    cdView.setUint16(28, filenameBytes.length, true);
    cdView.setUint16(30, 0, true); // Extra field length
    cdView.setUint16(32, 0, true); // Comment length
    cdView.setUint16(34, 0, true); // Disk number start
    cdView.setUint16(36, 0, true); // Internal file attributes
    cdView.setUint32(38, 0, true); // External file attributes
    cdView.setUint32(42, currentOffset, true); // Relative offset of local header

    centralEntries.push(
      cdHeader as unknown as BlobPart,
      filenameBytes as unknown as BlobPart
    );

    currentOffset += 30 + filenameBytes.length + fileLength;
  }

  const centralDirectoryOffset = currentOffset;
  let centralDirectorySize = 0;
  for (const part of centralEntries) {
    if (part instanceof Uint8Array || part instanceof ArrayBuffer) {
      centralDirectorySize += part.byteLength;
    }
  }

  // 3. End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true); // End of central dir signature
  eocdView.setUint16(4, 0, true); // Number of this disk
  eocdView.setUint16(6, 0, true); // Disk where central directory starts
  eocdView.setUint16(8, files.length, true); // Number of central directory records on this disk
  eocdView.setUint16(10, files.length, true); // Total number of central directory records
  eocdView.setUint32(12, centralDirectorySize, true); // Size of central directory
  eocdView.setUint32(16, centralDirectoryOffset, true); // Offset of central directory
  eocdView.setUint16(20, 0, true); // Comment length

  const allParts: BlobPart[] = [...fileChunks, ...centralEntries, eocd as unknown as BlobPart];

  return new Blob(allParts, {
    type: "application/zip",
  });
}
