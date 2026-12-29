export type Place = { id: string; name: string; alias: string[]; lat: number; lon: number };
export type Claim = { place: string; q: string; w: string; m: string; line: string };
export type Answers = { at: string; weeks: string[]; questions: Record<string, string>; total: number; mentioned: number; seasoned: number; claims: Claim[]; failed?: string };
