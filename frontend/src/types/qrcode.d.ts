declare module "qrcode" {
  type Options = { width?: number; margin?: number; color?: { dark?: string; light?: string } };
  const QRCode: { toDataURL(text: string, options?: Options): Promise<string> };
  export default QRCode;
}
