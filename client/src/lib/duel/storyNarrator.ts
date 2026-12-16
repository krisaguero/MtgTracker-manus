import type {
  DuelNarrationResult,
  DuelSimulationResult,
  NarratedTurn,
  NarratorPersona,
} from './types';

export function buildCompressedLogPrompt(sim: DuelSimulationResult): string {
  const lines = sim.combat_log.map(
    (entry) =>
      `T${entry.turn}(${entry.active_player}): P1[${entry.p1_life}hp] ${entry.p1_action} | P2[${entry.p2_life}hp] ${entry.p2_action}${entry.twist_event ? ` | TWIST: ${entry.twist_event}` : ''}`
  );
  return [
    `Format: ${sim.format} | P1: ${sim.p1.name} (${sim.p1.commander}) vs P2: ${sim.p2.name} (${sim.p2.commander})`,
    `Winner: ${sim.winner} via ${sim.win_condition} on Turn ${sim.turns_played}. MVP: ${sim.mvp_card}`,
    ...lines,
  ].join('\n');
}

function formatTurnByPersona(
  persona: NarratorPersona,
  sim: DuelSimulationResult,
  entry: DuelSimulationResult['combat_log'][number]
): string {
  const actor = entry.active_player === 'p1' ? sim.p1.name : sim.p2.name;
  const actorAction = entry.active_player === 'p1' ? entry.p1_action : entry.p2_action;
  const oppAction = entry.active_player === 'p1' ? entry.p2_action : entry.p1_action;
  const twistSuffix = entry.twist_event ? ` ${entry.twist_event}` : '';

  switch (persona) {
    case 'Esports Shoutcaster':
      return `Turn ${entry.turn}, ${actor} is on the clock! ${actorAction} Across the table, ${oppAction} Scoreboard reads ${sim.p1.name} at ${entry.p1_life} life, ${sim.p2.name} at ${entry.p2_life}!${twistSuffix}`;
    case 'Dark Phyrexian Chronicler':
      return `Cycle ${entry.turn}. ${actor} advances the perfection protocol: ${actorAction} Resistance response: ${oppAction} Vitality reserves stand at ${entry.p1_life} and ${entry.p2_life}.${twistSuffix}`;
    case 'Starfleet Tactical Log':
      return `Stardate Turn ${entry.turn}. ${actor} executes tactical maneuver: ${actorAction} Counter-sensor report: ${oppAction} Hull integrity at ${entry.p1_life} versus ${entry.p2_life}.${twistSuffix}`;
    case '90s Fantasy Novel':
    default:
      return `On the ${entry.turn}${entry.turn === 1 ? 'st' : entry.turn === 2 ? 'nd' : entry.turn === 3 ? 'rd' : 'th'} turn of the duel, ${actor} channeled mana across the battlefield: ${actorAction} In answer, ${oppAction} The life totals stood at ${entry.p1_life} to ${entry.p2_life}.${twistSuffix}`;
  }
}

export function buildFallbackNarration(
  sim: DuelSimulationResult,
  persona: NarratorPersona = '90s Fantasy Novel'
): DuelNarrationResult {
  const winnerName =
    sim.winner === 'p1' ? sim.p1.name : sim.winner === 'p2' ? sim.p2.name : 'Both Planeswalkers';
  const headline =
    sim.winner === 'draw'
      ? `${sim.p1.name} & ${sim.p2.name} Fight to a Draw (${sim.turns_played} Turns)`
      : `${winnerName} Claims Victory on Turn ${sim.turns_played} — ${sim.win_condition}`;

  const turns: NarratedTurn[] = sim.combat_log.map((entry) => ({
    turn: entry.turn,
    cue: entry.cue,
    text: formatTurnByPersona(persona, sim, entry),
  }));

  const summary =
    persona === 'Starfleet Tactical Log'
      ? `Simulation concluded after ${sim.turns_played} turns. Outcome: ${winSummary(sim, winnerName)}. Primary asset: ${sim.mvp_card}.`
      : `${winnerName} sealed the match via ${sim.win_condition}, with ${sim.mvp_card} earning MVP honors.`;

  return {
    persona,
    source: 'template-fallback',
    headline,
    turns,
    summary,
  };
}

function winSummary(sim: DuelSimulationResult, winnerName: string): string {
  return `${winnerName} (${sim.win_condition})`;
}
