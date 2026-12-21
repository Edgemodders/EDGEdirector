// A search takes loose words (the Edgemodders rule for Search, 2026-12-20): "sitting" finds what
// is named "sit", "walks" what is named "walk". This is the whole of it: each typed word is tried
// as typed and as its plain stem. The Filter does not use it: a filter matches exactly what was typed.
// No VS Code imports.

/** A word's forms for a search: the word, and its stem when it has an ending (-ing, -ed, -es, -s). All in lower case. */
export function wordForms(word: string): string[] {
  const w = word.toLowerCase();
  let stem = w;
  if (w.length > 5 && w.endsWith("ing")) stem = undoubled(w.slice(0, -3));
  else if (w.length > 4 && w.endsWith("ed")) stem = undoubled(w.slice(0, -2));
  else if (w.length > 4 && w.endsWith("es")) stem = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) stem = w.slice(0, -1);
  return stem !== w && stem.length >= 3 ? [w, stem] : [w];
}

/** "sitt" is "sit", "runn" is "run": a consonant doubled before an ending is one again. */
function undoubled(s: string): string {
  const last = s[s.length - 1];
  return s.length > 3 && last === s[s.length - 2] && !"aeiou".includes(last) ? s.slice(0, -1) : s;
}

/** The typed words of a search, each with its forms. */
export function searchWords(text: string): string[][] {
  return text.toLowerCase().split(/\s+/).filter(Boolean).map(wordForms);
}

/** Whether a text has every word of a search, in any of the word's forms. */
export function hasWords(text: string, words: string[][]): boolean {
  const low = text.toLowerCase();
  return words.every((forms) => forms.some((f) => low.includes(f)));
}
