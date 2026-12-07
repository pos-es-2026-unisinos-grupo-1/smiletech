/** Minúsculas e sem acento, para comparar texto em português. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

const TITLES = new Set(['dr', 'dra', 'doutor', 'doutora']);
const FILLER_WORDS = new Set(['a', 'o', 'as', 'os', 'de', 'da', 'do', 'das', 'dos', 'com', 'e']);

/** Palavras de um nome ou termo, sem título ("Dra.") nem preposição. */
export function significantWords(text: string): string[] {
  return normalize(text)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 0 && !TITLES.has(word) && !FILLER_WORDS.has(word));
}
