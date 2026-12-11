import QRCode from "qrcode";

/** A real, scannable QR code drawn on the server as SVG. */
export async function QrCode({ value, size = 112, label }: { value: string; size?: number; label: string }) {
  const svg = await QRCode.toString(value, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#17191f", light: "#ffffff" } });
  return <div role="img" aria-label={label} style={{ width: size, height: size }} className="[&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />;
}
