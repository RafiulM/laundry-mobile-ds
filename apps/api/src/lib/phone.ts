export function phoneDigits(raw: string) {
  return raw.replace(/\D/g, "");
}

// Compare local and international forms: 0812…, 812…, 62812…
export function phoneCandidates(raw: string) {
  const digits = phoneDigits(raw);
  const candidates = new Set<string>([digits]);
  if (digits.startsWith("62")) candidates.add(`0${digits.slice(2)}`);
  if (digits.startsWith("0")) candidates.add(`62${digits.slice(1)}`);
  if (digits.startsWith("8")) {
    candidates.add(`0${digits}`);
    candidates.add(`62${digits}`);
  }
  return [...candidates].filter(Boolean);
}
