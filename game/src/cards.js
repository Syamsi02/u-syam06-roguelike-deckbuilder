// Emberfall card pool: every card is data — cost, type, rarity, art glyph and
// an effect list the combat engine reads. Upgraded copies carry a "+" name.

export const CARDS = {
  strike:      { name: "Ember Strike", cost: 1, type: "attack", rarity: "starter", art: "🗡️", dmg: 6, text: "Deal <b>6</b> damage." },
  strikePlus:  { name: "Ember Strike+", cost: 1, type: "attack", rarity: "starter", art: "🗡️", dmg: 9, text: "Deal <b>9</b> damage." },
  guard:       { name: "Ash Guard", cost: 1, type: "skill", rarity: "starter", art: "🛡️", block: 5, text: "Gain <b>5</b> Block." },
  guardPlus:   { name: "Ash Guard+", cost: 1, type: "skill", rarity: "starter", art: "🛡️", block: 8, text: "Gain <b>8</b> Block." },
  cinder:      { name: "Cinder Jab", cost: 0, type: "attack", rarity: "common", art: "🔥", dmg: 4, text: "Deal <b>4</b> damage." },
  cinderPlus:  { name: "Cinder Jab+", cost: 0, type: "attack", rarity: "common", art: "🔥", dmg: 6, text: "Deal <b>6</b> damage." },
  twinFangs:   { name: "Twin Fangs", cost: 1, type: "attack", rarity: "common", art: "🐺", dmg: 4, hits: 2, text: "Deal <b>4</b> damage twice." },
  twinFangsPlus:{ name: "Twin Fangs+", cost: 1, type: "attack", rarity: "common", art: "🐺", dmg: 5, hits: 2, text: "Deal <b>5</b> damage twice." },
  sweep:       { name: "Sweeping Arc", cost: 1, type: "attack", rarity: "common", art: "🌙", dmg: 5, all: true, text: "Deal <b>5</b> damage to ALL enemies." },
  sweepPlus:   { name: "Sweeping Arc+", cost: 1, type: "attack", rarity: "common", art: "🌙", dmg: 8, all: true, text: "Deal <b>8</b> damage to ALL enemies." },
  heavy:       { name: "Anvil Blow", cost: 2, type: "attack", rarity: "common", art: "⚒️", dmg: 14, text: "Deal <b>14</b> damage." },
  heavyPlus:   { name: "Anvil Blow+", cost: 2, type: "attack", rarity: "common", art: "⚒️", dmg: 19, text: "Deal <b>19</b> damage." },
  expose:      { name: "Expose Weakness", cost: 1, type: "skill", rarity: "common", art: "🎯", vuln: 2, text: "Apply <b>2</b> Vulnerable. (Takes 50% more damage.)" },
  exposePlus:  { name: "Expose Weakness+", cost: 1, type: "skill", rarity: "common", art: "🎯", vuln: 3, text: "Apply <b>3</b> Vulnerable." },
  sapping:     { name: "Sapping Smoke", cost: 1, type: "skill", rarity: "common", art: "💨", weak: 2, all: true, text: "Apply <b>2</b> Weak to ALL enemies. (Deals 25% less.)" },
  sappingPlus: { name: "Sapping Smoke+", cost: 1, type: "skill", rarity: "common", art: "💨", weak: 3, all: true, text: "Apply <b>3</b> Weak to ALL enemies." },
  brace:       { name: "Brace", cost: 1, type: "skill", rarity: "common", art: "🧱", block: 8, text: "Gain <b>8</b> Block." },
  bracePlus:   { name: "Brace+", cost: 1, type: "skill", rarity: "common", art: "🧱", block: 11, text: "Gain <b>11</b> Block." },
  footwork:    { name: "Footwork", cost: 1, type: "skill", rarity: "common", art: "👢", block: 4, draw: 1, text: "Gain <b>4</b> Block. Draw <b>1</b> card." },
  footworkPlus:{ name: "Footwork+", cost: 1, type: "skill", rarity: "common", art: "👢", block: 6, draw: 2, text: "Gain <b>6</b> Block. Draw <b>2</b> cards." },
  kindle:      { name: "Kindle", cost: 0, type: "skill", rarity: "uncommon", art: "🕯️", energy: 1, exhaust: true, text: "Gain <b>1</b> Energy. Exhaust." },
  kindlePlus:  { name: "Kindle+", cost: 0, type: "skill", rarity: "uncommon", art: "🕯️", energy: 2, exhaust: true, text: "Gain <b>2</b> Energy. Exhaust." },
  surge:       { name: "Battle Surge", cost: 1, type: "skill", rarity: "uncommon", art: "⚡", draw: 3, text: "Draw <b>3</b> cards." },
  surgePlus:   { name: "Battle Surge+", cost: 1, type: "skill", rarity: "uncommon", art: "⚡", draw: 4, text: "Draw <b>4</b> cards." },
  ironSkin:    { name: "Iron Skin", cost: 2, type: "skill", rarity: "uncommon", art: "🦏", block: 16, text: "Gain <b>16</b> Block." },
  ironSkinPlus:{ name: "Iron Skin+", cost: 2, type: "skill", rarity: "uncommon", art: "🦏", block: 22, text: "Gain <b>22</b> Block." },
  riposte:     { name: "Riposte", cost: 1, type: "attack", rarity: "uncommon", art: "🤺", dmg: 7, block: 5, text: "Deal <b>7</b> damage. Gain <b>5</b> Block." },
  ripostePlus: { name: "Riposte+", cost: 1, type: "attack", rarity: "uncommon", art: "🤺", dmg: 10, block: 7, text: "Deal <b>10</b> damage. Gain <b>7</b> Block." },
  bloodPrice:  { name: "Blood Price", cost: 0, type: "skill", rarity: "uncommon", art: "🩸", selfDmg: 3, energy: 2, text: "Lose <b>3</b> HP. Gain <b>2</b> Energy." },
  bloodPricePlus:{ name: "Blood Price+", cost: 0, type: "skill", rarity: "uncommon", art: "🩸", selfDmg: 2, energy: 2, draw: 1, text: "Lose <b>2</b> HP. Gain <b>2</b> Energy. Draw <b>1</b>." },
  shatter:     { name: "Shatterpoint", cost: 2, type: "attack", rarity: "uncommon", art: "💎", dmg: 10, vuln: 2, text: "Deal <b>10</b> damage. Apply <b>2</b> Vulnerable." },
  shatterPlus: { name: "Shatterpoint+", cost: 2, type: "attack", rarity: "uncommon", art: "💎", dmg: 14, vuln: 3, text: "Deal <b>14</b> damage. Apply <b>3</b> Vulnerable." },
  flameWave:   { name: "Flame Wave", cost: 2, type: "attack", rarity: "uncommon", art: "🌊", dmg: 11, all: true, text: "Deal <b>11</b> damage to ALL enemies." },
  flameWavePlus:{ name: "Flame Wave+", cost: 2, type: "attack", rarity: "uncommon", art: "🌊", dmg: 15, all: true, text: "Deal <b>15</b> damage to ALL enemies." },
  secondWind:  { name: "Second Wind", cost: 1, type: "skill", rarity: "uncommon", art: "🍃", heal: 6, exhaust: true, text: "Heal <b>6</b> HP. Exhaust." },
  secondWindPlus:{ name: "Second Wind+", cost: 1, type: "skill", rarity: "uncommon", art: "🍃", heal: 10, exhaust: true, text: "Heal <b>10</b> HP. Exhaust." },
  warDrums:    { name: "War Drums", cost: 1, type: "power", rarity: "uncommon", art: "🥁", power: "strength", powerAmt: 2, text: "Power: gain <b>2</b> Strength. (Attacks deal +2.)" },
  warDrumsPlus:{ name: "War Drums+", cost: 1, type: "power", rarity: "uncommon", art: "🥁", power: "strength", powerAmt: 3, text: "Power: gain <b>3</b> Strength." },
  thornmail:   { name: "Thornmail", cost: 1, type: "power", rarity: "uncommon", art: "🌵", power: "thorns", powerAmt: 3, text: "Power: attackers take <b>3</b> damage." },
  thornmailPlus:{ name: "Thornmail+", cost: 1, type: "power", rarity: "uncommon", art: "🌵", power: "thorns", powerAmt: 5, text: "Power: attackers take <b>5</b> damage." },
  emberHeart:  { name: "Ember Heart", cost: 2, type: "power", rarity: "rare", art: "❤️‍🔥", power: "regen", powerAmt: 3, text: "Power: heal <b>3</b> HP at the start of your turn." },
  emberHeartPlus:{ name: "Ember Heart+", cost: 2, type: "power", rarity: "rare", art: "❤️‍🔥", power: "regen", powerAmt: 5, text: "Power: heal <b>5</b> HP at the start of your turn." },
  executioner: { name: "Executioner", cost: 2, type: "attack", rarity: "rare", art: "🪓", dmg: 18, execute: true, text: "Deal <b>18</b> damage. Double if the enemy is below half HP." },
  executionerPlus:{ name: "Executioner+", cost: 2, type: "attack", rarity: "rare", art: "🪓", dmg: 24, execute: true, text: "Deal <b>24</b> damage. Double below half HP." },
  meteor:      { name: "Meteor Call", cost: 3, type: "attack", rarity: "rare", art: "☄️", dmg: 26, all: true, exhaust: true, text: "Deal <b>26</b> damage to ALL enemies. Exhaust." },
  meteorPlus:  { name: "Meteor Call+", cost: 3, type: "attack", rarity: "rare", art: "☄️", dmg: 34, all: true, exhaust: true, text: "Deal <b>34</b> damage to ALL enemies. Exhaust." },
  aegis:       { name: "Aegis of Dawn", cost: 2, type: "skill", rarity: "rare", art: "🌅", block: 14, draw: 2, text: "Gain <b>14</b> Block. Draw <b>2</b> cards." },
  aegisPlus:   { name: "Aegis of Dawn+", cost: 2, type: "skill", rarity: "rare", art: "🌅", block: 18, draw: 3, text: "Gain <b>18</b> Block. Draw <b>3</b> cards." },
  frenzy:      { name: "Frenzy", cost: 1, type: "attack", rarity: "rare", art: "🦁", dmg: 3, hits: 4, text: "Deal <b>3</b> damage 4 times." },
  frenzyPlus:  { name: "Frenzy+", cost: 1, type: "attack", rarity: "rare", art: "🦁", dmg: 4, hits: 4, text: "Deal <b>4</b> damage 4 times." },
  wound:       { name: "Wound", cost: 9, type: "skill", rarity: "curse", art: "🩹", unplayable: true, text: "Unplayable. Clogs your hand." },
};

export const REWARD_POOL = Object.keys(CARDS).filter((id) => ["common", "uncommon", "rare"].includes(CARDS[id].rarity) && !id.endsWith("Plus"));

export function cardDef(id) { return CARDS[id]; }
export function isUpgraded(id) { return id.endsWith("Plus"); }
export function upgradedId(id) { return CARDS[id + "Plus"] ? id + "Plus" : id; }
export function needsTarget(id) {
  const c = CARDS[id];
  return !c.all && (c.dmg !== undefined || c.vuln !== undefined);
}
export function starterDeck() {
  return ["strike", "strike", "strike", "strike", "strike", "guard", "guard", "guard", "guard", "cinder"];
}
