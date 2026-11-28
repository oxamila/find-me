import { readFile } from "node:fs/promises";
import { notFound } from "next/navigation";
import { photoPath } from "@/lib/images";
import { photoType } from "@/lib/photos";

// Photos are public: the board is meant to be browsed by everyone.
export async function GET(_request: Request, { params }: { params: Promise<{ item: string; file: string }> }) {
  const { item, file } = await params;
  if (!/^\d{1,9}$/.test(item)) notFound();

  const target = photoPath(Number(item), file);
  if (!target) notFound();

  let bytes: Buffer;
  try {
    bytes = await readFile(target);
  } catch {
    notFound();
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": photoType(file),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Disposition": `inline; filename="${file}"`,
    },
  });
}
