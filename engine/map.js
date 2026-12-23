// Map engine: one Mercator world, a camera per beat, things that stay until a beat clears them.
let feats, land, borders, byName, items = [], proj, path;
const XY = d3.geoMercator().scale(1).translate([0, 0]);
const country = n => { const f = byName.get(String(n).toLowerCase()); if (!f) { const like = [...byName.values()].map(x => x.properties.name).filter(x => x.toLowerCase().includes(String(n).toLowerCase().slice(0, 4))).slice(0, 5); throw new Error(`no country "${n}" on the map${like.length ? ', did you mean ' + like.join(' / ') : ''}`); } return f; };
// main body of a country: far islands and overseas parts would ruin the framing
function mainland(f) {
  if (f.geometry.type !== 'MultiPolygon') return f;
  const parts = f.geometry.coordinates.map(c => ({ c, a: d3.geoArea({ type: 'Polygon', coordinates: c }), m: d3.geoCentroid({ type: 'Polygon', coordinates: c }) })).sort((a, b) => b.a - a.a);
  return { type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: parts.filter(p => p.a > parts[0].a * .01 && d3.geoDistance(p.m, parts[0].m) < .35).map(p => p.c) } };
}
function viewOf(b) {
  const pad = W * .1, box = [[pad, H * (H > W ? .2 : .16)], [W - pad, H * (H > W ? .68 : .78)]], mid = [(box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2];
  let k, at;
  if (b.fit) {
    const shapes = b.fit.map(x => Array.isArray(x) ? { type: 'Feature', geometry: { type: 'Point', coordinates: x } } : mainland(country(x)));
    const pts = b.fit.every(Array.isArray), P = d3.geoMercator().fitExtent(box, pts ? { type: 'Feature', geometry: { type: 'MultiPoint', coordinates: b.fit } } : { type: 'FeatureCollection', features: shapes });
    k = Math.min(P.scale(), W * 40); at = P.invert(mid);
  } else if (b.at) { k = W / ((b.span || 40) * Math.PI / 180); at = b.at; } else return null;
  const [x, y] = XY(at); return { x, y, k, cy: mid[1] };
}
async function setup(st, secs, w, h) {
  await begin(st, secs, w, h);
  const topo = await (await fetch('lib/countries-50m.json')).json();
  feats = topojson.feature(topo, topo.objects.countries).features; byName = new Map(feats.map(f => [f.properties.name.toLowerCase(), f]));
  land = topojson.feature(topo, topo.objects.land); borders = topojson.mesh(topo, topo.objects.countries, (a, b) => a !== b);
  proj = d3.geoMercator(); path = d3.geoPath(proj, g); let last = null;
  for (const b of beats) {
    b.view = viewOf(b) || last; if (!b.view) throw new Error(`beat ${b.i + 1} needs "fit" (countries or points) or "at" with "span"`); last = b.view;
    const add = (kind, list) => (list || []).forEach((o, n) => items.push({ kind, ...o, b, t0: b.t0 + (b.i ? .5 : .05) + n * Math.min(.45, b.sec * .15) + (o.wait || 0) }));
    add('fill', b.fill); add('area', b.area); add('route', b.route); add('pin', b.pin);
  }
  for (const it of items) {
    const end = beats.find(b => b.i > it.b.i && b.clear); it.t1 = it.only ? it.b.t0 + it.b.sec : end ? end.t0 : Infinity; it.c = hue(it.color, it.kind === 'route' ? 'orange' : it.kind === 'fill' ? 'blue' : 'orange');
    if (it.kind === 'fill') { it.f = country(it.country); it.mid = it.from || d3.geoCentroid(mainland(it.f)); }
    if (it.kind === 'area') { if (!(it.points?.length > 2)) throw new Error(`area in beat ${it.b.i + 1} needs 3 or more points`); it.mid = [d3.mean(it.points, p => p[0]), d3.mean(it.points, p => p[1])]; }
    if (it.kind === 'route') {
      if (!(it.points?.length > 1)) throw new Error(`route in beat ${it.b.i + 1} needs 2 or more points`); it.line = [];
      const p = it.points; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b1 = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], arc = d3.geoInterpolate(b1, c);
        for (let s = 0; s < 24; s++) { const t = s / 24; it.line.push(p.length === 2 ? arc(t) : [0, 1].map(j => .5 * (2 * b1[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b1[j] + 4 * c[j] - d[j]) * t * t + (3 * b1[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } }
      it.line.push(p.at(-1)); it.dur = Math.max(.8, (it.sec || it.b.sec * .8 - (it.t0 - it.b.t0)));
    }
  }
}
function camera(t) {
  const b = beatAt(t), p = beats[b.i - 1], k = p ? ease(seg(t, b.t0, b.t0 + Math.min(1.5, b.sec * .55))) : 1, v = b.view, f = p ? p.view : v, push = u => 1 + .06 * u;
  const kf = f.k * push(1), kt = v.k * push(seg(t, b.t0, b.t0 + b.sec)); const scale = Math.exp(lerp(Math.log(p ? kf : kt), Math.log(kt), k));
  // pan in step with the zoom, so a big zoom never swings past its target
  const m = p && Math.abs(kt / kf - 1) > .05 ? clamp((1 / kf - 1 / scale) / (1 / kf - 1 / kt)) : k, x = lerp(f.x, v.x, m), y = lerp(f.y, v.y, m);
  proj.scale(scale).translate([W / 2 - x * scale, v.cy - y * scale]).clipExtent([[-60, -60], [W + 60, H + 60]]); return scale;
}
const trace = o => { g.beginPath(); path(o); };
function icon(kind, x, y, a, c) {
  g.save(); g.translate(x, y); const s = S * 1.25; g.scale(s, s); g.lineWidth = 5; g.strokeStyle = '#fff'; g.fillStyle = c; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 12;
  if (kind === 'plane') { g.rotate(a); g.beginPath(); for (const [px, py] of [[34, 0], [10, 7], [-6, 32], [-14, 32], [-7, 8], [-24, 8], [-32, 18], [-37, 18], [-32, 0], [-37, -18], [-32, -18], [-24, -8], [-7, -8], [-14, -32], [-6, -32], [10, -7]]) g.lineTo(px, py); g.closePath(); g.stroke(); g.fill(); }
  else if (kind === 'ship') { if (Math.cos(a) < 0) g.scale(-1, 1); g.beginPath(); for (const [px, py] of [[-38, 4], [40, 4], [28, 24], [-28, 24]]) g.lineTo(px, py); g.closePath(); g.stroke(); g.fill(); g.beginPath(); g.rect(-24, -14, 26, 18); g.rect(6, -8, 14, 12); g.stroke(); g.fillStyle = '#fff'; g.fill(); }
  else { g.beginPath(); g.arc(0, 0, 17, 0, 7); g.stroke(); g.fill(); }
  g.restore();
}
function shot(t) {
  t = Math.min(t, total - 1e-3); const scale = camera(t), T = theme, lw = clamp(Math.sqrt(scale / W) * 1.6, 1.2, 4) * S;
  g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = T.bg2; g.lineWidth = 2 * S; const step = scale > W * 6 ? 1 : scale > W * 1.6 ? 5 : 15; trace(d3.geoGraticule().step([step, step]).extent([[-180, -84], [180, 84.01]])()); g.stroke();
  g.save(); g.translate(0, 12 * S); g.fillStyle = 'rgba(0,0,0,.3)'; trace(land); g.fill(); g.restore();
  g.fillStyle = T.land; trace(land); g.fill();
  const on = items.filter(i => t >= i.t0 && t < i.t1 + .4), fade = i => 1 - seg(t, i.t1, i.t1 + .4);
  for (const it of on.filter(i => i.kind === 'fill' || i.kind === 'area')) {
    const k = ease(seg(t, it.t0, it.t0 + (it.sec || 1.1))), shape = it.kind === 'fill' ? it.f : { type: 'LineString', coordinates: [...it.points, it.points[0]] };
    g.save(); g.globalAlpha = fade(it) * (it.kind === 'area' ? .82 : 1);
    if (k < 1) { const [x, y] = proj(it.mid); trace(shape); const bb = path.bounds(shape), far = Math.max(...[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => Math.hypot(bb[a][0] - x, bb[b][1] - y))); g.beginPath(); g.arc(x, y, Math.max(1, Math.min(far, W * 3) * k), 0, 7); g.clip(); }
    trace(shape); g.fillStyle = it.c; g.fill(); if (it.kind === 'area') { g.globalAlpha = fade(it); g.strokeStyle = '#fff'; g.lineWidth = 5 * S; g.lineJoin = 'round'; g.stroke(); } g.restore();
  }
  if (story.borders !== false) { g.strokeStyle = T.line; g.globalAlpha = .55; g.lineWidth = lw; g.lineJoin = 'round'; trace(borders); g.stroke(); g.globalAlpha = 1; }
  for (const it of on.filter(i => i.kind === 'route')) {
    const k = ease(seg(t, it.t0, it.t0 + it.dur)), pts = it.line.map(p => proj(p)), n = (pts.length - 1) * k, i = Math.floor(n), end = i >= pts.length - 1 ? pts.at(-1) : [0, 1].map(j => lerp(pts[i][j], pts[i + 1][j], n - i));
    g.save(); g.globalAlpha = fade(it); g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let q = 0; q <= i; q++) g.lineTo(...pts[q]); g.lineTo(...end);
    g.strokeStyle = '#0a0d18'; g.lineWidth = 21 * S; g.stroke(); g.strokeStyle = it.c; g.lineWidth = 12 * S; if (it.dash) g.setLineDash([26 * S, 22 * S]); g.stroke(); g.setLineDash([]);
    const back = pts[Math.max(0, Math.min(i, pts.length - 2) - 1)]; it.tip = [it.icon || 'dot', ...end, Math.atan2(end[1] - back[1], end[0] - back[0]), it.c]; g.restore();
  }
  for (const it of on) {
    if (!it.label && it.kind !== 'pin' || it.kind === 'route' && !it.keepLabel && beatAt(t) !== it.b) continue; const late = it.kind === 'pin' ? 0 : .5, k = pop(seg(t, it.t0 + late, it.t0 + late + .35)); if (k <= 0) continue;
    let p = it.at || (it.kind === 'fill' ? d3.geoCentroid(mainland(it.f)) : it.mid); if (it.kind === 'route') p = it.line[Math.floor(it.line.length * (it.labelAt ?? .5))]; const [x, y] = proj(p); if (x < -40 || x > W + 40 || y < 0 || y > H) continue;
    g.save(); g.globalAlpha = fade(it); g.translate(x, y); g.scale(k, k); g.translate(-x, -y);
    if (it.kind === 'pin') { g.fillStyle = '#0a0d18'; g.beginPath(); g.arc(x, y, 19 * S, 0, 7); g.fill(); g.fillStyle = it.c; g.beginPath(); g.arc(x, y, 13 * S, 0, 7); g.fill(); }
    if (it.label) { const dy = it.kind === 'fill' || it.kind === 'area' ? 0 : (it.below ? 66 : -66) * S; chip(it.label, it.kind === 'route' ? x + 44 * S : x, it.kind === 'route' ? y : y + dy, { align: it.kind === 'route' ? 'left' : 'center', size: it.size || 42, fill: it.kind === 'pin' ? '#fff' : it.c, ink: it.kind === 'pin' || it.color === 'yellow' || it.color === 'white' ? '#14161f' : '#fff' }); }
    g.restore();
  }
  for (const it of on) if (it.tip && it.icon !== 'none') { g.save(); g.globalAlpha = fade(it); icon(...it.tip); g.restore(); }
  header(t); captions(t); return out.toDataURL('image/jpeg', .92);
}
window.shot = shot; window.setup = setup;
