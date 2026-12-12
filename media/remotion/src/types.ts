export type Spell = {
  club_name: string; country: string; year_from: string; year_to: string; ongoing: boolean;
  elo_start: number; elo_end: number; elo_delta: number; elo_peak: number; peak_year: string;
  rank_start: number; rank_end: number; won: number; drawn: number; lost: number;
  primary: string; secondary: string; line: string;
  series: [number, number][]; own: [number, number][];
  coaches: Coach[];
};
export type Coach = {name: string; year_from: string; year_to: string; matches: number; elo_delta: number; win_pct: number; club_name?: string; line?: string};
export type Scene = {id: string; type: 'text' | 'spell' | 'career' | 'coach'; spell?: number | null; seconds: number; big: string; small: string; text: string; voice?: {src: string; seconds: number}};
export type StoryProps = {
  slug: string; lang: 'tr' | 'en'; title: string; subject: string;
  labels: Record<string, string>; spells: Spell[]; scenes: Scene[];
  coachBoard: Coach[]; peakCoach: Record<string, string>;
};
