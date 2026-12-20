export function sanitizeIndianPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, "");
  const national = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return national.slice(0, 10);
}

export function getIndianNationalPhoneNumber(value?: string): string {
  if (!value) return "";
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : "";
}

export function toIndianE164(value: string): string | undefined {
  const digits = value.replace(/\D/g, "");
  const national = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^\d{10}$/.test(national) ? `+91${national}` : undefined;
}
