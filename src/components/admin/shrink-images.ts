"use client";

import { startTransition, useState } from "react";

/** Vercel turns away any request over 4.5 MB, so a photo bigger than this is made smaller in the browser before it
 *  is sent. The server resizes every image to 1600px anyway, so nothing visible is lost. */
const LIMIT = 3.5 * 1024 * 1024;
const MAX_SIDE = 2400;

const toBlob = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));

async function shrink(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); // keeps phone photos the right way up
    let side = MAX_SIDE;
    let quality = 0.9;
    for (let attempt = 0; attempt < 4; attempt++, side = Math.round(side * 0.8), quality -= 0.1) {
      const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) break;
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      let blob = await toBlob(canvas, "image/webp", quality); // keeps transparency
      if (!blob || blob.type !== "image/webp") {
        // This browser can't make WebP: use JPEG on a white background.
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        blob = await toBlob(canvas, "image/jpeg", quality);
      }
      if (blob && blob.size <= LIMIT) {
        const ext = blob.type === "image/webp" ? ".webp" : ".jpg";
        return new File([blob], file.name.replace(/\.[^.]+$/, "") + ext, { type: blob.type });
      }
    }
  } catch {
    /* the browser can't read it: send it as it is and let the server explain */
  }
  return file;
}

/** For a form that uploads images: when a chosen file is too big to send, stop the normal submit, make the file
 *  smaller, then run the form's action with the same fields (and the button that was pressed). */
export function useShrinkImages(run: (fd: FormData) => void) {
  const [preparing, setPreparing] = useState(false);
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    const inputs = Array.from(form.querySelectorAll<HTMLInputElement>('input[type="file"]'));
    if (!inputs.some((i) => Array.from(i.files ?? []).some((f) => f.size > LIMIT))) return;
    e.preventDefault();
    const fd = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
    setPreparing(true);
    void (async () => {
      for (const [key, value] of Array.from(fd.entries())) {
        if (value instanceof File && value.size > LIMIT) fd.set(key, await shrink(value));
      }
      setPreparing(false);
      startTransition(() => run(fd));
    })();
  }
  return { onSubmit, preparing };
}
