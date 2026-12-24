// render.js — every pixel: districts, bay and bridge, buildings with lit
// windows, NPCs, the courier, HUD, minimap, full map and the shop panel.
import { WORLD_W, WORLD_H, DISTRICTS, WATER, BRIDGE, ISLAND, AVENUES_X, AVENUES_Y, ROAD_W, PLACES, DOCKS, isBridge } from "./world.js";
import { BIKES, currentBike, targetOf } from "./orders.js";

export const VIEW_W = 1280;
export const VIEW_H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(6,18,28,${alpha})`;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(0,229,255,.45)"; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size = 16, color = "#e8f6ff", align = "left", weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

export function daylight(hour) {
  // 0 at night, 1 at noon; drives the blue overlay and window lights.
  const a = ((hour - 6) / 12) * Math.PI;
  return Math.max(0, Math.min(1, Math.sin(a) * 1.25));
}

function drawGround(ctx, cam, state) {
  for (const d of DISTRICTS) {
    ctx.fillStyle = d.ground;
    const h = d.id === "bridge" ? 740 : d.h;
    ctx.fillRect(d.x - cam.x, d.y - cam.y, d.w, h);
  }
  ctx.fillStyle = "#8a9a5b";
  ctx.fillRect(ISLAND.x - cam.x, ISLAND.y - cam.y, ISLAND.w, ISLAND.h);
  // Hill contours and the summit lake.
  ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(420 - cam.x, 330 - cam.y, 130 + i * 85, 80 + i * 55, -0.4, 0, 6.29);
    ctx.stroke();
  }
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath(); ctx.ellipse(700 - cam.x, 640 - cam.y, 120, 62, 0.3, 0, 6.29); ctx.fill();
  // Bay and harbour water with moving sparkle.
  for (const w of WATER) {
    const grad = ctx.createLinearGradient(0, w.y - cam.y, 0, w.y + w.h - cam.y);
    grad.addColorStop(0, "#0ea5c6"); grad.addColorStop(1, "#075985");
    ctx.fillStyle = grad;
    ctx.fillRect(w.x - cam.x, w.y - cam.y, w.w, w.h);
  }
  ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const wx = 940 + ((i * 173 + state.t * 22) % 2600);
    const wy = 1520 + ((i * 97) % 470);
    ctx.beginPath();
    ctx.moveTo(wx - cam.x, wy - cam.y);
    ctx.lineTo(wx + 34 - cam.x, wy - cam.y);
    ctx.stroke();
  }
  // Promenade palms, lamps and market stalls along the bayfront.
  for (let px = 980; px < 3560; px += 150) {
    const x = px - cam.x, y = 1406 - cam.y;
    if (x < -60 || x > VIEW_W + 60 || y < -80 || y > VIEW_H + 80) continue;
    ctx.strokeStyle = "#92400e"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y + 26); ctx.quadraticCurveTo(x + 6, y, x + 14, y - 22); ctx.stroke();
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 4;
    for (let a = 0; a < 6; a++) {
      const ang = a * 1.05 + 0.4;
      ctx.beginPath(); ctx.moveTo(x + 14, y - 22);
      ctx.quadraticCurveTo(x + 14 + Math.cos(ang) * 26, y - 22 + Math.sin(ang) * 16 - 8,
                           x + 14 + Math.cos(ang) * 44, y - 22 + Math.sin(ang) * 24 + 6);
      ctx.stroke();
    }
  }
  const stallColors = ["#ef4444", "#f59e0b", "#14b8a6", "#ec4899", "#3b82f6"];
  for (let i = 0; i < 12; i++) {
    const wx = 1080 + i * 205; if (wx > 2320 && wx < 2900) continue;
    const x = wx - cam.x, y = 1268 - cam.y;
    if (x < -90 || x > VIEW_W + 90 || y < -90 || y > VIEW_H + 90) continue;
    ctx.fillStyle = "#fff7ed"; ctx.fillRect(x, y, 74, 44);
    for (let sIdx = 0; sIdx < 4; sIdx++) {
      ctx.fillStyle = sIdx % 2 ? "#ffffff" : stallColors[i % 5];
      ctx.fillRect(x + sIdx * 19, y - 14, 19, 16);
    }
    ctx.fillStyle = stallColors[(i + 2) % 5];
    ctx.fillRect(x + 8, y + 12, 16, 16); ctx.fillRect(x + 34, y + 12, 16, 16); ctx.fillRect(x + 56, y + 12, 12, 16);
    ctx.strokeStyle = "rgba(15,23,42,.3)"; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, 74, 44);
  }
  // Sandy bayfront promenade edge.
  ctx.fillStyle = "#fde68a";
  ctx.fillRect(900 - cam.x, 1452 - cam.y, 2700, 30);
}

function drawRoads(ctx, cam) {
  ctx.fillStyle = "#334155";
  for (const ax of AVENUES_X) ctx.fillRect(ax - ROAD_W / 2 - cam.x, 0 - cam.y, ROAD_W, 1600);
  for (const ay of AVENUES_Y) ctx.fillRect(0 - cam.x, ay - ROAD_W / 2 - cam.y, WORLD_W, ROAD_W);
  ctx.fillRect(BRIDGE.x - cam.x, 1180 - cam.y, BRIDGE.w, 1220); // bridge road to the isle
  ctx.fillRect(2050 - cam.x, 2200 - ROAD_W / 2 - cam.y, 1550, ROAD_W);
  // Centre dashes.
  ctx.strokeStyle = "rgba(253,224,71,.85)"; ctx.lineWidth = 4; ctx.setLineDash([26, 22]);
  for (const ax of AVENUES_X) { ctx.beginPath(); ctx.moveTo(ax - cam.x, -cam.y); ctx.lineTo(ax - cam.x, 1600 - cam.y); ctx.stroke(); }
  for (const ay of AVENUES_Y) { ctx.beginPath(); ctx.moveTo(-cam.x, ay - cam.y); ctx.lineTo(WORLD_W - cam.x, ay - cam.y); ctx.stroke(); }
  ctx.setLineDash([]);
  // Cross-sea bridge: deck rails, twin pylons and stay cables — the landmark.
  const bx = BRIDGE.x - cam.x, by = BRIDGE.y - cam.y;
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(bx - 8, by, 8, BRIDGE.h); ctx.fillRect(bx + BRIDGE.w, by, 8, BRIDGE.h);
  for (const py of [1580, 1920]) {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(bx - 16, py - cam.y, 18, 90); ctx.fillRect(bx + BRIDGE.w - 2, py - cam.y, 18, 90);
    ctx.strokeStyle = "rgba(248,250,252,.8)"; ctx.lineWidth = 2;
    for (let i = -4; i <= 4; i++) {
      if (!i) continue;
      ctx.beginPath();
      ctx.moveTo(bx + BRIDGE.w / 2, py + 8 - cam.y);
      ctx.lineTo(bx + BRIDGE.w / 2, py + i * 62 - cam.y);
      ctx.stroke();
    }
  }
  text(ctx, "CROSS-SEA BRIDGE 跨海大桥", bx + BRIDGE.w / 2, by + 330, 15, "#ffffff", "center", 800);
}

function drawBuildings(ctx, cam, city, night) {
  for (const b of city.buildings) {
    const x = b.x - cam.x, y = b.y - cam.y;
    if (x + b.w < -60 || y + b.h < -80 || x > VIEW_W + 60 || y > VIEW_H + 60) continue;
    ctx.fillStyle = "rgba(0,0,0,.28)";
    ctx.fillRect(x + 7, y + (b.tall || 10), b.w, b.h);
    ctx.fillStyle = b.color;
    rr(ctx, x, y, b.w, b.h, 5); ctx.fill();
    ctx.strokeStyle = "rgba(15,23,42,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
    // Rooftop detail + windows that light up after dark.
    ctx.fillStyle = "rgba(255,255,255,.25)";
    ctx.fillRect(x + 6, y + 6, b.w - 12, 7);
    const cols = Math.max(2, Math.floor(b.w / 26)), rows = Math.max(2, Math.floor(b.h / 24));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const lit = night > 0.45 && ((i * 7 + j * 13 + Math.floor(b.x)) % 3 !== 0);
      ctx.fillStyle = lit ? "#fde68a" : "rgba(30,58,95,.55)";
      ctx.fillRect(x + 9 + i * 26, y + 18 + j * 24, 13, 11);
    }
    if (b.label) text(ctx, b.label, x + b.w / 2, y + b.h / 2 + 5, 15, "#92400e", "center", 800);
  }
  for (const t of city.trees) {
    const x = t.x - cam.x, y = t.y - cam.y;
    if (x < -50 || y < -50 || x > VIEW_W + 50 || y > VIEW_H + 50) continue;
    ctx.fillStyle = "rgba(0,0,0,.2)";
    ctx.beginPath(); ctx.ellipse(x + 4, y + 6, t.r, t.r * 0.6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = t.pine ? "#166534" : "#22c55e";
    ctx.beginPath(); ctx.arc(x, y, t.r, 0, 6.29); ctx.fill();
    ctx.fillStyle = t.pine ? "#22c55e" : "#86efac";
    ctx.beginPath(); ctx.arc(x - t.r * 0.3, y - t.r * 0.3, t.r * 0.55, 0, 6.29); ctx.fill();
  }
  // Port cranes over the container rows.
  ctx.strokeStyle = "#f97316"; ctx.lineWidth = 7;
  for (const cx of [560, 760]) {
    const x = cx - cam.x, y = 980 - cam.y;
    ctx.beginPath(); ctx.moveTo(x, y + 190); ctx.lineTo(x, y); ctx.lineTo(x + 190, y); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 160, y); ctx.lineTo(x + 160, y + 64); ctx.stroke();
    ctx.lineWidth = 7;
  }
  // Lighthouse on the isle point.
  const lx = 3420 - cam.x, ly = 2140 - cam.y;
  ctx.fillStyle = "#f8fafc"; ctx.fillRect(lx - 14, ly - 70, 28, 84);
  ctx.fillStyle = "#ef4444"; ctx.fillRect(lx - 14, ly - 52, 28, 16); ctx.fillRect(lx - 14, ly - 20, 28, 16);
  ctx.fillStyle = night > 0.4 ? "#fef08a" : "#fde68a";
  ctx.beginPath(); ctx.arc(lx, ly - 80, 13, 0, 6.29); ctx.fill();
}

function drawLockedGates(ctx, cam, state) {
  for (const d of DISTRICTS) {
    if (!d.unlock || state.unlocked[d.id]) continue;
    const x = d.x - cam.x, y = d.y - cam.y;
    ctx.fillStyle = "rgba(15,23,42,.16)";
    ctx.fillRect(x, y, d.w, Math.min(d.h, 1600));
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4; ctx.setLineDash([18, 12]);
    ctx.strokeRect(x + 4, y + 4, d.w - 8, Math.min(d.h, 1600) - 8);
    ctx.setLineDash([]);
    const cx = x + d.w / 2, cy = y + 150;
    if (cx > -200 && cx < VIEW_W + 200 && cy > -80 && cy < VIEW_H + 80) {
      panel(ctx, cx - 190, cy - 44, 380, 88);
      text(ctx, `🔒 ${d.name} ${d.zh}`, cx, cy - 8, 24, "#fde68a", "center", 800);
      text(ctx, `Unlock for ${d.unlock} coins — press B near the gate`, cx, cy + 24, 16, "#e8f6ff", "center");
    }
  }
}

function drawRouteAndMarkers(ctx, cam, state) {
  const o = state.order;
  if (o) {
    ctx.strokeStyle = "#00e5ff"; ctx.lineWidth = 6; ctx.setLineDash([16, 12]);
    ctx.lineDashOffset = -state.t * 60;
    ctx.beginPath();
    o.route.forEach((p, i) => i ? ctx.lineTo(p.x - cam.x, p.y - cam.y) : ctx.moveTo(p.x - cam.x, p.y - cam.y));
    ctx.stroke(); ctx.setLineDash([]);
    const t = targetOf(o);
    const pulse = 30 + Math.sin(state.t * 5) * 7;
    ctx.strokeStyle = o.stage === "pickup" ? "#facc15" : "#4ade80"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(t.x - cam.x, t.y - cam.y, pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = o.stage === "pickup" ? "#facc15" : "#4ade80";
    ctx.beginPath(); ctx.arc(t.x - cam.x, t.y - cam.y, 13, 0, 6.29); ctx.fill();
    text(ctx, o.stage === "pickup" ? "PICK UP" : "DELIVER", t.x - cam.x, t.y - cam.y - 46, 17, "#ffffff", "center", 900);
    text(ctx, t.name, t.x - cam.x, t.y - cam.y + 58, 15, "#ffffff", "center", 700);
    // Off-screen arrow toward the target.
    const sx = t.x - cam.x, sy = t.y - cam.y;
    if (sx < 0 || sx > VIEW_W || sy < 0 || sy > VIEW_H) {
      const cx = Math.max(70, Math.min(VIEW_W - 70, sx));
      const cy = Math.max(90, Math.min(VIEW_H - 90, sy));
      const ang = Math.atan2(sy - VIEW_H / 2, sx - VIEW_W / 2);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.fillStyle = "#00e5ff";
      ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-14, -15); ctx.lineTo(-14, 15); ctx.closePath(); ctx.fill();
      ctx.restore();
      const dist = Math.round(Math.hypot(t.x - state.player.x, t.y - state.player.y));
      text(ctx, `${dist} m`, cx, cy + 38, 15, "#a5f3fc", "center", 800);
    }
  }
  for (const dock of DOCKS) {
    const x = dock.x - cam.x, y = dock.y - cam.y;
    if (x < -80 || x > VIEW_W + 80 || y < -80 || y > VIEW_H + 80) continue;
    ctx.fillStyle = "#92400e"; ctx.fillRect(x - 44, y - 8, 88, 16);
    text(ctx, `⚓ ${dock.name}`, x, y - 18, 14, "#ffffff", "center", 700);
  }
  if (state.waypoint) {
    const x = state.waypoint.x - cam.x, y = state.waypoint.y - cam.y;
    ctx.strokeStyle = "#f472b6"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 18 + Math.sin(state.t * 6) * 4, 0, 6.29); ctx.stroke();
    text(ctx, "◆ waypoint", x, y - 30, 14, "#fbcfe8", "center", 700);
  }
}

function drawVehicle(ctx, x, y, angle, color, kind, label) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath(); ctx.ellipse(4, 7, kind === "boat" ? 42 : 34, 15, 0, 0, 6.29); ctx.fill();
  if (kind === "boat") {
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(18, -17); ctx.lineTo(-40, -15); ctx.lineTo(-46, 0);
    ctx.lineTo(-40, 15); ctx.lineTo(18, 17); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color; ctx.fillRect(-34, -11, 44, 22);
    ctx.fillStyle = "#0ea5c6"; ctx.fillRect(-6, -8, 20, 16);
  } else {
    ctx.fillStyle = "#111827";
    ctx.beginPath(); ctx.arc(24, 0, 11, 0, 6.29); ctx.arc(-24, 0, 11, 0, 6.29); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-4, -3); ctx.lineTo(16, -2); ctx.lineTo(24, 0); ctx.stroke();
    ctx.fillStyle = color; rr(ctx, -30, -11, 34, 15, 6); ctx.fill(); // delivery box
    text(ctx, "⚡", -13, 1, 13, "#111827", "center", 900);
  }
  ctx.restore();
  if (label) text(ctx, label, x, y + 40, 13, "#ffffff", "center", 700);
}

function drawPeople(ctx, cam, state) {
  for (const p of state.people) {
    const x = p.x - cam.x, y = p.y - cam.y + (p.bob || 0);
    if (x < -30 || x > VIEW_W + 30 || y < -30 || y > VIEW_H + 30) continue;
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.beginPath(); ctx.ellipse(x, y + 13, 10, 4, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = p.shirt; rr(ctx, x - 8, y - 4, 16, 18, 6); ctx.fill();
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(x, y - 12, 8, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#1f2937"; ctx.beginPath(); ctx.arc(x, y - 15, 8, Math.PI, 6.29); ctx.fill();
  }
  for (const c of state.cars) {
    const x = c.x - cam.x, y = c.y - cam.y;
    if (x < -90 || x > VIEW_W + 90 || y < -90 || y > VIEW_H + 90) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(c.vertical ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (c.dir > 0 ? 0 : Math.PI));
    ctx.fillStyle = "rgba(0,0,0,.3)"; rr(ctx, -36, -16, 78, 38, 10); ctx.fill();
    ctx.fillStyle = c.color; rr(ctx, -40, -20, 80, 40, 11); ctx.fill();
    ctx.fillStyle = "#bae6fd"; rr(ctx, -12, -16, 34, 32, 7); ctx.fill();
    ctx.fillStyle = c.braking ? "#ff2222" : "#991b1b";
    ctx.fillRect(-42, -17, 6, 10); ctx.fillRect(-42, 7, 6, 10);
    ctx.fillStyle = "#fef9c3"; ctx.fillRect(37, -17, 6, 10); ctx.fillRect(37, 7, 6, 10);
    if (c.taxi) text(ctx, "TAXI", 0, 5, 13, "#111827", "center", 900);
    ctx.restore();
  }
}

function drawPlayer(ctx, cam, state) {
  const p = state.player;
  const x = p.x - cam.x, y = p.y - cam.y;
  const bike = currentBike(state);
  // Parked bike / moored boat beside the courier when on foot.
  if (p.mode === "foot") {
    drawVehicle(ctx, state.bikePos.x - cam.x, state.bikePos.y - cam.y, -0.5, bike.color, "bike", bike.name);
    if (state.boatPos) drawVehicle(ctx, state.boatPos.x - cam.x, state.boatPos.y - cam.y, 0.4, "#0ea5c6", "boat", "Speedboat 快艇");
  } else {
    drawVehicle(ctx, x, y, p.angle, p.mode === "boat" ? "#0ea5c6" : bike.color, p.mode === "boat" ? "boat" : "bike");
  }
  // Courier with a bright outline so the character reads at a glance.
  const bob = p.mode === "foot" && p.moving ? Math.sin(state.t * 11) * 2.5 : 0;
  ctx.strokeStyle = "#00e5ff"; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(x, y + bob, 27 + Math.sin(state.t * 4) * 2, 0, 6.29); ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath(); ctx.ellipse(x, y + 20, 16, 6, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#f97316"; rr(ctx, x - 13, y - 8 + bob, 26, 30, 9); ctx.fill();      // courier jacket
  ctx.fillStyle = "#0ea5c6"; rr(ctx, x - 19, y - 4 + bob, 11, 24, 5); ctx.fill();       // parcel backpack
  text(ctx, "📦", x - 13, y + 12 + bob, 13, "#fff", "center");
  ctx.fillStyle = "#f2c79b"; ctx.beginPath(); ctx.arc(x, y - 19 + bob, 12, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(x, y - 23 + bob, 13, Math.PI, 6.29); ctx.fill(); // helmet
  ctx.fillRect(x - 13, y - 24 + bob, 26, 5);
  text(ctx, "YOU · 湾区信使", x, y - 46 + bob, 15, "#ffffff", "center", 900);
}

function drawWeatherAndNight(ctx, state, night) {
  if (night > 0.03) {
    ctx.fillStyle = `rgba(8,12,48,${night * 0.52})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Street-lamp glow pools and the courier's headlamp.
    const p = state.player;
    const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 40, VIEW_W / 2, VIEW_H / 2, 330);
    grad.addColorStop(0, `rgba(253,224,71,${night * 0.20})`);
    grad.addColorStop(1, "rgba(253,224,71,0)");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    void p;
  }
  if (state.weather === "rain") {
    ctx.fillStyle = "rgba(30,58,95,.18)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.strokeStyle = "rgba(186,230,253,.65)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = (i * 97 + state.t * 620) % (VIEW_W + 80) - 40;
      const ry = (i * 61 + state.t * 900) % (VIEW_H + 60) - 30;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20);
    }
    ctx.stroke();
  }
}

function drawMinimap(ctx, state, big = false) {
  const w = big ? 930 : 300, h = big ? 620 : 200;
  const x = big ? (VIEW_W - w) / 2 : VIEW_W - w - 16;
  const y = big ? 34 : 16;
  const sx = w / WORLD_W, sy = h / WORLD_H;
  panel(ctx, x - 8, y - 8, w + 16, h + (big ? 58 : 40), big ? 0.94 : 0.88);
  for (const d of DISTRICTS) {
    ctx.fillStyle = d.color;
    ctx.globalAlpha = (!d.unlock || state.unlocked[d.id]) ? 0.92 : 0.4;
    ctx.fillRect(x + d.x * sx, y + d.y * sy, d.w * sx, Math.min(d.h, 1600) * sy);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#0369a1";
  for (const r of WATER) ctx.fillRect(x + r.x * sx, y + r.y * sy, r.w * sx, r.h * sy);
  ctx.fillStyle = "#8a9a5b";
  ctx.fillRect(x + ISLAND.x * sx, y + ISLAND.y * sy, ISLAND.w * sx, ISLAND.h * sy);
  ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = big ? 5 : 3;
  ctx.beginPath();
  ctx.moveTo(x + (BRIDGE.x + BRIDGE.w / 2) * sx, y + BRIDGE.y * sy);
  ctx.lineTo(x + (BRIDGE.x + BRIDGE.w / 2) * sx, y + (BRIDGE.y + BRIDGE.h) * sy);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.5;
  for (const ax of AVENUES_X) { ctx.beginPath(); ctx.moveTo(x + ax * sx, y); ctx.lineTo(x + ax * sx, y + 1600 * sy); ctx.stroke(); }
  for (const ay of AVENUES_Y) { ctx.beginPath(); ctx.moveTo(x, y + ay * sy); ctx.lineTo(x + w, y + ay * sy); ctx.stroke(); }
  if (state.order) {
    ctx.strokeStyle = "#00e5ff"; ctx.lineWidth = big ? 5 : 3.5; ctx.setLineDash([8, 6]);
    ctx.beginPath();
    state.order.route.forEach((p, i) => i ? ctx.lineTo(x + p.x * sx, y + p.y * sy) : ctx.moveTo(x + p.x * sx, y + p.y * sy));
    ctx.stroke(); ctx.setLineDash([]);
    const t = targetOf(state.order);
    ctx.fillStyle = state.order.stage === "pickup" ? "#facc15" : "#4ade80";
    ctx.beginPath(); ctx.arc(x + t.x * sx, y + t.y * sy, big ? 11 : 7, 0, 6.29); ctx.fill();
    text(ctx, state.order.stage === "pickup" ? "PICK UP" : "DELIVER", x + t.x * sx, y + t.y * sy - 14, big ? 17 : 12, "#fff", "center", 900);
  }
  for (const d of DISTRICTS) {
    const cx = x + (d.x + d.w / 2) * sx;
    const cy = y + (d.y + (d.id === "bridge" ? 1250 : 330)) * sy;
    const locked = d.unlock && !state.unlocked[d.id];
    const short = { hill: "Hill", tech: "Tech", village: "Village", port: "Port", bay: "Bayfront", bridge: "Bridge" }[d.id];
    text(ctx, `${locked ? "🔒 " : ""}${big ? d.name : short}`, cx, cy, big ? 24 : 13.5, "#ffffff", "center", 800);
    text(ctx, big ? d.zh + (locked ? ` · ${d.unlock} coins` : "") : (locked ? `${d.unlock} coins` : d.zh), cx, cy + (big ? 28 : 16), big ? 19 : 11.5, "#e0f2fe", "center", 700);
  }
  if (big) {
    for (const p of PLACES) {
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(x + p.x * sx, y + p.y * sy, 4, 0, 6.29); ctx.fill();
      text(ctx, p.name, x + p.x * sx + 8, y + p.y * sy + 4, 13, "#e8f6ff", "left", 600);
    }
    text(ctx, "SHENZHEN BAY CITY MAP · 深圳湾城区图 — M / Esc to close", VIEW_W / 2, y + h + 38, 20, "#a5f3fc", "center", 800);
  }
  // Player arrow.
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.angle);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-8, -7); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#0891b2"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  if (!big) text(ctx, "MAP · M full map", x + w / 2, y + h + 26, 13, "#a5f3fc", "center", 700);
}

function drawHud(ctx, state) {
  const p = state.player;
  const hh = Math.floor(state.hour), mm = Math.floor((state.hour - hh) * 60);
  const clock = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  panel(ctx, 16, 16, 430, 118);
  text(ctx, "NEON COURIER · 湾区信使", 32, 48, 25, "#00e5ff", "left", 900);
  text(ctx, `🪙 ${state.coins} coins   ⭐ streak x${state.streak}   📦 ${state.delivered} delivered`, 32, 78, 17, "#fde68a", "left", 700);
  const modeName = p.mode === "foot" ? "🚶 on foot" : p.mode === "bike" ? `🛵 ${currentBike(state).name}` : "🚤 speedboat";
  text(ctx, `${modeName}   ${Math.round(p.speed / 6)} km/h   🕐 ${clock} ${state.weather === "rain" ? "🌧 rain" : "☀ sunny"}`, 32, 106, 16, "#e8f6ff");
  text(ctx, `📍 ${state.districtName}`, 32, 128, 15, "#a5f3fc");
  // Stamina bar.
  ctx.fillStyle = "rgba(255,255,255,.18)"; rr(ctx, 300, 116, 128, 11, 5); ctx.fill();
  ctx.fillStyle = state.stamina > 25 ? "#4ade80" : "#f87171";
  rr(ctx, 300, 116, 128 * state.stamina / 100, 11, 5); ctx.fill();
  text(ctx, "stamina", 296, 126, 12, "#cbd5e1", "right");

  // Order panel: the current task, always on screen.
  const o = state.order;
  if (o) {
    panel(ctx, 16, 146, 430, 128);
    const t = targetOf(o);
    text(ctx, o.stage === "pickup" ? "📦 ORDER — PICK UP" : "🏁 ORDER — DELIVER", 32, 176, 19,
         o.stage === "pickup" ? "#facc15" : "#4ade80", "left", 900);
    text(ctx, `${o.parcel}`, 32, 202, 17, "#ffffff", "left", 700);
    text(ctx, `${o.from.name}  →  ${o.to.name}`, 32, 226, 15.5, "#cbd5e1");
    const dist = Math.round(Math.hypot(t.x - p.x, t.y - p.y));
    const urgent = o.left < 25;
    text(ctx, `⏱ ${Math.max(0, Math.ceil(o.left))}s   🪙 reward ${o.reward}   📏 ${dist} m`, 32, 252, 17,
         urgent ? "#f87171" : "#fde68a", "left", 800);
    ctx.fillStyle = "rgba(255,255,255,.16)"; rr(ctx, 32, 260, 398, 8, 4); ctx.fill();
    ctx.fillStyle = urgent ? "#ef4444" : "#22d3ee";
    rr(ctx, 32, 260, 398 * Math.max(0, o.left / o.seconds), 8, 4); ctx.fill();
  }

  // Controls, resident in the corner.
  panel(ctx, 16, VIEW_H - 104, 560, 88, 0.72);
  text(ctx, "WASD / arrows move · Shift sprint · E mount bike / boat / get off", 30, VIEW_H - 74, 15.5, "#e8f6ff");
  text(ctx, "M map · T bike shop · B unlock district · P pause · N mute · click: waypoint", 30, VIEW_H - 48, 15.5, "#cbd5e1");
  text(ctx, state.hint || "Follow the cyan route. Deliver fast for streak + time bonuses!", 30, VIEW_H - 22, 15, "#a5f3fc", "left", 700);

  if (state.toast && state.t < state.toastUntil) {
    panel(ctx, VIEW_W / 2 - 360, VIEW_H - 168, 720, 46, 0.9);
    text(ctx, state.toast, VIEW_W / 2, VIEW_H - 138, 19, "#fef08a", "center", 800);
  }
  if (state.paused) {
    ctx.fillStyle = "rgba(2,8,16,.55)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    panel(ctx, VIEW_W / 2 - 260, VIEW_H / 2 - 110, 520, 220);
    text(ctx, "⏸ PAUSED", VIEW_W / 2, VIEW_H / 2 - 46, 38, "#00e5ff", "center", 900);
    text(ctx, "P / Esc resume · progress auto-saves to this browser", VIEW_W / 2, VIEW_H / 2 + 2, 17, "#e8f6ff", "center");
    text(ctx, `Coins ${state.coins} · delivered ${state.delivered} · failed ${state.failed}`, VIEW_W / 2, VIEW_H / 2 + 38, 17, "#fde68a", "center", 700);
    text(ctx, "Unlock Hill Park, the Port and Bridge Isle to grow the city.", VIEW_W / 2, VIEW_H / 2 + 72, 15.5, "#cbd5e1", "center");
  }
}

function drawShop(ctx, state) {
  ctx.fillStyle = "rgba(2,8,16,.5)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 380, 120, 760, 440, 0.96);
  text(ctx, "🛵 COURIER GARAGE — bike shop", VIEW_W / 2, 172, 30, "#00e5ff", "center", 900);
  text(ctx, `You have 🪙 ${state.coins} coins · press 1 / 2 / 3 or click · T / Esc close`, VIEW_W / 2, 204, 17, "#cbd5e1", "center");
  BIKES.forEach((b, i) => {
    const y = 232 + i * 104;
    const owned = state.ownedBikes[b.id];
    const equipped = state.bikeId === b.id;
    ctx.fillStyle = equipped ? "rgba(0,229,255,.16)" : "rgba(255,255,255,.06)";
    rr(ctx, VIEW_W / 2 - 330, y, 660, 88, 14); ctx.fill();
    ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.stroke();
    drawVehicle(ctx, VIEW_W / 2 - 250, y + 44, 0, b.color, "bike");
    text(ctx, `${i + 1}. ${b.name}`, VIEW_W / 2 - 180, y + 38, 23, "#ffffff", "left", 800);
    text(ctx, `top speed ${Math.round(b.speed / 6)} km/h`, VIEW_W / 2 - 180, y + 66, 16, "#cbd5e1");
    text(ctx, equipped ? "EQUIPPED ✓" : owned ? "owned — equip" : `🪙 ${b.price}`,
         VIEW_W / 2 + 300, y + 52, 20, equipped ? "#4ade80" : "#fde68a", "right", 900);
  });
}

export function drawGame(ctx, state, city) {
  const cam = {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, state.player.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, state.player.y - VIEW_H / 2)),
  };
  state.cam = cam;
  const night = 1 - daylight(state.hour);
  drawGround(ctx, cam, state);
  drawRoads(ctx, cam);
  drawRouteAndMarkers(ctx, cam, state);
  drawBuildings(ctx, cam, city, night);
  drawLockedGates(ctx, cam, state);
  drawPeople(ctx, cam, state);
  drawPlayer(ctx, cam, state);
  drawWeatherAndNight(ctx, state, night);
  drawHud(ctx, state);
  drawMinimap(ctx, state, false);
  if (state.showMap) drawMinimap(ctx, state, true);
  if (state.showShop) drawShop(ctx, state);
  void isBridge;
}
