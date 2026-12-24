// orders.js — courier jobs, the coin economy, bike tiers and district unlocks.
import { PLACES, DISTRICTS, routeBetween, routeLength } from "./world.js";

export const BIKES = [
  { id: "city",  name: "City Cub e-bike",   price: 0,   speed: 300, color: "#f59e0b" },
  { id: "swift", name: "Swift Falcon",      price: 300, speed: 395, color: "#22d3ee" },
  { id: "neon",  name: "Neon Turbo X",      price: 800, speed: 500, color: "#e879f9" },
];

export const PARCELS = [
  "hot dumplings", "a drone battery", "fresh lychees", "a wedding ring",
  "circuit boards", "bubble tea x6", "a birthday cake", "signed contracts",
  "herbal medicine", "a camera lens", "spare propellers", "midnight noodles",
];

let orderSeq = 0;

// A new job: pick up at one named place, deliver to another, against the
// clock. Reward scales with route length; locked districts are skipped
// until the courier buys them open, which is how the city grows.
export function makeOrder(state, rand = Math.random) {
  const open = PLACES.filter(p => {
    const d = DISTRICTS.find(dd => dd.id === p.district);
    return d.unlock === 0 || state.unlocked[d.id];
  });
  let from = open[Math.floor(rand() * open.length)];
  let to = open[Math.floor(rand() * open.length)];
  let guard = 0;
  while ((to === from || Math.hypot(to.x - from.x, to.y - from.y) < 700) && guard++ < 40) {
    to = open[Math.floor(rand() * open.length)];
  }
  const route = routeBetween(from, to);
  const dist = routeLength(route);
  const reward = Math.round(28 + dist / 42);
  const seconds = Math.round(45 + dist / 26);
  orderSeq += 1;
  return {
    id: orderSeq, from, to, route, dist,
    parcel: PARCELS[Math.floor(rand() * PARCELS.length)],
    reward, seconds, left: seconds, stage: "pickup",
  };
}

// The opening job is fixed so the first frame already tells the story:
// collect at the Tech Park, deliver across the bayfront to the village.
export function openingOrder() {
  const from = PLACES.find(p => p.name === "Chip Tower Lobby");
  const to = PLACES.find(p => p.name === "Noodle Alley Stall");
  const route = routeBetween(from, to);
  const dist = routeLength(route);
  return { id: 0, from, to, route, dist, parcel: "a drone battery",
           reward: Math.round(28 + dist / 42), seconds: 150, left: 150, stage: "pickup" };
}

export function targetOf(order) {
  return order.stage === "pickup" ? order.from : order.to;
}

// Returns "picked", "delivered", "failed" or null for this tick.
export function tickOrder(state, dt) {
  const o = state.order;
  if (!o) return null;
  o.left -= dt;
  const t = targetOf(o);
  const near = Math.hypot(state.player.x - t.x, state.player.y - t.y) < 58;
  if (near && o.stage === "pickup") {
    o.stage = "deliver";
    o.route = routeBetween(state.player, o.to);
    state.toast = `Picked up ${o.parcel} — deliver to ${o.to.name}!`;
    return "picked";
  }
  if (near && o.stage === "deliver") {
    const streakBonus = Math.min(state.streak, 8) * 4;
    const timeBonus = Math.max(0, Math.round(o.left / 6));
    const paid = o.reward + streakBonus + timeBonus;
    state.coins += paid;
    state.streak += 1;
    state.delivered += 1;
    state.toast = `Delivered! +${paid} coins (streak x${state.streak}, time bonus ${timeBonus})`;
    state.order = makeOrder(state);
    return "delivered";
  }
  if (o.left <= 0) {
    state.streak = 0;
    state.failed += 1;
    state.coins = Math.max(0, state.coins - 12);
    state.toast = "Order expired — 12 coin penalty. A new job is on the board.";
    state.order = makeOrder(state);
    return "failed";
  }
  return null;
}

export function buyDistrict(state, district) {
  if (state.unlocked[district.id]) return "already open";
  if (state.coins < district.unlock) return `need ${district.unlock} coins`;
  state.coins -= district.unlock;
  state.unlocked[district.id] = true;
  state.toast = `${district.name} ${district.zh} unlocked — new orders unlocked too!`;
  return "unlocked";
}

export function buyBike(state, bike) {
  if (state.ownedBikes[bike.id]) { state.bikeId = bike.id; return "equipped"; }
  if (state.coins < bike.price) return `need ${bike.price} coins`;
  state.coins -= bike.price;
  state.ownedBikes[bike.id] = true;
  state.bikeId = bike.id;
  state.toast = `${bike.name} is yours — top speed up!`;
  return "bought";
}

export function currentBike(state) {
  return BIKES.find(b => b.id === state.bikeId) || BIKES[0];
}
