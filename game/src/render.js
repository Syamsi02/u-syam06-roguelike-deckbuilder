// Emberfall renderer: builds DOM for cards, the top bar, the map and combat.
import { cardDef, isUpgraded } from "./cards.js";
import { NODE_ICONS, NODE_LABELS, RELICS, reachableNodes } from "./state.js";
import { currentMove } from "./combat.js";
import { intentLabel } from "./enemies.js";

export function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

export function cardElement(cardId, opts = {}) {
  const c = cardDef(cardId);
  const card = el("div", `card ${c.type} ${c.rarity}${opts.small ? " small" : ""}${opts.disabled ? " disabled" : ""}`);
  card.dataset.cardId = cardId;
  const name = isUpgraded(cardId)
    ? c.name.replace(/\+$/, "") + '<span class="upg">+</span>'
    : c.name;
  card.append(
    el("div", "cost", c.unplayable ? "—" : String(c.cost)),
    el("div", "cname", name),
    el("div", "cart", c.art),
    el("div", "ctype", `${c.type}${c.exhaust ? " · exhaust" : ""}`),
    el("div", "ctext", c.text),
  );
  return card;
}

export function renderTopbar(run) {
  const stats = document.getElementById("runstats");
  const pct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  stats.innerHTML =
    `<span class="stat">❤️ <b>${run.hp}</b>/${run.maxHp}</span>` +
    `<span class="hpbar"><span class="hpfill" style="width:${pct}%"></span></span>` +
    `<span class="stat">🪙 <b>${run.gold}</b></span>` +
    `<span class="stat">🗺️ Floor <b>${Math.min(run.floor + 1, 13)}</b>/13</span>` +
    (run.relics.length ? `<span class="stat">${run.relics.map((r) => `<span title="${RELICS[r].name}: ${RELICS[r].text}">${RELICS[r].icon}</span>`).join(" ")}</span>` : "");
  document.getElementById("deckcount").textContent = String(run.deck.length);
}

export function floater(text, x, y, cls = "") {
  const host = document.getElementById("floaters");
  const f = el("div", `floater ${cls}`, text);
  f.style.left = `${x}px`;
  f.style.top = `${y}px`;
  host.append(f);
  setTimeout(() => f.remove(), 1100);
}

export function floaterOn(node, text, cls = "") {
  if (!node) return;
  const r = node.getBoundingClientRect();
  floater(text, r.left + r.width / 2, r.top + r.height / 3, cls);
}

let toastTimer = null;
export function toast(text) {
  const t = document.getElementById("toast");
  t.textContent = text;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 2100);
}

export function renderMap(run, onPick) {
  const wrap = el("div", "mapwrap");
  const head = el("div", "maphead",
    `<h2>THE EMBERFALL CLIMB</h2><p>Choose your path upward. The Furnace King waits at the summit.</p>`);
  const board = el("div", "mapboard");
  const reach = new Set(reachableNodes(run).map((n) => n.id));
  const all = [...run.map.floors.flat(), run.map.boss];
  const lines = [];
  for (const node of all) {
    for (const nextId of node.next) {
      const up = run.map.byId[nextId];
      const walked = run.visited.has(node.id) && run.visited.has(nextId);
      const open = run.at === node.id && reach.has(nextId);
      lines.push(`<line x1="${node.x * 100}" y1="${node.y * 100}" x2="${up.x * 100}" y2="${up.y * 100}" ` +
        `stroke="${walked ? "#ffb066" : open ? "#ffd29a" : "rgba(216,181,140,.4)"}" stroke-width="${walked || open ? 0.55 : 0.32}" ` +
        `stroke-dasharray="${walked || open ? "none" : "1.4 1.1"}" vector-effect="non-scaling-stroke"/>`);
    }
  }
  board.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join("")}</svg>`;
  for (const node of all) {
    const cls = ["node"];
    if (node.kind === "boss") cls.push("boss");
    if (run.visited.has(node.id)) cls.push("done");
    if (run.at === node.id) cls.push("current");
    if (reach.has(node.id)) cls.push("reachable");
    const label = node.kind === "boss" || reach.has(node.id) ? `<span class="nlabel">${NODE_LABELS[node.kind]}</span>` : "";
    const n = el("div", cls.join(" "), `${NODE_ICONS[node.kind]}${label}`);
    n.style.left = `${node.x * 100}%`;
    n.style.top = `${node.y * 100}%`;
    n.title = NODE_LABELS[node.kind];
    if (reach.has(node.id)) n.addEventListener("click", () => onPick(node));
    board.append(n);
  }
  const legend = el("div", "maplegend",
    Object.keys(NODE_ICONS).map((k) => `<span>${NODE_ICONS[k]} ${NODE_LABELS[k]}</span>`).join(""));
  wrap.append(head, board, legend);
  return wrap;
}

function statusChips(list) {
  const box = el("div", "statuses");
  for (const [text, cls] of list) box.append(el("span", `chip ${cls}`, text));
  return box;
}

export function enemyElement(enemy, targetable) {
  const wrap = el("div", `fighter enemy${targetable ? " targetable" : ""}`);
  wrap.dataset.uid = String(enemy.uid);
  const intent = intentLabel(currentMove(enemy), enemy.strength);
  const pct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  wrap.append(
    el("div", `intent ${intent.cls}`, `${intent.icon} ${intent.text}`),
    el("span", "sprite", enemy.sprite),
    el("div", "fname", enemy.name),
    el("div", "fhp", `<div class="fhpfill" style="width:${pct}%"></div><span>${Math.max(0, enemy.hp)} / ${enemy.maxHp}</span>`),
  );
  if (enemy.block > 0) wrap.append(el("div", "blockbadge", `🛡️${enemy.block}`));
  const chips = [];
  if (enemy.strength) chips.push([`💪 Str ${enemy.strength}`, "bad"]);
  if (enemy.vuln) chips.push([`🎯 Vuln ${enemy.vuln}`, "good"]);
  if (enemy.weak) chips.push([`💨 Weak ${enemy.weak}`, "good"]);
  wrap.append(statusChips(chips));
  return wrap;
}

export function playerElement(run, fight) {
  const wrap = el("div", "fighter player");
  const pct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  wrap.append(
    el("span", "sprite", "🧙"),
    el("div", "fname", "The Ashwarden"),
    el("div", "fhp", `<div class="fhpfill" style="width:${pct}%"></div><span>${run.hp} / ${run.maxHp}</span>`),
  );
  if (fight.block > 0) wrap.append(el("div", "blockbadge", `🛡️${fight.block}`));
  const chips = [];
  if (fight.strength) chips.push([`💪 Str ${fight.strength}`, "good"]);
  if (fight.thorns) chips.push([`🌵 Thorns ${fight.thorns}`, "good"]);
  if (fight.regen) chips.push([`❤️‍🔥 Regen ${fight.regen}`, "good"]);
  if (fight.vuln) chips.push([`🎯 Vuln ${fight.vuln}`, "bad"]);
  if (fight.weak) chips.push([`💨 Weak ${fight.weak}`, "bad"]);
  wrap.append(statusChips(chips));
  return wrap;
}
