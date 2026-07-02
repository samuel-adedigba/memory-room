"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";

export function QRCodeCard({ url, filename = "memory-room-qr" }: { url: string; filename?: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, { width: 480, margin: 1, color: { dark: "#1f1b24", light: "#ffffff" } })
      .then((d) => !cancelled && setDataUrl(d))
      .catch(() => toast.error("Couldn't generate the QR code. Try refreshing the page."));
    return () => {
      cancelled = true;
    };
  }, [url]);

  function download() {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${filename}.png`;
    a.click();
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex h-52 w-52 items-center justify-center rounded-2xl border border-neutral-100 bg-white p-3 shadow-soft">
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dataUrl} alt="QR code that opens this memory room" className="h-full w-full" />
        ) : (
          <div className="h-full w-full animate-pulse rounded-xl bg-neutral-100" />
        )}
      </div>
      <Button variant="secondary" size="sm" onClick={download} disabled={!dataUrl}>
        <Download className="h-4 w-4" /> Download QR code
      </Button>
    </div>
  );
}
