import QRCode from "qrcode";

export async function generateQrCodeForUrl(url: string) {
  return QRCode.toDataURL(url, { width: 400, margin: 2 });
}
