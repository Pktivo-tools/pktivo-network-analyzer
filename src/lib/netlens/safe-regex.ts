/**
 * Compiles user-typed patterns (packet search, `matches` filters) into regexes
 * that cannot backtrack catastrophically, so a crafted pattern cannot freeze the tab.
 */
export const MAX_PATTERN_LENGTH = 200;
export const MAX_SUBJECT_LENGTH = 4096;

export class UnsafePatternError extends Error {}

/** Rejects patterns with backreferences, or a repeated group that itself repeats or alternates. */
export function isRiskyPattern(p: string): boolean {
  if (/\\[1-9]|\\k</.test(p)) return true;
  // stack of flags per open group: does the group contain a quantifier or alternation?
  const stack: { risky: boolean }[] = [];
  let inClass = false;
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === "\\") { i++; continue; }
    if (inClass) { if (c === "]") inClass = false; continue; }
    if (c === "[") { inClass = true; continue; }
    if (c === "(") { stack.push({ risky: false }); continue; }
    const top = stack[stack.length - 1];
    if (c === "|" && top) { top.risky = true; continue; }
    if ((c === "*" || c === "+" || c === "{") && top) top.risky = true;
    if (c === "?" && top && p[i - 1] !== "(") top.risky = true;
    if (c === ")") {
      const g = stack.pop();
      const next = p[i + 1];
      const quantified = next === "*" || next === "+" || next === "{" || next === "?";
      if (g?.risky && quantified && next !== "?") return true;
      const parent = stack[stack.length - 1];
      if (parent && (g?.risky || quantified)) parent.risky = true;
    }
  }
  return false;
}

export function compileSafeRegex(pattern: string): RegExp {
  if (pattern.length > MAX_PATTERN_LENGTH) {
    throw new UnsafePatternError(`Patterns can be at most ${MAX_PATTERN_LENGTH} characters.`);
  }
  if (isRiskyPattern(pattern)) {
    throw new UnsafePatternError("That pattern repeats a repeating group or uses back-references, which could freeze the page. Simplify it.");
  }
  return new RegExp(pattern, "i");
}

export function safeTest(re: RegExp, s: string): boolean {
  return re.test(s.length > MAX_SUBJECT_LENGTH ? s.slice(0, MAX_SUBJECT_LENGTH) : s);
}
