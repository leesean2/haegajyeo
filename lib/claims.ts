export const SUNSET = /일몰|낙조|노을|석양|해넘이|(?<![가-힣])해 ?질|(?<![가-힣])해가? ?지는/;

/** 노을 문장이 철마다 해 지는 방향이 달라진다고 알려 주는지 */
export const seasonal = (line: string) => /계절|철|겨울|여름|봄|가을|동지|하지|\d ?월/.test(line) && /방향|각도|방위|수평선|지는 (?:곳|자리|위치|쪽)/.test(line);

/** 화면에 옮길 한 줄. 마크다운 기호, 링크, 출처 번호를 지운다. */
export function quote(line: string) {
  const s = line.replace(/\(?\[[^\]]*\]\([^)\s]*\)?\)?|\[\d+(?:, ?\d+)*\]/g, "").replace(/[*#|]+/g, " ").replace(/\\/g, "").replace(/\s+/g, " ").replace(/ ([,.])(?= |$)/g, "$1").trim().replace(/^(?:[-•]|\d+[.)])\s*/, "");
  return s.length > 120 ? `${s.slice(0, 119)}…` : s;
}

type Named = { id: string; alias: string[] };
const has = (text: string, p: Named) => p.alias.some((a) => text.includes(a));

/** 이 줄의 노을 말이 이 장소 이야기인지. 애매하면 버린다. */
export function about(line: string, place: Named, all: Named[]) {
  const text = line.replace(/[*#|]/g, "");
  if (!SUNSET.test(text) || !has(text, place)) return false;
  if (place.alias.some((a) => new RegExp(`${a}\\S*( 등)?(에 비해|보다)`).test(text))) return false;
  const owner = text.match(/(\S+?)의 (?:아름다운 )?(?:노을|일몰|낙조|석양)/)?.[1];
  if (owner && !has(owner, place) && all.some((p) => has(owner, p))) return false;
  const head = text.match(/^[^:—]{0,40}(?= ?[:—])/)?.[0] ?? "";
  if (has(head, place) && all.filter((p) => has(head, p)).length === 1) return true;
  return text.split(/[.!?] |, /).some((part) => has(part, place) && SUNSET.test(part));
}
