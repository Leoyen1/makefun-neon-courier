// world.js — the continuous city of Neon Courier: six districts on one map,
// roads, buildings, the bay, the cross-sea bridge and every collision box.
export const WORLD_W = 3600;
export const WORLD_H = 2400;

export const DISTRICTS = [
  { id: "hill",    name: "Hill Park",    zh: "山丘公园", x: 0,    y: 0,   w: 950,  h: 820,  color: "#2e7d4f", ground: "#357a4e", unlock: 150 },
  { id: "tech",    name: "Tech Park",    zh: "科技园",   x: 950,  y: 0,   w: 1150, h: 820,  color: "#2b6cb0", ground: "#5b6b7a", unlock: 0 },
  { id: "village", name: "Old Village",  zh: "城中村",   x: 2100, y: 0,   w: 1500, h: 820,  color: "#b7791f", ground: "#8a7355", unlock: 0 },
  { id: "port",    name: "Harbour Port", zh: "港口",     x: 0,    y: 820, w: 950,  h: 780,  color: "#6b46c1", ground: "#6e6a63", unlock: 250 },
  { id: "bay",     name: "Bayfront",     zh: "海湾",     x: 950,  y: 820, w: 1750, h: 780,  color: "#0e7490", ground: "#93a8a4", unlock: 0 },
  { id: "bridge",  name: "Bridge Isle",  zh: "跨海大桥", x: 2700, y: 820, w: 900,  h: 1580, color: "#be185d", ground: "#93a8a4", unlock: 400 },
];

// Water: the bay across the south-east, plus the harbour basin in the port.
export const WATER = [
  { x: 900, y: 1480, w: 2700, h: 570 },
  { x: 0,   y: 1320, w: 430,  h: 280 },
];
export const BRIDGE = { x: 2720, y: 1420, w: 110, h: 700 };
export const ISLAND = { x: 2050, y: 2050, w: 1550, h: 350 };

export const AVENUES_X = [475, 950, 1525, 2100, 2775, 3325];
export const AVENUES_Y = [400, 820, 1180, 1420];
export const ROAD_W = 92;

// Named places orders can point at: shops, gates, docks and landmarks.
export const PLACES = [
  { name: "Pine Summit Gate",   district: "hill",    x: 475,  y: 300 },
  { name: "Lake Pavilion",      district: "hill",    x: 700,  y: 620 },
  { name: "Chip Tower Lobby",   district: "tech",    x: 1525, y: 330 },
  { name: "Robotics Lab Door",  district: "tech",    x: 1200, y: 620 },
  { name: "Drone Hub Counter",  district: "tech",    x: 1850, y: 620 },
  { name: "Noodle Alley Stall", district: "village", x: 2450, y: 330 },
  { name: "Rooftop Market",     district: "village", x: 3050, y: 620 },
  { name: "Old Banyan Corner",  district: "village", x: 3325, y: 330 },
  { name: "Container Row 7",    district: "port",    x: 620,  y: 1000 },
  { name: "Ferry Ticket Hall",  district: "port",    x: 620,  y: 1420 },
  { name: "Bayfront Promenade", district: "bay",     x: 1525, y: 1360 },
  { name: "Mangrove Boardwalk", district: "bay",     x: 1150, y: 1420 },
  { name: "Bridge Toll Plaza",  district: "bridge",  x: 2775, y: 1360 },
  { name: "Isle Depot Gate",    district: "bridge",  x: 2775, y: 2200 },
  { name: "Lighthouse Point",   district: "bridge",  x: 3325, y: 2200 },
];

export const DOCKS = [
  { name: "Port Dock",     x: 470,  y: 1420 },
  { name: "Bayfront Dock", x: 1900, y: 1440 },
  { name: "Isle Dock",     x: 2400, y: 2010 },
];

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function onRoad(x, y, w, h) {
  for (const ax of AVENUES_X) if (x < ax + ROAD_W / 2 + 14 && x + w > ax - ROAD_W / 2 - 14) return true;
  for (const ay of AVENUES_Y) if (y < ay + ROAD_W / 2 + 14 && y + h > ay - ROAD_W / 2 - 14) return true;
  return false;
}

function inWaterRect(x, y, w, h) {
  return WATER.some(r => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y);
}

// Buildings, containers and trees, generated once from a fixed seed so the
// city is the same every visit and screenshots match the saved game.
export function buildCity() {
  const rand = seededRandom(20261224);
  const buildings = [];
  const trees = [];
  const palettes = {
    tech: ["#9fd8ef", "#7fb6d9", "#c4e6f5", "#8fd0c5"],
    village: ["#e8c39e", "#d9a066", "#f0d7b6", "#c97b4a", "#e5b8a2"],
    bay: ["#f2e3c6", "#a8d8d8", "#f5c6a5", "#dbeafe"],
    bridge: ["#fbcfe8", "#fde68a", "#bae6fd"],
    port: ["#b45309", "#0369a1", "#15803d", "#be123c", "#7c3aed"],
  };
  for (const d of DISTRICTS) {
    if (d.id === "hill") {
      for (let i = 0; i < 260; i++) {
        const x = 30 + rand() * (d.w - 60), y = 30 + rand() * (d.h - 60);
        if (!onRoad(x, y, 26, 26)) trees.push({ x, y, r: 15 + rand() * 17, pine: rand() < 0.6 });
      }
      buildings.push({ x: 640, y: 540, w: 130, h: 90, color: "#fef3c7", label: "Pavilion", district: "hill" });
      continue;
    }
    const dense = d.id === "village";
    const stepX = dense ? 118 : 168, stepY = dense ? 108 : 150;
    for (let gx = d.x + 26; gx < d.x + d.w - 90; gx += stepX) {
      for (let gy = d.y + 26; gy < d.y + Math.min(d.h, 700) - 70; gy += stepY) {
        const w = (dense ? 78 : 104) + rand() * 34;
        const h = (dense ? 66 : 88) + rand() * 30;
        const x = gx + rand() * 18, y = gy + rand() * 14;
        if (onRoad(x, y, w, h) || inWaterRect(x, y, w, h)) continue;
        if (PLACES.some(p => Math.abs(p.x - (x + w / 2)) < 110 && Math.abs(p.y - (y + h / 2)) < 110)) continue;
        const pal = palettes[d.id] || palettes.bay;
        buildings.push({ x, y, w, h, color: pal[Math.floor(rand() * pal.length)],
                         tall: d.id === "tech" ? 26 + rand() * 44 : 8 + rand() * 16, district: d.id });
      }
    }
    if (d.id === "port") {
      for (let i = 0; i < 46; i++) {
        const x = 480 + rand() * 420, y = 880 + rand() * 640;
        if (!onRoad(x, y, 74, 30)) buildings.push({ x, y, w: 74, h: 30, color: palettes.port[i % 5], tall: 10, district: "port", container: true });
      }
    }
    if (d.id === "bay" || d.id === "village") {
      for (let i = 0; i < 60; i++) {
        const x = d.x + 30 + rand() * (d.w - 60), y = d.y + 30 + rand() * 560;
        if (!onRoad(x, y, 24, 24) && !inWaterRect(x, y, 24, 24)) trees.push({ x, y, r: 12 + rand() * 10, pine: false });
      }
    }
  }
  // Isle depot warehouses south of the bay.
  for (let i = 0; i < 7; i++) {
    buildings.push({ x: 2160 + i * 200, y: 2260, w: 140, h: 86,
                     color: palettes.bridge[i % 3], tall: 14, district: "bridge" });
  }
  return { buildings, trees: trees.filter(t => !buildings.some(b => t.x > b.x - 6 && t.x < b.x + b.w + 6 && t.y > b.y - 6 && t.y < b.y + b.h + 6)) };
}

export function districtAt(x, y) {
  if (y >= ISLAND.y) return DISTRICTS[5];
  return DISTRICTS.find(d => x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + Math.min(d.h, 1600)) || DISTRICTS[4];
}

export function isWater(x, y) {
  if (x >= BRIDGE.x && x <= BRIDGE.x + BRIDGE.w && y >= BRIDGE.y && y <= BRIDGE.y + BRIDGE.h) return false;
  if (y >= ISLAND.y) return false;
  return WATER.some(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
}

export function isBridge(x, y) {
  return x >= BRIDGE.x - 6 && x <= BRIDGE.x + BRIDGE.w + 6 && y >= BRIDGE.y && y <= BRIDGE.y + BRIDGE.h;
}

// Locked districts are fenced at their land borders until bought open.
export function lockedAt(x, y, unlocked) {
  const d = districtAt(x, y);
  return d.unlock > 0 && !unlocked[d.id] ? d : null;
}

export function collides(x, y, radius, city) {
  if (x < radius + 8 || y < radius + 8 || x > WORLD_W - radius - 8 || y > WORLD_H - radius - 8) return true;
  for (const b of city.buildings) {
    if (x + radius > b.x && x - radius < b.x + b.w && y + radius > b.y && y - radius < b.y + b.h) return true;
  }
  return false;
}

// A readable route: leave on the nearest avenue, cross the city, arrive.
// Drawn dashed on the minimap and as a glowing line in the world.
export function routeBetween(a, b) {
  const nearestX = p => AVENUES_X.reduce((m, v) => Math.abs(v - p.x) < Math.abs(m - p.x) ? v : m, AVENUES_X[0]);
  const nearestY = p => AVENUES_Y.reduce((m, v) => Math.abs(v - p.y) < Math.abs(m - p.y) ? v : m, AVENUES_Y[0]);
  const ax = nearestX(a), bx = nearestX(b);
  const ay = nearestY(a), by = nearestY(b);
  const pts = [{ x: a.x, y: a.y }, { x: ax, y: a.y }, { x: ax, y: ay }];
  if (Math.abs(b.y - a.y) > 500 && ay !== by) pts.push({ x: bx, y: ay }, { x: bx, y: by });
  else pts.push({ x: bx, y: ay });
  pts.push({ x: bx, y: b.y }, { x: b.x, y: b.y });
  return pts.filter((p, i) => i === 0 || p.x !== pts[i - 1].x || p.y !== pts[i - 1].y);
}

export function routeLength(pts) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return total;
}
