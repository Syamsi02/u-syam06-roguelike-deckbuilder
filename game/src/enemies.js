// Emberfall bestiary: each enemy has HP, a sprite glyph and a move pattern.
// A move is one intent: attack (dmg x hits), defend (block), buff (strength),
// debuff (weak/vuln on the player, or wounds into the discard pile).

export const ENEMIES = {
  ashRat:   { name: "Ash Rat", sprite: "🐀", hp: [14, 18], moves: [
    { kind: "attack", dmg: 5 }, { kind: "attack", dmg: 4, hits: 2 }, { kind: "attack", dmg: 7 } ] },
  cinderImp:{ name: "Cinder Imp", sprite: "👺", hp: [18, 24], moves: [
    { kind: "attack", dmg: 6 }, { kind: "debuff", weak: 1 }, { kind: "attack", dmg: 8 } ] },
  sootBat:  { name: "Soot Bat", sprite: "🦇", hp: [12, 16], moves: [
    { kind: "attack", dmg: 3, hits: 2 }, { kind: "attack", dmg: 3, hits: 3 }, { kind: "defend", block: 6 } ] },
  slagGolem:{ name: "Slag Golem", sprite: "🗿", hp: [34, 42], moves: [
    { kind: "attack", dmg: 9 }, { kind: "defend", block: 10 }, { kind: "attack", dmg: 12 } ] },
  emberWitch:{ name: "Ember Witch", sprite: "🧙‍♀️", hp: [26, 32], moves: [
    { kind: "debuff", vuln: 1 }, { kind: "attack", dmg: 9 }, { kind: "buff", strength: 2 } ] },
  boneHound:{ name: "Bone Hound", sprite: "🐺", hp: [24, 30], moves: [
    { kind: "attack", dmg: 6, hits: 2 }, { kind: "attack", dmg: 10 }, { kind: "buff", strength: 2 } ] },
  magmaToad:{ name: "Magma Toad", sprite: "🐸", hp: [38, 46], moves: [
    { kind: "attack", dmg: 8 }, { kind: "debuff", wounds: 2 }, { kind: "attack", dmg: 13 } ] },
  ashKnight:{ name: "Ashen Knight", sprite: "♞", hp: [44, 54], elite: true, moves: [
    { kind: "attack", dmg: 11 }, { kind: "defend", block: 12 }, { kind: "attack", dmg: 7, hits: 2 }, { kind: "buff", strength: 3 } ] },
  pyreSerpent:{ name: "Pyre Serpent", sprite: "🐍", hp: [48, 58], elite: true, moves: [
    { kind: "attack", dmg: 8, hits: 2 }, { kind: "debuff", weak: 2 }, { kind: "attack", dmg: 16 }, { kind: "defend", block: 10 } ] },
  bellWarden:{ name: "Bell Warden", sprite: "🔔", hp: [60, 72], elite: true, moves: [
    { kind: "buff", strength: 3 }, { kind: "attack", dmg: 13 }, { kind: "attack", dmg: 9, hits: 2 }, { kind: "defend", block: 14 } ] },
  furnaceKing:{ name: "The Furnace King", sprite: "👹", hp: [132, 132], boss: true, moves: [
    { kind: "attack", dmg: 13 }, { kind: "debuff", vuln: 2 }, { kind: "attack", dmg: 7, hits: 3 },
    { kind: "buff", strength: 3 }, { kind: "attack", dmg: 19 }, { kind: "defend", block: 16 } ] },
};

// Encounter tables by depth: early floors are gentle, elites and the boss are not.
export function encounterFor(kind, floor, rng) {
  if (kind === "boss") return ["furnaceKing"];
  if (kind === "elite") return [rng.pick(["ashKnight", "pyreSerpent", "bellWarden"])];
  const early = [["ashRat"], ["cinderImp"], ["sootBat", "sootBat"], ["ashRat", "ashRat"]];
  const mid = [["cinderImp", "ashRat"], ["boneHound"], ["slagGolem"], ["emberWitch"], ["sootBat", "cinderImp"]];
  const late = [["magmaToad"], ["boneHound", "emberWitch"], ["slagGolem", "sootBat"], ["emberWitch", "cinderImp"], ["boneHound", "boneHound"]];
  const table = floor <= 3 ? early : floor <= 7 ? mid : late;
  return rng.pick(table).slice();
}

export function intentLabel(move, strength) {
  if (move.kind === "attack") {
    const each = move.dmg + strength;
    return { icon: "⚔️", text: move.hits > 1 ? `${each} × ${move.hits}` : `${each}`, cls: "" };
  }
  if (move.kind === "defend") return { icon: "🛡️", text: `Block ${move.block}`, cls: "defend" };
  if (move.kind === "buff") return { icon: "💪", text: `+${move.strength} Str`, cls: "buff" };
  if (move.weak) return { icon: "💨", text: `Weak ${move.weak}`, cls: "debuff" };
  if (move.vuln) return { icon: "🎯", text: `Vuln ${move.vuln}`, cls: "debuff" };
  if (move.wounds) return { icon: "🩹", text: `Wounds ${move.wounds}`, cls: "debuff" };
  return { icon: "❔", text: "?", cls: "" };
}
