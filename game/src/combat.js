// Emberfall combat engine: pure state transitions, no DOM. The renderer
// reads the fight object and animates the events each action returns.
import { cardDef } from "./cards.js";
import { ENEMIES, encounterFor } from "./enemies.js";

export function startCombat(run, kind) {
  const rng = run.rng;
  const enemies = encounterFor(kind, run.floor, rng).map((id, i) => {
    const def = ENEMIES[id];
    const hp = rng.int(def.hp[0], def.hp[1]) + (kind === "battle" ? Math.floor(run.floor / 3) : 0);
    return {
      uid: i, defId: id, name: def.name, sprite: def.sprite,
      hp, maxHp: hp, block: 0, strength: 0, vuln: 0, weak: 0,
      moveIdx: rng.int(0, def.moves.length - 1), alive: true,
    };
  });
  const fight = {
    kind, enemies, turn: 0, energy: 0, maxEnergy: 3,
    drawPile: rng.shuffle(run.deck), hand: [], discard: [], exhaust: [],
    block: 0, strength: 0, thorns: 0, regen: 0, vuln: 0, weak: 0,
    log: [], over: false, won: false,
  };
  if (run.relics.includes("emberCharm")) fight.block += 6;
  if (run.relics.includes("warBanner")) fight.strength += 1;
  if (run.relics.includes("thornCrown")) fight.thorns += 2;
  for (const e of enemies) logLine(fight, `${e.name} blocks your path!`);
  return fight;
}

export function currentMove(enemy) {
  return ENEMIES[enemy.defId].moves[enemy.moveIdx % ENEMIES[enemy.defId].moves.length];
}

function logLine(fight, text) {
  fight.log.push(text);
  if (fight.log.length > 7) fight.log.shift();
}

export function beginPlayerTurn(run, fight) {
  fight.turn += 1;
  fight.block = fight.turn === 1 ? fight.block : 0;
  fight.energy = fight.maxEnergy;
  if (fight.turn === 1 && run.relics.includes("kindledSoul")) fight.energy += 1;
  if (fight.regen > 0) healPlayer(run, fight.regen);
  const drawCount = 5 + (fight.turn === 1 && run.relics.includes("swiftBoots") ? 1 : 0);
  drawCards(run, fight, drawCount);
  logLine(fight, `— Turn ${fight.turn} —`);
}

export function drawCards(run, fight, count) {
  for (let i = 0; i < count; i++) {
    if (fight.drawPile.length === 0) {
      if (fight.discard.length === 0) return;
      fight.drawPile = run.rng.shuffle(fight.discard);
      fight.discard = [];
      logLine(fight, "Discard pile shuffled into the deck.");
    }
    if (fight.hand.length < 10) fight.hand.push(fight.drawPile.pop());
    else fight.discard.push(fight.drawPile.pop());
  }
}

function healPlayer(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

function damageEnemy(run, fight, enemy, base, events) {
  let dmg = base + fight.strength;
  if (fight.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  events.push({ type: "enemyHit", uid: enemy.uid, amount: dealt, blocked });
  logLine(fight, `${enemy.name} takes ${dealt} damage${blocked ? ` (${blocked} blocked)` : ""}.`);
  if (enemy.hp <= 0 && enemy.alive) {
    enemy.alive = false;
    run.kills += 1;
    events.push({ type: "enemyDie", uid: enemy.uid });
    logLine(fight, `${enemy.name} crumbles to ash!`);
  }
}

function damagePlayer(run, fight, base, attacker, events) {
  let dmg = base;
  if (attacker && attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (fight.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(fight.block, dmg);
  fight.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  events.push({ type: "playerHit", amount: dealt, blocked });
  logLine(fight, `You take ${dealt} damage${blocked ? ` (${blocked} blocked)` : ""}.`);
  if (attacker && fight.thorns > 0 && attacker.alive) {
    attacker.hp -= fight.thorns;
    events.push({ type: "enemyHit", uid: attacker.uid, amount: fight.thorns, blocked: 0 });
    if (attacker.hp <= 0) { attacker.alive = false; run.kills += 1; events.push({ type: "enemyDie", uid: attacker.uid }); }
  }
}

export function canPlay(fight, cardId) {
  const c = cardDef(cardId);
  return !fight.over && !c.unplayable && c.cost <= fight.energy;
}

// Plays hand[handIndex] at targetUid (ignored for untargeted cards).
export function playCard(run, fight, handIndex, targetUid) {
  const events = [];
  const cardId = fight.hand[handIndex];
  const c = cardDef(cardId);
  if (!canPlay(fight, cardId)) return events;
  fight.energy -= c.cost;
  fight.hand.splice(handIndex, 1);
  run.cardsPlayed += 1;
  const living = fight.enemies.filter((e) => e.alive);
  const targets = c.all ? living : living.filter((e) => e.uid === targetUid);
  if (c.dmg !== undefined) {
    for (const t of targets) {
      const hits = c.hits || 1;
      for (let h = 0; h < hits && t.alive; h++) {
        const base = c.execute && t.hp * 2 <= t.maxHp ? c.dmg * 2 : c.dmg;
        damageEnemy(run, fight, t, base, events);
      }
    }
  }
  if (c.vuln) for (const t of targets) { t.vuln += c.vuln; events.push({ type: "enemyStatus", uid: t.uid, text: `Vuln +${c.vuln}` }); }
  if (c.weak) for (const t of targets) { t.weak += c.weak; events.push({ type: "enemyStatus", uid: t.uid, text: `Weak +${c.weak}` }); }
  if (c.block) { fight.block += c.block; events.push({ type: "playerBlock", amount: c.block }); logLine(fight, `You gain ${c.block} Block.`); }
  if (c.energy) { fight.energy += c.energy; events.push({ type: "energy", amount: c.energy }); }
  if (c.draw) { drawCards(run, fight, c.draw); events.push({ type: "draw", amount: c.draw }); }
  if (c.heal) { healPlayer(run, c.heal); events.push({ type: "playerHeal", amount: c.heal }); }
  if (c.selfDmg) { run.hp -= c.selfDmg; events.push({ type: "playerHit", amount: c.selfDmg, blocked: 0 }); }
  if (c.power === "strength") { fight.strength += c.powerAmt; events.push({ type: "playerStatus", text: `Str +${c.powerAmt}` }); }
  if (c.power === "thorns") { fight.thorns += c.powerAmt; events.push({ type: "playerStatus", text: `Thorns ${fight.thorns}` }); }
  if (c.power === "regen") { fight.regen += c.powerAmt; events.push({ type: "playerStatus", text: `Regen ${fight.regen}` }); }
  if (c.type === "power" || c.exhaust) fight.exhaust.push(cardId);
  else fight.discard.push(cardId);
  checkEnd(run, fight);
  return events;
}

export function usePotion(run, fight, potionId, targetUid) {
  const events = [];
  if (potionId === "fire") {
    const t = fight.enemies.find((e) => e.alive && e.uid === targetUid);
    if (t) { t.hp -= 20; events.push({ type: "enemyHit", uid: t.uid, amount: 20, blocked: 0 });
      if (t.hp <= 0) { t.alive = false; run.kills += 1; events.push({ type: "enemyDie", uid: t.uid }); } }
  }
  if (potionId === "block") { fight.block += 12; events.push({ type: "playerBlock", amount: 12 }); }
  if (potionId === "energy") { fight.energy += 2; events.push({ type: "energy", amount: 2 }); }
  if (potionId === "heal") { healPlayer(run, 15); events.push({ type: "playerHeal", amount: 15 }); }
  if (potionId === "strength") { fight.strength += 2; events.push({ type: "playerStatus", text: "Str +2" }); }
  checkEnd(run, fight);
  return events;
}

// Ends the player turn: hand is discarded, enemies act on their intents,
// statuses tick down, then the next player turn begins.
export function endTurn(run, fight) {
  const events = [];
  fight.discard.push(...fight.hand);
  fight.hand = [];
  for (const enemy of fight.enemies) {
    if (!enemy.alive || run.hp <= 0) continue;
    enemy.block = 0;
    const move = currentMove(enemy);
    if (move.kind === "attack") {
      const hits = move.hits || 1;
      for (let h = 0; h < hits && run.hp > 0; h++) damagePlayer(run, fight, move.dmg + enemy.strength, enemy, events);
    } else if (move.kind === "defend") {
      enemy.block += move.block;
      events.push({ type: "enemyBlock", uid: enemy.uid, amount: move.block });
      logLine(fight, `${enemy.name} braces for ${move.block} Block.`);
    } else if (move.kind === "buff") {
      enemy.strength += move.strength;
      events.push({ type: "enemyStatus", uid: enemy.uid, text: `Str +${move.strength}` });
      logLine(fight, `${enemy.name} grows stronger!`);
    } else if (move.kind === "debuff") {
      if (move.weak) { fight.weak += move.weak; events.push({ type: "playerStatus", text: `Weak +${move.weak}` }); }
      if (move.vuln) { fight.vuln += move.vuln; events.push({ type: "playerStatus", text: `Vuln +${move.vuln}` }); }
      if (move.wounds) { for (let i = 0; i < move.wounds; i++) fight.discard.push("wound"); events.push({ type: "playerStatus", text: `Wounds +${move.wounds}` }); }
      logLine(fight, `${enemy.name} curses you.`);
    }
    enemy.moveIdx += 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
  }
  if (fight.vuln > 0) fight.vuln -= 1;
  if (fight.weak > 0) fight.weak -= 1;
  checkEnd(run, fight);
  if (!fight.over) beginPlayerTurn(run, fight);
  return events;
}

function checkEnd(run, fight) {
  if (run.hp <= 0) { run.hp = 0; fight.over = true; fight.won = false; }
  else if (fight.enemies.every((e) => !e.alive)) { fight.over = true; fight.won = true; }
}
