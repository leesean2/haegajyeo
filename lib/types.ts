export type Place = { id: string; name: string; alias: string[]; lat: number; lon: number; rise?: boolean; page?: string };
export type Claim = { place: string; q: string; w: string; m: string; line: string };
/** sea는 그 주 7일 가운데 해가 바다로 지는 날 수 */
export type Checked = Claim & { sea: number };
export type Answers = { at: string; weeks: string[]; questions: Record<string, { text: string; category: string }>; categories: Record<string, string>; total: number; mentioned: number; seasonal: number; claims: Claim[]; failed?: string };
