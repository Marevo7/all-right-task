const PRICE_PATTERN = /\$(\d+)\.(\d{2})/;

export function parsePriceToCents(text: string): number {
  const match = PRICE_PATTERN.exec(text);
  if (!match) {
    throw new Error(`Cannot parse price from "${text}"`);
  }
  const [, dollars, cents] = match;
  return Number(dollars) * 100 + Number(cents);
}
