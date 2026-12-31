// Numbers are SHOWN as digits ("25 cookies") but TIMED and COUNTED as they are said ("twenty five cookies"). Pure, no imports.
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const SCALE: Record<string, number> = { hundred: 100, thousand: 1000, million: 1000000 };

const unit = (w: string) => ONES.indexOf(w), ten = (w: string) => TENS.indexOf(w) >= 2 ? TENS.indexOf(w) * 10 : -1;

/** Reads one number starting at token `i`: its value and how many tokens it used. `joined(k)` = token k follows k-1 with only a space or hyphen. */
function readNumber(t: string[], i: number, joined: (k: number) => boolean): { value: number; used: number } | undefined {
  let total = 0, part = 0, k = i, last: "none" | "unit" | "ten" | "scale" = "none";
  for (; k < t.length && (k === i || joined(k)); k++) {
    const w = t[k]!;
    if (w === "and" && last === "scale" && joined(k + 1) && (unit(t[k + 1] ?? "") > 0 || ten(t[k + 1] ?? "") > 0)) continue;
    if (unit(w) >= 0 && (last === "none" || last === "scale" || (last === "ten" && unit(w) >= 1 && unit(w) <= 9))) { part += unit(w); last = "unit"; }
    else if (ten(w) > 0 && (last === "none" || last === "scale")) { part += ten(w); last = "ten"; }
    else if (w === "hundred" && part > 0 && part < 100) { part *= 100; last = "scale"; }
    else if ((w === "thousand" || w === "million") && part > 0) { total += part * SCALE[w]!; part = 0; last = "scale"; }
    else break;
  }
  return k === i ? undefined : { value: total + part, used: k - i };
}

/** "Three hours, twenty-five cookies" -> "3 hours, 25 cookies". A lone "one" stays a word ("one day", "no one"), and so do "high five" and "cloud nine". */
export function toDigits(text: string): string {
  const found = [...text.matchAll(/[A-Za-z]+(?:['\u2019][A-Za-z]+)?/g)];
  const t = found.map(m => m[0].toLowerCase()), end = (k: number) => found[k]!.index! + found[k]![0].length;
  const joined = (k: number) => k > 0 && k < found.length && /^[ -]$/.test(text.slice(end(k - 1), found[k]!.index!));
  let out = "", done = 0;
  for (let i = 0; i < t.length; i++) {
    if (joined(i) && ((t[i - 1] === "high" && t[i] === "five") || (t[i - 1] === "cloud" && t[i] === "nine"))) continue;
    // "a hundred", "a thousand" -> 100, 1000
    const a = t[i] === "a" && joined(i + 1) && (t[i + 1] === "hundred" || t[i + 1] === "thousand");
    const n = a ? { value: SCALE[t[i + 1]!]!, used: 2 } : readNumber(t, i, joined);
    if (!n || (n.used === 1 && t[i] === "one")) continue;
    // "you two", "we three", "the two of us" are people, not a count: "What are you 2 doing?" read wrong
    if (n.used === 1 && (t[i] === "two" || t[i] === "three") && joined(i) && (/^(?:you|we|us|them|those|these)$/.test(t[i - 1]!) || (t[i - 1] === "the" && t[i + 1] === "of"))) continue;
    if (n.used === 1 && (t[i] === "two" || t[i] === "three") && t[i + 1] === "of" && /^(?:them|us|you)$/.test(t[i + 2] ?? "")) continue;
    out += text.slice(done, found[i]!.index!) + String(n.value);
    done = end(i + n.used - 1);
    i += n.used - 1;
  }
  return out + text.slice(done);
}

function cardinal(n: number): string[] {
  if (n < 20) return [ONES[n]!];
  if (n < 100) return [TENS[Math.floor(n / 10)]!, ...(n % 10 ? [ONES[n % 10]!] : [])];
  for (const [name, size] of [["million", 1000000], ["thousand", 1000], ["hundred", 100]] as const)
    if (n >= size) return [...cardinal(Math.floor(n / size)), name, ...(n % size ? cardinal(n % size) : [])];
  return [];
}

/** The words somebody SAYS for one written word: "25." -> twenty, five. A word without digits is returned as it is (punctuation and all). */
export function spoken(word: string): string[] {
  if (!/\d/.test(word)) return [word];
  const out: string[] = [];
  for (const m of word.matchAll(/(\$)?(\d[\d,]*)(?:[.:](\d+))?(st|nd|rd|th|s)?(%)?|[A-Za-z]+/g)) {
    if (!m[2]) { out.push(m[0]); continue; }
    const digits = m[2].replace(/,/g, ""), n = Number(digits);
    const year = digits.length === 4 && !m[2].includes(",") && n >= 1100 && n <= 2099 && n % 1000 >= 100;
    out.push(...(n > 999999999 ? digits.split("").map(d => ONES[Number(d)]!) : year ? [...cardinal(Math.floor(n / 100)), ...(n % 100 ? cardinal(n % 100) : ["hundred"])] : cardinal(n)));
    if (m[3]) out.push(...cardinal(Number(m[3])));
    if (m[1]) out.push("dollars");
    if (m[5]) out.push("percent");
  }
  return out;
}

/** How many words are said for a line (the number the 115-145 limit means). */
export const spokenCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).reduce((n, w) => n + (/[A-Za-z0-9]/.test(w) ? spoken(w).length : 1), 0);
