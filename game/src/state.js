// Emberfall run state: seeded randomness, the branching map, relics, potions.
import { starterDeck } from "./cards.js";

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle: (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    chance: (p) => next() < p,
  };
}

export const RELICS = {
  emberCharm:  { name: "Ember Charm", icon: "🧿", text: "Start each combat with 6 Block." },
  warBanner:   { name: "War Banner", icon: "🚩", text: "Start each combat with 1 Strength." },
  deepPockets: { name: "Deep Pockets", icon: "👝", text: "Gain 30% more gold." },
  ironHeart:   { name: "Iron Heart", icon: "🫀", text: "Max HP +12. Heal 12." },
  swiftBoots:  { name: "Swift Boots", icon: "🥾", text: "Draw 1 extra card on turn 1." },
  bloodVial:   { name: "Blood Vial", icon: "🧪", text: "Heal 4 HP after each combat." },
  kindledSoul: { name: "Kindled Soul", icon: "🕯️", text: "Gain 1 extra Energy on turn 1." },
  thornCrown:  { name: "Thorn Crown", icon: "👑", text: "Attackers take 2 damage." },
};

export const POTIONS = {
  fire:     { name: "Fire Potion", icon: "🔥", text: "Deal 20 damage to an enemy.", targeted: true },
  block:    { name: "Stone Potion", icon: "🪨", text: "Gain 12 Block." },
  energy:   { name: "Spark Potion", icon: "⚡", text: "Gain 2 Energy." },
  heal:     { name: "Mending Potion", icon: "💚", text: "Heal 15 HP." },
  strength: { name: "Rage Potion", icon: "😤", text: "Gain 2 Strength this combat." },
};

export const NODE_ICONS = {
  battle: "⚔️", elite: "💀", rest: "🔥", shop: "🪙", event: "❓", treasure: "🎁", boss: "👹",
};
export const NODE_LABELS = {
  battle: "Battle", elite: "Elite", rest: "Rest", shop: "Shop", event: "Event", treasure: "Treasure", boss: "BOSS",
};

const FLOORS = 12;

// A branching climb: each floor holds 2-4 rooms, edges link a room to the
// nearest rooms above it, and the last floor is the boss alone.
export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    const count = f === 0 ? 3 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({ id: `${f}-${i}`, floor: f, col: i, kind: pickKind(f, rng), next: [], x: 0, y: 0 });
    }
    floors.push(row);
  }
  const boss = { id: "boss", floor: FLOORS, col: 0, kind: "boss", next: [], x: 0.5, y: 0 };
  for (let f = 0; f < FLOORS; f++) {
    const row = floors[f];
    row.forEach((node, i) => { node.x = (i + 1) / (row.length + 1); node.y = 1 - (f + 0.6) / (FLOORS + 1.1); });
    const above = f + 1 < FLOORS ? floors[f + 1] : [boss];
    for (const node of row) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next = [sorted[0].id];
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // every room above must be reachable from somewhere below
    for (const up of above) {
      if (!row.some((n) => n.next.includes(up.id))) {
        const nearest = row.slice().sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  boss.y = 1 - (FLOORS + 0.55) / (FLOORS + 1.1);
  return { floors, boss, byId: indexMap(floors, boss) };
}

function indexMap(floors, boss) {
  const byId = {};
  for (const row of floors) for (const n of row) byId[n.id] = n;
  byId[boss.id] = boss;
  return byId;
}

function pickKind(floor, rng) {
  if (floor === 0) return "battle";
  if (floor === FLOORS - 1) return "rest";
  if (floor === 5) return rng.pick(["treasure", "event", "shop"]);
  const roll = rng.next();
  if (floor >= 3 && roll < 0.14) return "elite";
  if (roll < 0.26) return "event";
  if (roll < 0.36) return "rest";
  if (roll < 0.44) return "shop";
  if (roll < 0.5) return "treasure";
  return "battle";
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    hp: 76, maxHp: 76, gold: 99,
    deck: starterDeck(),
    relics: [], potions: ["fire", null, null],
    map: generateMap(rng),
    at: null, visited: new Set(), floor: 0,
    kills: 0, combats: 0, cardsPlayed: 0, startedAt: Date.now(),
  };
}

export function reachableNodes(run) {
  if (!run.at) return run.map.floors[0];
  return run.map.byId[run.at].next.map((id) => run.map.byId[id]);
}
