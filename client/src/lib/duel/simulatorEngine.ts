import type {
  DuelFormat,
  DuelSimulationResult,
  HydratedCard,
  MonteCarloSummary,
  ParsedDeckProfile,
  TableTwistId,
  TurnLogEntry,
} from './types';

function hashSeed(seed: string): number {
  let h = 1779033703;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h >>> 0) || 1;
}

function createPrng(seed: string): () => number {
  let state = hashSeed(seed);
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithPrng<T>(items: T[], rand: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface BoardPermanent {
  card: HydratedCard;
  tapped: boolean;
  buffPower: number;
  buffToughness: number;
  equippedCount: number;
}

interface PlayerState {
  id: 'p1' | 'p2';
  name: string;
  commander: HydratedCard;
  commanderInZone: boolean;
  commanderCasts: number;
  life: number;
  commanderDamageTaken: number;
  library: HydratedCard[];
  hand: HydratedCard[];
  lands: number;
  rampCount: number;
  treasures: number;
  permanents: BoardPermanent[];
  graveyard: HydratedCard[];
  hasWildsEmblem: boolean;
  damageDealtByCard: Map<string, number>;
}

function drawOpeningHand(
  deckCards: HydratedCard[],
  commanderName: string,
  rand: () => number
): { commander: HydratedCard; library: HydratedCard[]; hand: HydratedCard[] } {
  const commander =
    deckCards.find((c) => c.is_commander) ??
    deckCards.find((c) => c.name === commanderName) ??
    deckCards[0];

  const mainDeck = deckCards.filter((c) => c !== commander);
  const shuffled = shuffleWithPrng(mainDeck, rand);
  let hand = shuffled.slice(0, 7);
  let library = shuffled.slice(7);

  // Mulligan rule: <2 or >5 lands -> mulligan to 6, tuck highest MV non-land
  const landCount = hand.filter((c) => c.is_land).length;
  if ((landCount < 2 || landCount > 5) && shuffled.length >= 7) {
    const reshuffled = shuffleWithPrng([...hand, ...library], rand);
    hand = reshuffled.slice(0, 7);
    library = reshuffled.slice(7);
    let tuckIdx = -1;
    let maxMv = -1;
    hand.forEach((c, idx) => {
      if (!c.is_land && c.mana_value > maxMv) {
        maxMv = c.mana_value;
        tuckIdx = idx;
      }
    });
    if (tuckIdx >= 0) {
      const [tucked] = hand.splice(tuckIdx, 1);
      library.push(tucked);
    }
  }

  return { commander, library, hand };
}

function initPlayer(
  id: 'p1' | 'p2',
  profile: ParsedDeckProfile,
  startingLife: number,
  rand: () => number
): PlayerState {
  const { commander, library, hand } = drawOpeningHand(
    profile.cards,
    profile.commanderName,
    rand
  );
  return {
    id,
    name: profile.name,
    commander,
    commanderInZone: true,
    commanderCasts: 0,
    life: startingLife,
    commanderDamageTaken: 0,
    library,
    hand,
    lands: 0,
    rampCount: 0,
    treasures: 0,
    permanents: [],
    graveyard: [],
    hasWildsEmblem: false,
    damageDealtByCard: new Map(),
  };
}

function totalArtifactMv(p: PlayerState): number {
  return p.permanents.reduce(
    (sum, perm) =>
      perm.card.is_ramp || perm.card.is_equipment ? sum + perm.card.mana_value : sum,
    0
  );
}

function executeTurn(
  active: PlayerState,
  defender: PlayerState,
  turn: number,
  format: DuelFormat,
  twist: TableTwistId,
  bountyUnlocked: { value: boolean }
): TurnLogEntry {
  const actions: string[] = [];
  const defActions: string[] = [];
  let twistEvent: string | undefined;
  let cue: TurnLogEntry['cue'] = 'cast';
  let creaturesDiedThisTurn = 0;
  const defStartLife = defender.life;

  // Untap
  for (const perm of active.permanents) perm.tapped = false;

  // Upkeep Twist: Orbital Supremacy
  if (twist === 'orbital-supremacy' && totalArtifactMv(active) > totalArtifactMv(defender)) {
    active.treasures += 1;
    twistEvent = 'Orbital Supremacy grants a tapped Treasure token.';
    cue = 'twist';
  }

  // Draw
  if (active.library.length > 0) {
    active.hand.push(active.library.shift()!);
  }

  // Play land
  const landIdx = active.hand.findIndex((c) => c.is_land);
  if (landIdx >= 0) {
    const [land] = active.hand.splice(landIdx, 1);
    active.lands += 1;
    actions.push(`Plays ${land.name}.`);
  }

  let availableMana = active.lands + active.rampCount + active.treasures;

  // Cast Ramp first
  const rampIdx = active.hand.findIndex((c) => c.is_ramp && c.mana_value <= availableMana);
  if (rampIdx >= 0) {
    const [ramp] = active.hand.splice(rampIdx, 1);
    availableMana -= ramp.mana_value;
    active.rampCount += 1;
    active.permanents.push({
      card: ramp,
      tapped: false,
      buffPower: 0,
      buffToughness: 0,
      equippedCount: 0,
    });
    actions.push(`Casts ${ramp.name}.`);
  }

  // Cast Commander if in zone and affordable
  const commanderCost = active.commander.mana_value + active.commanderCasts * 2;
  if (active.commanderInZone && commanderCost <= availableMana) {
    availableMana -= commanderCost;
    active.commanderInZone = false;
    active.commanderCasts += 1;
    active.permanents.push({
      card: active.commander,
      tapped: false,
      buffPower: 0,
      buffToughness: 0,
      equippedCount: 0,
    });
    actions.push(`Deploys commander ${active.commander.name}.`);
    cue = 'commander';
  }

  // Cast highest-threat creature or equipment
  let castMore = true;
  while (castMore) {
    let bestIdx = -1;
    let bestWeight = -1;
    active.hand.forEach((c, idx) => {
      if (!c.is_land && !c.is_removal && !c.is_board_wipe && c.mana_value <= availableMana) {
        if (c.threat_weight > bestWeight) {
          bestWeight = c.threat_weight;
          bestIdx = idx;
        }
      }
    });
    if (bestIdx >= 0) {
      const [spell] = active.hand.splice(bestIdx, 1);
      availableMana -= spell.mana_value;
      if (spell.is_equipment && active.permanents.some((p) => p.card.is_creature)) {
        const target = active.permanents.find((p) => p.card.is_creature)!;
        target.buffPower += 2;
        target.buffToughness += 1;
        target.equippedCount += 1;
        actions.push(`Casts and equips ${spell.name} onto ${target.card.name}.`);
      } else {
        active.permanents.push({
          card: spell,
          tapped: false,
          buffPower: 0,
          buffToughness: 0,
          equippedCount: 0,
        });
        actions.push(`Casts ${spell.name}.`);
      }
    } else {
      castMore = false;
    }
  }

  // Targeted removal check
  const removalIdx = active.hand.findIndex((c) => c.is_removal && c.mana_value <= availableMana);
  if (removalIdx >= 0) {
    let targetIdx = -1;
    let maxThreat = 6;
    defender.permanents.forEach((p, idx) => {
      if (p.card.is_creature && (p.card.makes_it_hum || p.card.threat_weight >= maxThreat)) {
        maxThreat = p.card.threat_weight;
        targetIdx = idx;
      }
    });
    if (targetIdx >= 0) {
      const [rem] = active.hand.splice(removalIdx, 1);
      availableMana -= rem.mana_value;
      const [removed] = defender.permanents.splice(targetIdx, 1);
      creaturesDiedThisTurn += 1;
      if (removed.card === defender.commander) {
        defender.commanderInZone = true;
      } else {
        defender.graveyard.push(removed.card);
      }
      actions.push(`Fires ${rem.name} at ${removed.card.name}.`);
    }
  }

  // Combat phase
  const attackers = active.permanents.filter((p) => p.card.is_creature && p.card.power + p.buffPower > 0);
  if (attackers.length > 0) {
    let totalDamage = 0;
    let commanderDamage = 0;
    const blockers = defender.permanents.filter((p) => p.card.is_creature);

    for (const atk of attackers) {
      const atkPow = atk.card.power + atk.buffPower + (active.hasWildsEmblem ? 1 + atk.equippedCount : 0);
      const atkTgh = atk.card.toughness + atk.buffToughness + (active.hasWildsEmblem ? 1 + atk.equippedCount : 0);
      atk.tapped = true;

      const blockerIdx = blockers.findIndex(
        (b) => b.card.power + b.buffPower >= atkTgh && !atk.card.keywords.includes('Flying')
      );
      if (blockerIdx >= 0) {
        const blocker = blockers.splice(blockerIdx, 1)[0];
        const blkPow = blocker.card.power + blocker.buffPower;
        const blkTgh = blocker.card.toughness + blocker.buffToughness;
        if (blkPow >= atkTgh) {
          const idxInPerm = active.permanents.indexOf(atk);
          if (idxInPerm >= 0) active.permanents.splice(idxInPerm, 1);
          creaturesDiedThisTurn += 1;
          if (atk.card === active.commander) active.commanderInZone = true;
          else active.graveyard.push(atk.card);
        }
        if (atkPow >= blkTgh) {
          const idxInDef = defender.permanents.indexOf(blocker);
          if (idxInDef >= 0) defender.permanents.splice(idxInDef, 1);
          creaturesDiedThisTurn += 1;
          if (blocker.card === defender.commander) defender.commanderInZone = true;
          else defender.graveyard.push(blocker.card);
        }
        defActions.push(`${blocker.card.name} trades with ${atk.card.name}.`);
        if (cue === 'cast') cue = 'combat';
      } else {
        totalDamage += atkPow;
        if (atk.card === active.commander) {
          commanderDamage += atkPow;
        }
        active.damageDealtByCard.set(
          atk.card.name,
          (active.damageDealtByCard.get(atk.card.name) ?? 0) + atkPow
        );
      }
    }

    if (totalDamage > 0) {
      defender.life = Math.max(0, defender.life - totalDamage);
      defender.commanderDamageTaken += commanderDamage;
      actions.push(`Attacks for ${totalDamage} damage${commanderDamage > 0 ? ` (${commanderDamage} commander)` : ''}.`);
      if (cue === 'cast') cue = 'combat';
    }

    // Bounty of the Wilds Twist
    if (twist === 'bounty-of-the-wilds' && !bountyUnlocked.value && totalDamage >= 10) {
      bountyUnlocked.value = true;
      active.hasWildsEmblem = true;
      twistEvent = `${active.name} unlocks Bounty of the Wilds emblem!`;
      cue = 'twist';
    }
  }

  // Great Aurora Twist
  if (
    twist === 'the-great-aurora' &&
    (defStartLife - defender.life >= 10 || creaturesDiedThisTurn >= 5)
  ) {
    for (const p of [active, defender]) {
      const count = p.hand.length;
      p.hand = [];
      for (let i = 0; i < count && p.library.length > 0; i++) {
        p.hand.push(p.library.shift()!);
      }
    }
    twistEvent = 'The Great Aurora triggers — both players exile and redraw their hands!';
    cue = 'twist';
  }

  // End step Orbital Supremacy card draw
  if (twist === 'orbital-supremacy' && totalArtifactMv(active) > totalArtifactMv(defender)) {
    if (active.library.length > 0) {
      active.hand.push(active.library.shift()!);
    }
  }

  if (
    defender.life <= 0 ||
    (format === 'Commander' && defender.commanderDamageTaken >= 21)
  ) {
    cue = 'lethal';
  }

  if (actions.length === 0) actions.push('Draws and passes turn.');
  if (defActions.length === 0) defActions.push('Holds mana open.');

  return {
    turn,
    active_player: active.id,
    p1_action: active.id === 'p1' ? actions.join(' ') : defActions.join(' '),
    p2_action: active.id === 'p2' ? actions.join(' ') : defActions.join(' '),
    p1_life: active.id === 'p1' ? active.life : defender.life,
    p2_life: active.id === 'p2' ? active.life : defender.life,
    p1_commander_damage_dealt:
      active.id === 'p1' ? defender.commanderDamageTaken : active.commanderDamageTaken,
    p2_commander_damage_dealt:
      active.id === 'p2' ? defender.commanderDamageTaken : active.commanderDamageTaken,
    p1_board: (active.id === 'p1' ? active : defender).permanents.map((p) => p.card.name),
    p2_board: (active.id === 'p2' ? active : defender).permanents.map((p) => p.card.name),
    twist_event: twistEvent,
    cue,
  };
}

export function simulateDuel(
  p1Profile: ParsedDeckProfile,
  p2Profile: ParsedDeckProfile,
  options: {
    format?: DuelFormat;
    seed?: string;
    maxTurns?: number;
    tableTwist?: TableTwistId;
  } = {}
): DuelSimulationResult {
  const format: DuelFormat = options.format ?? 'Commander';
  const seed = options.seed?.trim() || `duel-${Date.now()}`;
  const maxTurns = options.maxTurns ?? 12;
  const tableTwist: TableTwistId = options.tableTwist ?? 'none';
  const startingLife = format === 'Commander' ? 40 : 25;
  const rand = createPrng(seed);

  const p1 = initPlayer('p1', p1Profile, startingLife, rand);
  const p2 = initPlayer('p2', p2Profile, startingLife, rand);

  const combatLog: TurnLogEntry[] = [];
  const bountyUnlocked = { value: false };
  let winner: 'p1' | 'p2' | 'draw' = 'draw';
  let lethalTurn: number | null = null;
  let winCondition = `Turn ${maxTurns} Life Tiebreaker`;

  for (let turn = 1; turn <= maxTurns; turn++) {
    const p1Entry = executeTurn(p1, p2, turn, format, tableTwist, bountyUnlocked);
    combatLog.push(p1Entry);
    if (p2.life <= 0 || (format === 'Commander' && p2.commanderDamageTaken >= 21)) {
      winner = 'p1';
      lethalTurn = turn;
      winCondition =
        format === 'Commander' && p2.commanderDamageTaken >= 21
          ? `Commander Damage (${p2.commanderDamageTaken} total)`
          : 'Lethal Combat Damage (0 Life)';
      break;
    }

    const p2Entry = executeTurn(p2, p1, turn, format, tableTwist, bountyUnlocked);
    combatLog.push(p2Entry);
    if (p1.life <= 0 || (format === 'Commander' && p1.commanderDamageTaken >= 21)) {
      winner = 'p2';
      lethalTurn = turn;
      winCondition =
        format === 'Commander' && p1.commanderDamageTaken >= 21
          ? `Commander Damage (${p1.commanderDamageTaken} total)`
          : 'Lethal Combat Damage (0 Life)';
      break;
    }
  }

  if (winner === 'draw') {
    if (p1.life > p2.life) {
      winner = 'p1';
      winCondition = `Higher Life Total (${p1.life} vs ${p2.life})`;
    } else if (p2.life > p1.life) {
      winner = 'p2';
      winCondition = `Higher Life Total (${p2.life} vs ${p1.life})`;
    } else {
      winCondition = `Split Decision (${p1.life} Life Tie)`;
    }
  }

  // Determine MVP card
  let mvpCard = winner === 'p2' ? p2.commander.name : p1.commander.name;
  let topDmg = -1;
  for (const map of [p1.damageDealtByCard, p2.damageDealtByCard]) {
    for (const [cardName, dmg] of Array.from(map.entries())) {
      if (dmg > topDmg) {
        topDmg = dmg;
        mvpCard = cardName;
      }
    }
  }

  return {
    match_id: `duel-${hashSeed(seed).toString(16)}`,
    seed,
    format,
    table_twist: tableTwist,
    p1: {
      name: p1.name,
      commander: p1.commander.name,
      initial_life: startingLife,
      final_life: p1.life,
      commander_damage_dealt: p2.commanderDamageTaken,
    },
    p2: {
      name: p2.name,
      commander: p2.commander.name,
      initial_life: startingLife,
      final_life: p2.life,
      commander_damage_dealt: p1.commanderDamageTaken,
    },
    winner,
    turns_played: combatLog.length > 0 ? combatLog[combatLog.length - 1].turn : 0,
    lethal_turn: lethalTurn,
    win_condition: winCondition,
    mvp_card: mvpCard,
    combat_log: combatLog,
  };
}

export function runMonteCarloSimulation(
  p1Profile: ParsedDeckProfile,
  p2Profile: ParsedDeckProfile,
  options: {
    format?: DuelFormat;
    baseSeed?: string;
    runs?: number;
    tableTwist?: TableTwistId;
  } = {}
): MonteCarloSummary {
  const runs = Math.max(1, Math.min(200, options.runs ?? 100));
  const format = options.format ?? 'Commander';
  const baseSeed = options.baseSeed?.trim() || 'mc-seed';
  const tableTwist = options.tableTwist ?? 'none';

  let p1Wins = 0;
  let p2Wins = 0;
  let draws = 0;
  let totalTurns = 0;
  const winReasons = new Map<string, number>();

  for (let i = 0; i < runs; i++) {
    const res = simulateDuel(p1Profile, p2Profile, {
      format,
      seed: `${baseSeed}#${i}`,
      tableTwist,
    });
    if (res.winner === 'p1') p1Wins += 1;
    else if (res.winner === 'p2') p2Wins += 1;
    else draws += 1;
    totalTurns += res.turns_played;
    winReasons.set(res.win_condition, (winReasons.get(res.win_condition) ?? 0) + 1);
  }

  let topWinCondition = 'Lethal Combat Damage';
  let maxReasonCount = 0;
  for (const [reason, count] of Array.from(winReasons.entries())) {
    if (count > maxReasonCount) {
      maxReasonCount = count;
      topWinCondition = reason;
    }
  }

  return {
    runs,
    format,
    table_twist: tableTwist,
    p1_name: p1Profile.name,
    p2_name: p2Profile.name,
    p1_wins: p1Wins,
    p2_wins: p2Wins,
    draws,
    p1_win_rate: Math.round((p1Wins / runs) * 1000) / 10,
    p2_win_rate: Math.round((p2Wins / runs) * 1000) / 10,
    average_turns: Math.round((totalTurns / runs) * 10) / 10,
    top_win_condition: topWinCondition,
  };
}
