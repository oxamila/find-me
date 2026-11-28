import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { MAX_PHOTO_BYTES, MAX_PHOTOS, PHOTO_NAME } from "./photos";

// Every photo lives in db/uploads/<item_id>/ under a generated name.
const UPLOAD_ROOT = path.join(process.cwd(), "db", "uploads");

export type PhotoUpload = { bytes: Buffer; ext: string };

export type PhotoCheck =
  | { ok: true; files: PhotoUpload[] }
  | { ok: false; error: string };

type UploadedFile = {
  name: string;
  size: number;
  arrayBuffer: () => Promise<ArrayBuffer>;
};

function isUploadedFile(value: unknown): value is UploadedFile {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as UploadedFile).arrayBuffer === "function"
  );
}

// Confirms the bytes really are a complete photo, so a renamed .exe, a text
// file or a truncated download cannot get in by claiming an image type.
function detect(bytes: Buffer): string | null {
  if (bytes.length < 32) return null;
  const tail = (offset: number): number[] =>
    Array.from(bytes.subarray(bytes.length - offset));

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    const end = tail(2);
    return end[0] === 0xff && end[1] === 0xd9 ? "jpg" : null;
  }

  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.every((byte, index) => bytes[index] === byte)) {
    const iend = [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
    const end = tail(8);
    return iend.every((byte, index) => end[index] === byte) ? "png" : null;
  }

  if (bytes.subarray(0, 6).toString("latin1").match(/^GIF8[79]a$/)) {
    return bytes[bytes.length - 1] === 0x3b ? "gif" : null;
  }

  if (
    bytes.subarray(0, 4).toString("latin1") === "RIFF" &&
    bytes.subarray(8, 12).toString("latin1") === "WEBP"
  ) {
    return bytes.readUInt32LE(4) === bytes.length - 8 ? "webp" : null;
  }

  return null;
}

// Checks every selected file before anything is written or inserted.
export async function readPhotos(values: unknown[]): Promise<PhotoCheck> {
  const files = values.filter(isUploadedFile).filter((file) => file.size > 0);

  if (files.length === 0) return { ok: true, files: [] };
  if (files.length > MAX_PHOTOS) {
    return { ok: false, error: `Add at most ${MAX_PHOTOS} photos.` };
  }

  const uploads: PhotoUpload[] = [];
  for (const file of files) {
    if (file.size > MAX_PHOTO_BYTES) {
      return { ok: false, error: "Each photo must be smaller than 3 MB." };
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const ext = detect(bytes);
    if (!ext) {
      return {
        ok: false,
        error: "Only real photo files are accepted (JPEG, PNG, WebP or GIF).",
      };
    }
    uploads.push({ bytes, ext });
  }

  return { ok: true, files: uploads };
}

export function photoPath(itemId: number, fileName: string): string | null {
  if (!Number.isInteger(itemId) || itemId < 1) return null;
  if (!PHOTO_NAME.test(fileName)) return null;
  return path.join(UPLOAD_ROOT, String(itemId), fileName);
}

// Writes the photo under a fresh generated name; the original name is discarded.
export function savePhotos(itemId: number, files: PhotoUpload[]): string[] {
  const directory = path.join(UPLOAD_ROOT, String(itemId));
  fs.mkdirSync(directory, { recursive: true });

  const names: string[] = [];
  for (const file of files) {
    const fileName = `${randomUUID()}.${file.ext}`;
    fs.writeFileSync(path.join(directory, fileName), file.bytes);
    names.push(fileName);
  }
  return names;
}

export function removePhotoFile(itemId: number, fileName: string): void {
  const target = photoPath(itemId, fileName);
  if (!target) return;
  try {
    fs.rmSync(target, { force: true });
  } catch {
    // A missing or busy file must never break the request.
  }
}

// Called once an item is gone, so its folder does not stay behind empty.
export function removePhotoDir(itemId: number): void {
  if (!Number.isInteger(itemId) || itemId < 1) return;
  try {
    fs.rmSync(path.join(UPLOAD_ROOT, String(itemId)), { recursive: true, force: true });
  } catch {
    // Best effort only.
  }
}
