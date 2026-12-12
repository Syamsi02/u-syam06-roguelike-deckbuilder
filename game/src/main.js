// Emberfall — game flow: title, map, combat input, rewards, rest, shop,
// events and the end of a run. Combat rules live in combat.js.
import { CARDS, REWARD_POOL, cardDef, isUpgraded, needsTarget, upgradedId } from "./cards.js";
import { POTIONS, RELICS, newRun } from "./state.js";
import { beginPlayerTurn, canPlay, endTurn, playCard, startCombat, usePotion } from "./combat.js";
import { cardElement, el, enemyElement, floaterOn, playerElement, renderMap, renderTopbar, toast } from "./render.js";
import { setSound, sfx, soundOn } from "./audio.js";

const screen = document.getElementById("screen");
const overlay = document.getElementById("overlay");
const params = new URLSearchParams(location.search);
let run = null;
let fight = null;
let selected = null; // {kind:"card", index} | {kind:"potion", slot}
let busy = false;

function show(node) {
  screen.replaceChildren(node);
  if (run) renderTopbar(run);
}
function closeOverlay() { overlay.classList.add("hidden"); overlay.replaceChildren(); }
function openOverlay(node) { overlay.replaceChildren(node); overlay.classList.remove("hidden"); }

function startRun(seed) {
  run = newRun(seed);
  fight = null;
  showTitle();
}

function showTitle() {
  const wrap = el("div", "title-wrap");
  const preview = ["meteor", "warDrums", "executioner"].map((id) => cardElement(id, { small: true }));
  const cards = el("div", "title-cards");
  cards.append(...preview);
  const begin = el("button", "bigbtn", "⚔️ Begin the Climb");
  begin.addEventListener("click", () => { sfx.click(); showMap(); });
  wrap.append(
    el("div", "title-name", "EMBERFALL"),
    el("p", "title-sub", "A roguelike deckbuilder. Climb twelve floors of ash and ember, " +
      "draft a deck that sings, read every enemy's intent — and face the Furnace King at the summit. Death is permanent; the next run is a new deck."),
    begin, cards,
    el("p", "title-note", "Click a card to play it · number keys 1–9 play cards · E ends your turn"),
  );
  show(wrap);
}

function showMap() {
  fight = null;
  show(renderMap(run, enterNode));
}

function enterNode(node) {
  sfx.click();
  run.at = node.id;
  run.visited.add(node.id);
  run.floor = node.floor;
  renderTopbar(run);
  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") startFight(node.kind);
  else if (node.kind === "rest") showRest();
  else if (node.kind === "shop") showShop();
  else if (node.kind === "event") showEvent();
  else if (node.kind === "treasure") showTreasure();
}

/* ---------------- combat screen ---------------- */

function startFight(kind) {
  fight = startCombat(run, kind);
  run.combats += 1;
  beginPlayerTurn(run, fight);
  selected = null;
  renderCombat();
  banner(kind === "boss" ? "👹 THE FURNACE KING" : kind === "elite" ? "💀 ELITE" : "⚔️ FIGHT");
}

function banner(text) {
  const b = screen.querySelector(".turnbanner");
  if (!b) return;
  b.textContent = text;
  b.classList.add("show");
  setTimeout(() => b.classList.remove("show"), 1300);
}

function renderCombat() {
  const wrap = el("div", "combat");
  const arena = el("div", "arena");
  arena.append(el("div", "ground"));
  const log = el("div", "combatlog", fight.log.map((l) => `<div>${l}</div>`).join(""));
  arena.append(log, el("div", "turnbanner"), playerElement(run, fight));
  const enemies = el("div", "enemies");
  const targeting = selected !== null;
  for (const enemy of fight.enemies) {
    if (!enemy.alive) continue;
    const node = enemyElement(enemy, targeting);
    node.addEventListener("click", () => onEnemyClicked(enemy.uid));
    enemies.append(node);
  }
  arena.append(enemies);

  const bar = el("div", "handbar");
  const draw = el("div", "pile",
    `<div class="pstack">🂠</div><div class="plabel">Draw<br><b>${fight.drawPile.length}</b></div>`);
  const energy = el("div", "energy",
    `<span class="enum">${fight.energy}/${fight.maxEnergy}</span><span class="elabel">ENERGY</span>`);
  const hand = el("div", "hand");
  const n = fight.hand.length;
  fight.hand.forEach((cardId, i) => {
    const playable = canPlay(fight, cardId);
    const card = cardElement(cardId, { disabled: !playable });
    const tilt = n > 1 ? (i - (n - 1) / 2) * 4.5 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 7 : 0;
    card.style.transform = `rotate(${tilt}deg) translateY(${lift}px)`;
    if (selected && selected.kind === "card" && selected.index === i) card.classList.add("selected");
    card.addEventListener("click", () => onCardClicked(i));
    hand.append(card);
  });
  const potions = el("div", "potions");
  run.potions.forEach((potionId, slot) => {
    const p = potionId ? POTIONS[potionId] : null;
    const btn = el("button", `potion${p ? "" : " empty"}`,
      p ? `${p.icon}<small>${p.name.split(" ")[0]}</small>` : "·<small>empty</small>");
    if (p) btn.title = `${p.name}: ${p.text}`;
    btn.addEventListener("click", () => onPotionClicked(slot));
    potions.append(btn);
  });
  const discard = el("div", "pile",
    `<div class="pstack">🗑️</div><div class="plabel">Discard<br><b>${fight.discard.length}</b></div>`);
  const endBtn = el("button", "endturn", "End Turn ➤");
  endBtn.disabled = busy || fight.over;
  endBtn.addEventListener("click", onEndTurn);
  bar.append(draw, energy, hand, potions, discard, endBtn);
  wrap.append(arena, bar);
  show(wrap);
}

function livingEnemies() { return fight.enemies.filter((e) => e.alive); }

function onCardClicked(index) {
  if (busy || fight.over) return;
  const cardId = fight.hand[index];
  if (!canPlay(fight, cardId)) { toast(cardDef(cardId).unplayable ? "Wounds can't be played." : "Not enough Energy."); return; }
  if (selected && selected.kind === "card" && selected.index === index) { selected = null; renderCombat(); return; }
  if (needsTarget(cardId) && livingEnemies().length > 1) {
    selected = { kind: "card", index };
    sfx.click();
    renderCombat();
    toast("Choose a target");
    return;
  }
  const target = livingEnemies()[0];
  doPlay(index, target ? target.uid : -1);
}

function onPotionClicked(slot) {
  if (busy || fight.over) return;
  const potionId = run.potions[slot];
  if (!potionId) return;
  if (POTIONS[potionId].targeted && livingEnemies().length > 1) {
    selected = { kind: "potion", slot };
    renderCombat();
    toast("Choose a target");
    return;
  }
  const target = livingEnemies()[0];
  doPotion(slot, target ? target.uid : -1);
}

function onEnemyClicked(uid) {
  if (!selected || busy) return;
  const sel = selected;
  selected = null;
  if (sel.kind === "card") doPlay(sel.index, uid);
  else doPotion(sel.slot, uid);
}

function doPlay(index, targetUid) {
  sfx.play();
  const events = playCard(run, fight, index, targetUid);
  selected = null;
  renderCombat();
  animateEvents(events);
  afterAction();
}

function doPotion(slot, targetUid) {
  const potionId = run.potions[slot];
  run.potions[slot] = null;
  sfx.heal();
  const events = usePotion(run, fight, potionId, targetUid);
  selected = null;
  renderCombat();
  animateEvents(events);
  afterAction();
}

function onEndTurn() {
  if (busy || fight.over) return;
  busy = true;
  selected = null;
  const events = endTurn(run, fight);
  renderCombat();
  animateEvents(events);
  if (!fight.over) banner(`TURN ${fight.turn}`);
  setTimeout(() => { busy = false; renderCombat(); afterAction(); }, 620);
}

function animateEvents(events) {
  for (const ev of events) {
    if (ev.type === "enemyHit" || ev.type === "enemyDie" || ev.type === "enemyBlock" || ev.type === "enemyStatus") {
      const node = screen.querySelector(`.fighter.enemy[data-uid="${ev.uid}"]`);
      if (ev.type === "enemyHit") {
        sfx.hit();
        if (node) { node.classList.add("hit"); floaterOn(node, ev.amount > 0 ? `-${ev.amount}` : "Blocked", ev.amount >= 14 ? "hurt big" : "hurt"); }
      }
      if (ev.type === "enemyDie") { sfx.die(); if (node) { node.classList.add("dying"); floaterOn(node, "☠️", "big"); } }
      if (ev.type === "enemyBlock") floaterOn(node, `🛡️ +${ev.amount}`, "block");
      if (ev.type === "enemyStatus") floaterOn(node, ev.text, "");
    }
    if (ev.type === "playerHit") {
      const node = screen.querySelector(".fighter.player");
      if (ev.amount > 0) { sfx.hurt(); if (node) node.classList.add("hit"); }
      floaterOn(node, ev.amount > 0 ? `-${ev.amount}` : "Blocked", "hurt");
    }
    if (ev.type === "playerBlock") { sfx.block(); floaterOn(screen.querySelector(".fighter.player"), `🛡️ +${ev.amount}`, "block"); }
    if (ev.type === "playerHeal") { sfx.heal(); floaterOn(screen.querySelector(".fighter.player"), `+${ev.amount} ❤️`, "heal"); }
    if (ev.type === "playerStatus") floaterOn(screen.querySelector(".fighter.player"), ev.text, "");
    if (ev.type === "energy") floaterOn(screen.querySelector(".energy"), `+${ev.amount} ⚡`, "");
    if (ev.type === "draw") sfx.draw();
  }
  renderTopbar(run);
}

function afterAction() {
  if (!fight.over) return;
  busy = true;
  setTimeout(() => {
    busy = false;
    if (!fight.won) return showEnd(false);
    if (fight.kind === "boss") return showEnd(true);
    if (run.relics.includes("bloodVial")) run.hp = Math.min(run.maxHp, run.hp + 4);
    showReward(fight.kind);
  }, 850);
}

/* ---------------- rewards & rooms ---------------- */

function draftChoices(count, eliteBonus) {
  const picks = [];
  const pool = REWARD_POOL.filter((id) => !picks.includes(id));
  while (picks.length < count && pool.length) {
    const roll = run.rng.next();
    const want = roll < (eliteBonus ? 0.22 : 0.09) ? "rare" : roll < 0.48 ? "uncommon" : "common";
    const options = pool.filter((id) => CARDS[id].rarity === want);
    const id = run.rng.pick(options.length ? options : pool);
    picks.push(id);
    pool.splice(pool.indexOf(id), 1);
  }
  return picks;
}

function gainGold(base) {
  const amount = Math.round(base * (run.relics.includes("deepPockets") ? 1.3 : 1));
  run.gold += amount;
  return amount;
}

function showReward(kind) {
  const gold = gainGold(kind === "elite" ? run.rng.int(38, 55) : run.rng.int(14, 26));
  sfx.gold();
  const wrap = el("div", "panelwrap");
  const choices = el("div", "choices");
  for (const id of draftChoices(3, kind === "elite")) {
    const card = cardElement(id);
    card.addEventListener("click", () => {
      run.deck.push(id);
      toast(`${cardDef(id).name} added to your deck`);
      if (kind === "elite") showRelicChoice();
      else showMap();
    });
    choices.append(card);
  }
  const skip = el("button", "bigbtn", "Skip card");
  skip.addEventListener("click", () => (kind === "elite" ? showRelicChoice() : showMap()));
  wrap.append(
    el("h2", "", kind === "elite" ? "💀 ELITE SLAIN" : "⚔️ VICTORY"),
    el("p", "flavor", `The ash settles. You claim <b>🪙 ${gold} gold</b>. Choose a card for your deck:`),
    choices, skip,
  );
  show(wrap);
}

function showRelicChoice() {
  const owned = new Set(run.relics);
  const pool = Object.keys(RELICS).filter((id) => !owned.has(id));
  if (!pool.length) return showMap();
  const picks = run.rng.shuffle(pool).slice(0, 3);
  const wrap = el("div", "panelwrap");
  const choices = el("div", "choices");
  for (const id of picks) {
    const box = el("div", "choicebox",
      `<span class="cicon">${RELICS[id].icon}</span><h3>${RELICS[id].name}</h3><p>${RELICS[id].text}</p>`);
    box.addEventListener("click", () => {
      run.relics.push(id);
      if (id === "ironHeart") { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
      toast(`${RELICS[id].name} claimed`);
      showMap();
    });
    choices.append(box);
  }
  wrap.append(el("h2", "", "🎁 CHOOSE A RELIC"), el("p", "flavor", "A relic hums with old fire. Take one."), choices);
  show(wrap);
}

function showRest() {
  const healAmt = Math.round(run.maxHp * 0.3);
  const wrap = el("div", "panelwrap");
  const choices = el("div", "choices");
  const rest = el("div", "choicebox",
    `<span class="cicon">🔥</span><h3>Rest</h3><p>Sleep by the embers. Heal <b>${healAmt} HP</b>.</p>`);
  rest.addEventListener("click", () => {
    run.hp = Math.min(run.maxHp, run.hp + healAmt);
    sfx.heal();
    showMap();
  });
  const smith = el("div", "choicebox",
    `<span class="cicon">⚒️</span><h3>Smith</h3><p>Upgrade a card in your deck forever.</p>`);
  smith.addEventListener("click", () => pickCardFromDeck("Choose a card to upgrade", (idx) => {
    run.deck[idx] = upgradedId(run.deck[idx]);
    toast(`${cardDef(run.deck[idx]).name} forged!`);
    closeOverlay();
    showMap();
  }, (id) => !isUpgraded(id) && cardDef(id).rarity !== "curse"));
  choices.append(rest, smith);
  wrap.append(
    el("h2", "", "🔥 EMBER CAMP"),
    el("p", "flavor", "A sheltered ledge, warm stone, a moment to breathe. The climb resumes when you say so."),
    choices,
  );
  show(wrap);
}

function pickCardFromDeck(title, onPick, filter) {
  const wrap = el("div", "");
  wrap.style.display = "contents";
  const grid = el("div", "deckgrid");
  run.deck.forEach((id, idx) => {
    const ok = !filter || filter(id);
    const card = cardElement(id, { small: true, disabled: !ok });
    if (ok) {
      card.classList.add("pickable");
      card.addEventListener("click", () => onPick(idx));
    }
    grid.append(card);
  });
  const cancel = el("button", "bigbtn closebtn", "Back");
  cancel.addEventListener("click", closeOverlay);
  openOverlay(el("div", "", ""));
  overlay.append(el("h2", "", title), el("p", "sub", `Your deck: ${run.deck.length} cards`), grid, cancel);
}

function showShop() {
  const rng = run.rng;
  const stock = draftChoices(3, false).map((id) => ({
    id, price: CARDS[id].rarity === "rare" ? rng.int(130, 160) : CARDS[id].rarity === "uncommon" ? rng.int(70, 95) : rng.int(45, 65),
  }));
  const relicPool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  const relic = relicPool.length ? rng.pick(relicPool) : null;
  const potion = rng.pick(Object.keys(POTIONS));
  let removalPrice = 75;
  const wrap = el("div", "panelwrap");
  const render = () => {
    wrap.replaceChildren();
    const row = el("div", "shoprow");
    for (const item of stock) {
      const cell = el("div", `shopitem${item.sold ? " sold" : ""}`);
      const card = cardElement(item.id, { small: true, disabled: run.gold < item.price });
      card.addEventListener("click", () => {
        if (item.sold || run.gold < item.price) return toast("Not enough gold.");
        run.gold -= item.price;
        item.sold = true;
        run.deck.push(item.id);
        sfx.gold();
        render();
      });
      cell.append(card, el("div", "price", item.sold ? "SOLD" : `🪙 ${item.price}`));
      row.append(cell);
    }
    const extras = el("div", "choices");
    if (relic) {
      const box = el("div", `choicebox${run.gold < 150 ? " cant" : ""}`,
        `<span class="cicon">${RELICS[relic].icon}</span><h3>${RELICS[relic].name}</h3><p>${RELICS[relic].text}</p><div class="price">🪙 150</div>`);
      box.addEventListener("click", () => {
        if (run.gold < 150) return toast("Not enough gold.");
        run.gold -= 150;
        run.relics.push(relic);
        if (relic === "ironHeart") { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
        sfx.gold();
        showMap();
      });
      extras.append(box);
    }
    const pbox = el("div", `choicebox${run.gold < 50 ? " cant" : ""}`,
      `<span class="cicon">${POTIONS[potion].icon}</span><h3>${POTIONS[potion].name}</h3><p>${POTIONS[potion].text}</p><div class="price">🪙 50</div>`);
    pbox.addEventListener("click", () => {
      const slot = run.potions.indexOf(null);
      if (slot < 0) return toast("Potion belt is full.");
      if (run.gold < 50) return toast("Not enough gold.");
      run.gold -= 50;
      run.potions[slot] = potion;
      sfx.gold();
      render();
    });
    const rbox = el("div", `choicebox${run.gold < removalPrice ? " cant" : ""}`,
      `<span class="cicon">✂️</span><h3>Card Removal</h3><p>The merchant burns one card from your deck.</p><div class="price">🪙 ${removalPrice}</div>`);
    rbox.addEventListener("click", () => {
      if (run.gold < removalPrice) return toast("Not enough gold.");
      pickCardFromDeck("Choose a card to remove", (idx) => {
        run.gold -= removalPrice;
        removalPrice += 25;
        const [gone] = run.deck.splice(idx, 1);
        toast(`${cardDef(gone).name} removed`);
        closeOverlay();
        render();
      });
    });
    extras.append(pbox, rbox);
    const leave = el("button", "bigbtn", "Leave shop ➤");
    leave.addEventListener("click", showMap);
    wrap.append(
      el("h2", "", "🪙 THE ASH MERCHANT"),
      el("p", "flavor", `"Fine wares, Ashwarden. Everything must burn."`),
      el("div", "goldline", `Your gold: 🪙 ${run.gold}`),
      row, extras, leave,
    );
    renderTopbar(run);
  };
  render();
  show(wrap);
}

const EVENTS = [
  {
    title: "❓ THE WEEPING STATUE",
    flavor: "A statue of a forgotten warden weeps molten gold. Its hands are open, waiting.",
    choices: [
      { icon: "🙏", name: "Pray", text: "Heal 12 HP.", apply: () => { run.hp = Math.min(run.maxHp, run.hp + 12); } },
      { icon: "🩸", name: "Offer blood", text: "Lose 6 HP. Gain a random relic.", apply: () => {
        run.hp = Math.max(1, run.hp - 6);
        const pool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
        if (pool.length) run.relics.push(run.rng.pick(pool));
      } },
      { icon: "🚶", name: "Walk away", text: "Nothing happens.", apply: () => {} },
    ],
  },
  {
    title: "❓ GAMBLER'S PYRE",
    flavor: "A grinning imp tends a pyre of playing cards. \"Double or ash, friend?\"",
    choices: [
      { icon: "🎲", name: "Bet 50 gold", text: "50% chance to gain 110 gold.", apply: () => {
        if (run.gold < 50) { toast("Not enough gold to bet."); return; }
        run.gold -= 50;
        if (run.rng.chance(0.5)) { run.gold += 110; toast("The imp cackles — you win 110 gold!"); }
        else toast("Ash. The imp keeps your gold.");
      } },
      { icon: "🃏", name: "Trade a card", text: "Remove a random card, gain a random rare.", apply: () => {
        run.deck.splice(run.rng.int(0, run.deck.length - 1), 1);
        run.deck.push(run.rng.pick(REWARD_POOL.filter((id) => CARDS[id].rarity === "rare")));
      } },
      { icon: "🚶", name: "Walk away", text: "Nothing happens.", apply: () => {} },
    ],
  },
  {
    title: "❓ FORGE OF NAMES",
    flavor: "An anvil older than the mountain. It can rewrite one card — at a price.",
    choices: [
      { icon: "⚒️", name: "Upgrade two cards", text: "Lose 8 HP. Two random cards are upgraded.", apply: () => {
        run.hp = Math.max(1, run.hp - 8);
        const idx = run.deck.map((id, i) => [id, i]).filter(([id]) => !isUpgraded(id) && CARDS[id].rarity !== "curse");
        for (const [, i] of run.rng.shuffle(idx).slice(0, 2)) run.deck[i] = upgradedId(run.deck[i]);
      } },
      { icon: "💰", name: "Melt the anvil", text: "Gain 90 gold.", apply: () => { run.gold += 90; } },
      { icon: "🚶", name: "Walk away", text: "Nothing happens.", apply: () => {} },
    ],
  },
];

function showEvent() {
  const ev = run.rng.pick(EVENTS);
  const wrap = el("div", "panelwrap");
  const choices = el("div", "choices");
  for (const choice of ev.choices) {
    const box = el("div", "choicebox",
      `<span class="cicon">${choice.icon}</span><h3>${choice.name}</h3><p>${choice.text}</p>`);
    box.addEventListener("click", () => { choice.apply(); sfx.click(); showMap(); });
    choices.append(box);
  }
  wrap.append(el("h2", "", ev.title), el("p", "flavor", ev.flavor), choices);
  show(wrap);
}

function showTreasure() {
  const gold = gainGold(run.rng.int(30, 60));
  sfx.gold();
  const wrap = el("div", "panelwrap");
  const open = el("button", "bigbtn", "🎁 Open the chest");
  open.addEventListener("click", showRelicChoice);
  wrap.append(
    el("h2", "", "🎁 TREASURE"),
    el("p", "flavor", `A chest of blackened oak. Inside: <b>🪙 ${gold} gold</b> — and something older beneath.`),
    open,
  );
  show(wrap);
}

function showEnd(won) {
  if (won) sfx.win(); else sfx.die();
  const mins = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  const wrap = el("div", "panelwrap");
  const again = el("button", "bigbtn", "🔥 New Run");
  again.addEventListener("click", () => startRun((Math.random() * 1e9) | 0));
  wrap.append(
    el("h2", "", won ? "👑 THE FURNACE KING FALLS" : "💀 THE EMBERS CLAIM YOU"),
    el("p", "flavor", won
      ? "The summit cools. Dawn breaks over a mountain that no longer burns. The Ashwarden's deck is legend now."
      : `You fell on floor ${Math.min(run.floor + 1, 13)}. The mountain keeps your deck — draft a better one next time.`),
    el("div", "endstats",
      `<span><b>${run.floor + 1}</b>Floor reached</span>` +
      `<span><b>${run.kills}</b>Enemies slain</span>` +
      `<span><b>${run.deck.length}</b>Cards in deck</span>` +
      `<span><b>${run.relics.length}</b>Relics</span>` +
      `<span><b>${mins}m</b>Run time</span>`),
    again,
  );
  show(wrap);
}

/* ---------------- chrome: deck view, help, keys ---------------- */

document.getElementById("btn-deck").addEventListener("click", () => {
  if (!run) return;
  const grid = el("div", "deckgrid");
  const sorted = run.deck.slice().sort((a, b) => cardDef(a).cost - cardDef(b).cost || a.localeCompare(b));
  for (const id of sorted) grid.append(cardElement(id, { small: true }));
  const close = el("button", "bigbtn closebtn", "Close");
  close.addEventListener("click", closeOverlay);
  openOverlay(el("div", "", ""));
  overlay.append(el("h2", "", "🂠 YOUR DECK"), el("p", "sub", `${run.deck.length} cards — draft well, the mountain is watching.`), grid, close);
});
document.getElementById("btn-map").addEventListener("click", () => {
  if (!run || !run.at) return;
  const holder = el("div", "");
  holder.style.width = "min(880px, 94vw)";
  holder.style.height = "78vh";
  holder.append(renderMap(run, () => {}));
  const close = el("button", "bigbtn closebtn", "Close");
  close.addEventListener("click", closeOverlay);
  openOverlay(el("div", "", ""));
  overlay.append(holder, close);
});
document.getElementById("btn-sound").addEventListener("click", (e) => {
  setSound(!soundOn());
  e.target.textContent = soundOn() ? "Sound on" : "Sound off";
});
document.getElementById("btn-help").addEventListener("click", () => {
  const close = el("button", "bigbtn closebtn", "Close");
  close.addEventListener("click", closeOverlay);
  openOverlay(el("div", "", ""));
  overlay.append(
    el("h2", "", "HOW TO PLAY"),
    el("div", "helptext",
      "<ul>" +
      "<li><b>Climb</b> the map: pick a glowing room each floor. ⚔️ battle, 💀 elite (relic!), 🔥 rest, 🪙 shop, ❓ event, 🎁 treasure, 👹 boss.</li>" +
      "<li><b>Combat:</b> you have <b>3 Energy</b> and draw 5 cards each turn. Click a card to play it; attacks ask for a target when several enemies stand.</li>" +
      "<li><b>Intents</b> above enemies show exactly what they will do next — ⚔️ damage, 🛡️ block, 💪 buff, 💨/🎯 curse. Block absorbs damage and fades each turn.</li>" +
      "<li><b>Vulnerable</b> enemies take 50% more damage; <b>Weak</b> enemies deal 25% less. Powers last the whole fight.</li>" +
      "<li>After each victory, <b>draft 1 of 3 cards</b> (or skip — a lean deck draws its best cards more often).</li>" +
      "<li>Rest to heal or <b>upgrade</b> a card; spend gold at shops; potions are one-use lifelines.</li>" +
      "<li>Kill the <b>Furnace King</b> on floor 13 to win. If your HP hits 0, the run ends.</li>" +
      "</ul>"),
    close,
  );
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeOverlay(); if (selected) { selected = null; if (fight) renderCombat(); } return; }
  if (!fight || fight.over || busy || !overlay.classList.contains("hidden")) return;
  if (e.key >= "1" && e.key <= "9") {
    const idx = Number(e.key) - 1;
    if (idx < fight.hand.length) onCardClicked(idx);
  }
  if (e.key === "e" || e.key === "E" || e.key === " ") { e.preventDefault(); onEndTurn(); }
});

/* ---------------- boot & screenshot staging ---------------- */

const seed = Number(params.get("seed")) || ((Math.random() * 1e9) | 0);
startRun(seed);

function stageShot(name) {
  if (name === "map") {
    run.at = run.map.floors[3][1].id;
    run.floor = 3;
    for (let f = 0; f <= 3; f++) run.visited.add(run.map.floors[f][Math.min(1, run.map.floors[f].length - 1)].id);
    run.hp = 54; run.gold = 187;
    run.deck.push("flameWave", "warDrums", "ripostePlus");
    run.relics.push("emberCharm", "deepPockets");
    showMap();
  } else if (name === "combat" || name === "boss") {
    run.floor = name === "boss" ? 12 : 6;
    run.hp = name === "boss" ? 41 : 58;
    run.gold = 214;
    run.deck.push("flameWave", "warDrums", "executioner", "aegis", "frenzy");
    run.relics.push("emberCharm", "warBanner", "swiftBoots");
    run.potions = ["fire", "heal", "energy"];
    fight = startCombat(run, name === "boss" ? "boss" : "battle");
    if (name === "combat") {
      fight.enemies = fight.enemies.slice(0, 2);
      fight.enemies[0].hp = Math.round(fight.enemies[0].maxHp * 0.62);
      fight.enemies[0].vuln = 2;
      if (fight.enemies[1]) fight.enemies[1].weak = 1;
    } else {
      fight.enemies[0].hp = 96;
      fight.enemies[0].vuln = 1;
      fight.enemies[0].strength = 3;
    }
    fight.strength += 2;
    fight.thorns = 3;
    beginPlayerTurn(run, fight);
    fight.hand = name === "boss"
      ? ["executioner", "aegis", "frenzy", "guardPlus", "kindle"]
      : ["flameWave", "ripostePlus", "strike", "brace", "expose"];
    fight.energy = 3;
    fight.block = 9;
    fight.log = name === "boss"
      ? ["The Furnace King grows stronger!", "You gain 9 Block.", "— Turn 3 —"]
      : ["Ember Witch takes 11 damage.", "You gain 9 Block.", "— Turn 3 —"];
    fight.turn = 3;
    renderCombat();
  } else if (name === "reward") {
    run.floor = 5; run.hp = 49; run.gold = 163;
    run.deck.push("sweep", "surge");
    showReward("elite");
  }
}
if (params.get("shot")) stageShot(params.get("shot"));
