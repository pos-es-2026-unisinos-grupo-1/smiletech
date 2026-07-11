export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function formatEmail(value: string): string {
  return value.toLowerCase().trim();
}
