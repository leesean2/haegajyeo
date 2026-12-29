export type Place = { id: string; name: string; alias: string[]; lat: number; lon: number; rise?: boolean };
export type Claim = { place: string; q: string; w: string; m: string; line: string };
export type Answers = { at: string; weeks: string[]; questions: Record<string, string>; total: number; mentioned: number; claims: Claim[]; failed?: string };
