/**
 * evidence-capture/spec.md: images, PDFs and emails chosen from the device, no
 * camera permission, no in-app capture UI (achieved by never calling
 * getUserMedia and never adding a `capture` attribute to the file
 * input -- see entry-form.tsx; whatever an OS's own file-picker chrome
 * offers, like "take photo", is that OS's UI, not this app's).
 */

import { de } from "@/lib/strings/de";
import { formatNumber } from "@/lib/strings/format";
import type { FileRule } from "@/lib/domain/entry-types";

export const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25MB
export const MAX_IMAGE_DIMENSION = 2000; // px, long edge
export const IMAGE_JPEG_QUALITY = 0.85;

export class FileTooLargeError extends Error {}
export class UnsupportedFileTypeError extends Error {}

export interface ProcessedAttachment {
  mimeType: string;
  byteSize: number;
  data: string; // base64, no data: URL prefix
  originalFileName?: string;
}

/**
 * The size check runs before any processing, per evidence-capture/spec.md
 * ("SHALL reject any single file over 25MB before processing, naming
 * the limit") -- checked first and separately so it's true regardless
 * of what happens to attempt decoding the file afterward.
 */
export function assertWithinSizeLimit(file: File): void {
  if (file.size > MAX_FILE_BYTES) {
    throw new FileTooLargeError(
      de.attachmentRefusals.tooLarge(formatNumber(file.size / 1024 / 1024)),
    );
  }
}

export type FileClass = "image" | "pdf" | "email" | "other";

const EMAIL_MIME_TYPE = "message/rfc822";

/**
 * What a chosen file is, for the only three kinds taken (design D3).
 * Devices report `.eml` inconsistently, so its name stands in for a
 * missing or generic type -- but never overrides a type the device did
 * report.
 */
export function classifyFile(file: File): FileClass {
  if (file.type.startsWith("image/")) return "image";
  if (file.type === "application/pdf") return "pdf";
  if (file.type === EMAIL_MIME_TYPE) return "email";
  const untyped = file.type === "" || file.type === "application/octet-stream";
  if (untyped && /\.eml$/i.test(file.name)) return "email";
  return "other";
}

/**
 * The gate for what an entry type takes (entry-types.ts fileRuleFor);
 * the picker's `accept` is only a hint a tenant can override. The type
 * stored is always the constant for the file's class, never what the
 * device reported, so nothing free-form reaches the case file.
 */
export async function processAttachmentFile(
  file: File,
  rule: Exclude<FileRule, "none">,
  downscale: (file: File) => Promise<string> = downscaleImageToBase64,
): Promise<ProcessedAttachment> {
  assertWithinSizeLimit(file);

  const fileClass = classifyFile(file);

  if (fileClass === "image") {
    const data = await downscale(file);
    return {
      mimeType: "image/jpeg", // downscaling always re-encodes as JPEG
      byteSize: base64ByteLength(data),
      data,
      originalFileName: file.name,
    };
  }

  if (rule === "images") {
    throw new UnsupportedFileTypeError(de.attachmentRefusals.photoImagesOnly(file.name));
  }

  if (fileClass === "pdf" || fileClass === "email") {
    const data = await fileToBase64(file);
    return {
      mimeType: fileClass === "pdf" ? "application/pdf" : EMAIL_MIME_TYPE,
      byteSize: file.size,
      data,
      originalFileName: file.name,
    };
  }

  throw new UnsupportedFileTypeError(de.attachmentRefusals.documentsOnly(file.name));
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.slice(result.indexOf(",") + 1)); // strip the data: URL prefix
    };
    reader.onerror = () => reject(reader.error ?? new Error("FileReader failed"));
    reader.readAsDataURL(file);
  });
}

/**
 * Canvas-based resize -- a real browser API this can't be meaningfully
 * unit-tested against under jsdom without a native canvas polyfill.
 * processAttachmentFile takes `downscale` as a parameter specifically so
 * everything else (the size check, the MIME dispatch, the PDF path) is
 * unit-testable with a stub here; this function itself is verified
 * manually, in an actual browser.
 */
async function downscaleImageToBase64(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.drawImage(bitmap, 0, 0, width, height);

  const dataUrl = canvas.toDataURL("image/jpeg", IMAGE_JPEG_QUALITY);
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}

function base64ByteLength(base64: string): number {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}
