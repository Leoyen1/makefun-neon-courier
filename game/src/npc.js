// npc.js — pedestrians on the pavements and traffic on the avenues.
// Both follow the road grid, turn at junctions and never cut through blocks.
import { AVENUES_X, AVENUES_Y, WORLD_W, WORLD_H, isWater } from "./world.js";

const SKIN = ["#f2c79b", "#c68863", "#8d5524", "#ffdbac"];
const SHIRTS = ["#ef4444", "#3b82f6", "#22c55e", "#eab308", "#ec4899", "#f8fafc", "#14b8a6"];
const CARS = ["#e2e8f0", "#ef4444", "#3b82f6", "#f59e0b", "#10b981", "#1f2937", "#f472b6"];

function pick(rand, arr) { return arr[Math.floor(rand() * arr.length)]; }

export function spawnPedestrians(count, rand = Math.random) {
  const people = [];
  for (let i = 0; i < count; i++) {
    const vertical = rand() < 0.5;
    const lane = vertical ? pick(rand, AVENUES_X) + (rand() < 0.5 ? -58 : 58)
                          : pick(rand, AVENUES_Y) + (rand() < 0.5 ? -58 : 58);
    people.push({
      x: vertical ? lane : 120 + rand() * (WORLD_W - 240),
      y: vertical ? 120 + rand() * 1250 : lane,
      vertical, dir: rand() < 0.5 ? 1 : -1,
      speed: 42 + rand() * 38, phase: rand() * 6.28,
      skin: pick(rand, SKIN), shirt: pick(rand, SHIRTS),
    });
  }
  return people.filter(p => !isWater(p.x, p.y));
}

export function spawnTraffic(count, rand = Math.random) {
  const cars = [];
  for (let i = 0; i < count; i++) {
    const vertical = rand() < 0.5;
    const dir = rand() < 0.5 ? 1 : -1;
    const avenue = vertical ? pick(rand, AVENUES_X) : pick(rand, AVENUES_Y);
    cars.push({
      x: vertical ? avenue + dir * 24 : 100 + rand() * (WORLD_W - 200),
      y: vertical ? 100 + rand() * 1250 : avenue - dir * 24,
      vertical, dir, speed: 150 + rand() * 130,
      color: pick(rand, CARS), taxi: rand() < 0.22,
    });
  }
  return cars;
}

export function movePedestrians(people, dt, t) {
  for (const p of people) {
    if (p.vertical) p.y += p.dir * p.speed * dt; else p.x += p.dir * p.speed * dt;
    // Turn around at the bay and at the city edge instead of walking on water.
    if (p.x < 60 || p.x > WORLD_W - 60 || p.y < 60 || p.y > 1440 || isWater(p.x, p.y)) {
      p.dir *= -1;
      if (p.vertical) p.y += p.dir * p.speed * dt * 2; else p.x += p.dir * p.speed * dt * 2;
    }
    p.bob = Math.sin(t * 9 + p.phase) * 2;
  }
}

export function moveTraffic(cars, dt, player) {
  for (const c of cars) {
    // Brake politely when the courier is right ahead in the lane.
    const aheadX = c.vertical ? 0 : c.dir * 90;
    const aheadY = c.vertical ? c.dir * 90 : 0;
    const blocked = Math.abs(player.x - (c.x + aheadX)) < 46 && Math.abs(player.y - (c.y + aheadY)) < 46;
    const v = blocked ? 0 : c.speed;
    if (c.vertical) c.y += c.dir * v * dt; else c.x += c.dir * v * dt;
    if (c.x < -80) c.x = WORLD_W + 80;
    if (c.x > WORLD_W + 80) c.x = -80;
    if (c.y < -80) c.y = 1460;
    if (c.y > 1500) c.y = -60;
    c.braking = blocked;
  }
}
