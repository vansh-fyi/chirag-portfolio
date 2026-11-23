export function isSafeContentUrl(value: string): boolean {
  if (
    [...value].some(
      (char) => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127 || char === '\\',
    )
  )
    return false;
  if (!/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(value)) return false;
  try {
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(
      new URL(value, 'https://portfolio.invalid').protocol,
    );
  } catch {
    return false;
  }
}
