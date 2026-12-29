export const SUNSET = /일몰|낙조|노을|석양|해넘이|해 ?질|해가? ?지는/;
export const SEASON = /[0-9]+월|겨울|여름|봄|가을|계절|동지|하지/;

/** 화면에 옮길 한 줄. 마크다운 기호, 링크, 출처 번호를 지운다. */
export function quote(line: string) {
  const s = line.replace(/\(?\[[^\]]*\]\([^)\s]*\)?\)?|\[\d+\]/g, "").replace(/[*#|]+/g, " ").replace(/\\/g, "").replace(/\s+/g, " ").trim().replace(/^(?:[-•]|\d+[.)])\s*/, "");
  return s.length > 120 ? `${s.slice(0, 119)}…` : s;
}
