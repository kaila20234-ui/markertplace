import { authenticator } from "otplib";
import QRCode from "qrcode";

export function generateTwoFactorSecret() {
  return authenticator.generateSecret();
}

export async function generateQrCodeDataUrl(email: string, secret: string) {
  const otpauthUrl = authenticator.keyuri(email, "Marketplace", secret);
  return QRCode.toDataURL(otpauthUrl);
}

export function verifyTwoFactorToken(secret: string, token: string): boolean {
  try {
    return authenticator.verify({ token, secret });
  } catch {
    return false;
  }
}
