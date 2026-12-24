// main.js — game state, input, movement across foot / e-bike / speedboat,
// day-night and weather clocks, saving, and the screenshot staging hooks.
import { DISTRICTS, buildCity, collides, isWater, isBridge, districtAt, lockedAt, DOCKS, WORLD_W, WORLD_H } from "./world.js";
import { openingOrder, makeOrder, tickOrder, buyDistrict, buyBike, BIKES, currentBike } from "./orders.js";
import { spawnPedestrians, spawnTraffic, movePedestrians, moveTraffic } from "./npc.js";
import { drawGame, VIEW_W, VIEW_H } from "./render.js";
import * as sfx from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const city = buildCity();
const SAVE_KEY = "neon-courier-shenzhen-bay-v1";

function freshState() {
  return {
    t: 0, hour: 10.2, weather: "sunny", weatherTimer: 75,
    coins: 160, streak: 0, delivered: 0, failed: 0, stamina: 100,
    unlocked: {}, ownedBikes: { city: true }, bikeId: "city",
    player: { x: 2480, y: 1300, angle: -0.6, speed: 0, mode: "foot", moving: false },
    bikePos: { x: 2562, y: 1340 }, boatPos: { x: 1900, y: 1520 },
    order: openingOrder(), people: spawnPedestrians(70), cars: spawnTraffic(34),
    paused: false, showMap: false, showShop: false, waypoint: null,
    toast: "", toastUntil: 0, hint: "", districtName: "Bayfront 海湾", cam: { x: 0, y: 0 },
  };
}

const state = freshState();

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: state.coins, streak: state.streak, delivered: state.delivered,
      failed: state.failed, unlocked: state.unlocked, ownedBikes: state.ownedBikes,
      bikeId: state.bikeId, x: state.player.x, y: state.player.y,
    }));
  } catch { /* private mode: play on without saving */ }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    Object.assign(state, {
      coins: s.coins ?? state.coins, streak: s.streak ?? 0,
      delivered: s.delivered ?? 0, failed: s.failed ?? 0,
      unlocked: s.unlocked || {}, ownedBikes: s.ownedBikes || { city: true },
      bikeId: s.bikeId || "city",
    });
    if (typeof s.x === "number" && !collides(s.x, s.y, 16, city) && !isWater(s.x, s.y)) {
      state.player.x = s.x; state.player.y = s.y;
      state.bikePos = { x: s.x + 70, y: s.y + 30 };
    }
    state.order = makeOrder(state);
  } catch { /* corrupted save: start fresh */ }
}

function toast(message, seconds = 4) {
  state.toast = message;
  state.toastUntil = state.t + seconds;
}

// Screenshot staging (?shot=cover|map|night|boat): the same real game,
// posed at a landmark so each screenshot shows the systems it names.
function stageShot(name) {
  if (name === "cover") {
    state.hour = 10.4; state.weather = "sunny";
    state.player.x = 2480; state.player.y = 1300; state.player.mode = "foot";
    state.bikePos = { x: 2562, y: 1340 };
    state.boatPos = { x: 2120, y: 1560 };
    state.order = openingOrder();
    toast("New order: pick up a drone battery at Chip Tower Lobby!", 999);
  } else if (name === "map") {
    state.hour = 11; state.showMap = true;
    state.player.x = 1900; state.player.y = 1180;
    state.order = openingOrder();
  } else if (name === "night") {
    state.hour = 20.6; state.weather = "rain";
    state.unlocked = { bridge: true };
    state.player.x = 2775; state.player.y = 1560; state.player.mode = "bike";
    state.player.angle = Math.PI / 2;
    state.coins = 640; state.streak = 4; state.delivered = 9;
    state.order = openingOrder();
    state.order.stage = "deliver"; state.order.left = 96;
    toast("Crossing the bridge at night — rain over the bay 🌧", 999);
  } else if (name === "boat") {
    state.hour = 15.2; state.weather = "sunny";
    state.unlocked = { hill: true, port: true, bridge: true };
    state.coins = 920; state.streak = 6; state.delivered = 14;
    state.ownedBikes = { city: true, swift: true }; state.bikeId = "swift";
    state.player.x = 2380; state.player.y = 1760; state.player.mode = "boat";
    state.player.angle = 0.15;
    state.order = makeOrder(state, () => 0.42);
    toast("Speedboat shortcut across the bay to Bridge Isle 🚤", 999);
  }
}

const keys = new Set();
window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  if (k === "m") state.showMap = !state.showMap;
  if (k === "t") state.showShop = !state.showShop;
  if (k === "p" || k === "escape") {
    if (state.showMap) state.showMap = false;
    else if (state.showShop) state.showShop = false;
    else state.paused = !state.paused;
  }
  if (k === "n") toast(sfx.setMuted(!sfx.isMuted()) ? "🔇 sound off" : "🔊 sound on", 2);
  if (k === "e") toggleMount();
  if (k === "b") tryUnlockHere();
  if (state.showShop && ["1", "2", "3"].includes(k)) {
    const result = buyBike(state, BIKES[Number(k) - 1]);
    toast(result === "bought" || result === "equipped" ? state.toast : `Garage: ${result}`, 3);
    if (result === "bought") sfx.soundBuy();
    saveGame();
  }
});
window.addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));

canvas.addEventListener("click", e => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * VIEW_W / rect.width;
  const my = (e.clientY - rect.top) * VIEW_H / rect.height;
  if (state.showShop) {
    BIKES.forEach((bike, i) => {
      const y = 232 + i * 104;
      if (mx > VIEW_W / 2 - 330 && mx < VIEW_W / 2 + 330 && my > y && my < y + 88) {
        const result = buyBike(state, bike);
        toast(result === "bought" || result === "equipped" ? state.toast : `Garage: ${result}`, 3);
        if (result === "bought") sfx.soundBuy();
        saveGame();
      }
    });
    return;
  }
  state.waypoint = { x: state.cam.x + mx, y: state.cam.y + my };
  toast("◆ waypoint set — follow your own route", 2.5);
});

function near(a, b, dist) { return Math.hypot(a.x - b.x, a.y - b.y) < dist; }

function toggleMount() {
  const p = state.player;
  if (p.mode === "bike") {
    p.mode = "foot";
    state.bikePos = { x: p.x + 44, y: p.y + 18 };
    p.x -= 30;
    toast("Off the bike — WASD to walk, E to ride again", 3);
    sfx.soundMount();
    return;
  }
  if (p.mode === "boat") {
    const dock = DOCKS.find(d => near(p, d, 130));
    if (!dock) { toast("Sail to a ⚓ dock to step ashore", 3); return; }
    p.mode = "foot";
    state.boatPos = { x: p.x, y: p.y };
    p.x = dock.x; p.y = dock.y - 26;
    toast(`Ashore at ${dock.name}`, 3);
    sfx.soundMount();
    return;
  }
  if (near(p, state.bikePos, 92)) {
    p.mode = "bike"; p.x = state.bikePos.x; p.y = state.bikePos.y;
    toast(`Riding the ${currentBike(state).name} — Shift for boost`, 3);
    sfx.soundMount();
    return;
  }
  if (state.boatPos && near(p, state.boatPos, 120)) {
    p.mode = "boat"; p.x = state.boatPos.x; p.y = state.boatPos.y;
    toast("Speedboat away — cross the bay, dock at ⚓ to land", 3);
    sfx.soundMount();
    return;
  }
  const dock = DOCKS.find(d => near(p, d, 110));
  if (dock) {
    state.boatPos = { x: dock.x, y: dock.y + 70 };
    p.mode = "boat"; p.x = state.boatPos.x; p.y = state.boatPos.y;
    toast(`Speedboat launched from ${dock.name}`, 3);
    sfx.soundMount();
    return;
  }
  toast("Walk to your e-bike or a ⚓ dock, then press E", 3);
}

function tryUnlockHere() {
  const p = state.player;
  // The gate you are standing at: any locked district within reach.
  const target = DISTRICTS.find(d => d.unlock && !state.unlocked[d.id] &&
    p.x > d.x - 190 && p.x < d.x + d.w + 190 && p.y > d.y - 190 && p.y < d.y + Math.min(d.h, 1600) + 190);
  if (!target) { toast("No locked gate nearby — Hill Park, Port and Bridge Isle await", 3.5); return; }
  const result = buyDistrict(state, target);
  if (result === "unlocked") { sfx.soundUnlock(); saveGame(); }
  else toast(`${target.name} ${target.zh}: ${result} (you have ${state.coins})`, 3.5);
}

function movePlayer(dt) {
  const p = state.player;
  let dx = 0, dy = 0;
  if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
  if (keys.has("d") || keys.has("arrowright")) dx += 1;
  if (keys.has("w") || keys.has("arrowup")) dy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) dy += 1;
  p.moving = dx !== 0 || dy !== 0;
  const sprinting = keys.has("shift") && p.moving && state.stamina > 1;
  if (sprinting) state.stamina = Math.max(0, state.stamina - dt * (p.mode === "foot" ? 26 : 15));
  else state.stamina = Math.min(100, state.stamina + dt * 13);
  const base = p.mode === "foot" ? 205 : p.mode === "bike" ? currentBike(state).speed : 430;
  const speed = base * (sprinting ? 1.55 : 1);
  p.speed = p.moving ? speed : Math.max(0, p.speed - dt * 500);
  if (!p.moving) { sfx.engineSound(0, false); return; }
  const len = Math.hypot(dx, dy);
  dx /= len; dy /= len;
  p.angle = Math.atan2(dy, dx);
  const radius = p.mode === "foot" ? 15 : 22;
  const tryMove = (nx, ny) => {
    if (nx < 24 || ny < 24 || nx > WORLD_W - 24 || ny > WORLD_H - 24) return false;
    const water = isWater(nx, ny);
    if (p.mode === "boat") {
      if (!water && !isBridge(nx, ny)) return false;
      if (isBridge(nx, ny) && ny > 1460 && ny < 2050) return false; // bridge piers
    } else if (water) return false;
    if (p.mode !== "boat" && collides(nx, ny, radius, city)) return false;
    if (lockedAt(nx, ny, state.unlocked) && !lockedAt(p.x, p.y, state.unlocked)) {
      const d = lockedAt(nx, ny, state.unlocked);
      state.hint = `🔒 ${d.name} ${d.zh} is locked — press B at the gate (${d.unlock} coins)`;
      return false;
    }
    p.x = nx; p.y = ny;
    return true;
  };
  // Slide along walls: try the full step, then each axis alone.
  if (!tryMove(p.x + dx * speed * dt, p.y + dy * speed * dt)) {
    if (!tryMove(p.x + dx * speed * dt, p.y)) tryMove(p.x, p.y + dy * speed * dt);
  }
  sfx.engineSound(speed / 560, p.mode !== "foot");
  if (state.waypoint && near(p, state.waypoint, 42)) {
    state.waypoint = null;
    toast("◆ waypoint reached", 2);
  }
}

let last = performance.now();
let saveTimer = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused) {
    state.t += dt;
    state.hour = (state.hour + dt / 45) % 24; // a full day in about 18 minutes
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weather = state.weather === "sunny" ? "rain" : "sunny";
      state.weatherTimer = 70 + Math.random() * 70;
      toast(state.weather === "rain" ? "🌧 Rain over Shenzhen Bay" : "☀ The sun is back over the bay", 3);
    }
    if (!state.showMap && !state.showShop) movePlayer(dt);
    movePedestrians(state.people, dt, state.t);
    moveTraffic(state.cars, dt, state.player);
    const event = tickOrder(state, dt);
    if (event === "picked") { sfx.soundPickup(); toast(state.toast); }
    if (event === "delivered") { sfx.soundDelivered(); toast(state.toast, 5); saveGame(); }
    if (event === "failed") { sfx.soundFailed(); toast(state.toast, 5); saveGame(); }
    const d = districtAt(state.player.x, state.player.y);
    state.districtName = `${d.name} ${d.zh}`;
    saveTimer += dt;
    if (saveTimer > 6) { saveTimer = 0; saveGame(); }
  }
  drawGame(ctx, state, city);
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
else loadGame();
requestAnimationFrame(frame);
