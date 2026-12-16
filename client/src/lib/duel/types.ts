export type DuelFormat = 'Commander' | 'Brawlternative';

export type NarratorPersona =
  | '90s Fantasy Novel'
  | 'Esports Shoutcaster'
  | 'Dark Phyrexian Chronicler'
  | 'Starfleet Tactical Log';

export type TableTwistId =
  | 'none'
  | 'orbital-supremacy'
  | 'the-great-aurora'
  | 'bounty-of-the-wilds';

export interface HydratedCard {
  name: string;
  mana_value: number;
  cmc: number;
  colors: string[];
  type_line: string;
  is_land: boolean;
  is_creature: boolean;
  is_removal: boolean;
  is_board_wipe: boolean;
  is_ramp: boolean;
  is_equipment: boolean;
  is_commander: boolean;
  power: number;
  toughness: number;
  keywords: string[];
  oracle_text: string;
  makes_it_hum: boolean;
  threat_weight: number;
  set_code?: string;
}

export interface ParsedDeckProfile {
  name: string;
  commanderName: string;
  totalCount: number;
  cards: HydratedCard[];
  customSetCount: number;
}

export interface TurnLogEntry {
  turn: number;
  active_player: 'p1' | 'p2';
  p1_action: string;
  p2_action: string;
  p1_life: number;
  p2_life: number;
  p1_commander_damage_dealt: number;
  p2_commander_damage_dealt: number;
  p1_board: string[];
  p2_board: string[];
  twist_event?: string;
  cue: 'cast' | 'combat' | 'commander' | 'twist' | 'lethal';
}

export interface DuelSimulationResult {
  match_id: string;
  seed: string;
  format: DuelFormat;
  table_twist: TableTwistId;
  p1: {
    name: string;
    commander: string;
    initial_life: number;
    final_life: number;
    commander_damage_dealt: number;
  };
  p2: {
    name: string;
    commander: string;
    initial_life: number;
    final_life: number;
    commander_damage_dealt: number;
  };
  winner: 'p1' | 'p2' | 'draw';
  turns_played: number;
  lethal_turn: number | null;
  win_condition: string;
  mvp_card: string;
  combat_log: TurnLogEntry[];
}

export interface MonteCarloSummary {
  runs: number;
  format: DuelFormat;
  table_twist: TableTwistId;
  p1_name: string;
  p2_name: string;
  p1_wins: number;
  p2_wins: number;
  draws: number;
  p1_win_rate: number;
  p2_win_rate: number;
  average_turns: number;
  top_win_condition: string;
}

export interface NarratedTurn {
  turn: number;
  cue: TurnLogEntry['cue'];
  text: string;
}

export interface DuelNarrationResult {
  persona: NarratorPersona;
  source: 'llm' | 'template-fallback';
  headline: string;
  turns: NarratedTurn[];
  summary: string;
}
