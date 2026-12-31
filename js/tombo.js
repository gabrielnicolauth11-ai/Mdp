// Corpo arremessado: a parede segura o corpo inteiro (pé, meio e cabeça), não só o pé. Bateu, volta um pouco e escorrega pro chão.
const { sin, cos, atan2, hypot, min, max, PI, exp } = Math, COMP = 1.62;
/** Empurra o corpo deitado para fora de parede e balcão. k: 0 em pé, 1 deitado. Devolve o quanto teve que empurrar [x, z]. */
export function encosta(o, colide, k) {
  const x0 = o.x, z0 = o.z; for (let v = 0; v < 8; v++) { const xa = o.x, za = o.z; colide(o, .36);
    if (k > .12) for (const u of [.5, 1]) { const q = { x: o.x + sin(o.dh) * COMP * k * u, z: o.z + cos(o.dh) * COMP * k * u, y: o.y || 0 }, x = q.x, z = q.z; if (colide(q, .30)) { o.x += q.x - x; o.z += q.z - z; } }
    if (hypot(o.x - xa, o.z - za) < .004) break; }
  return [o.x - x0, o.z - z0];
}
/** Um quadro de quem está caído. o: { x, z, y, vx, vz, vy, h, m }. Devolve a força da batida na parede (0 se não bateu agora). */
export function cai(o, colide, dt) {
  const g = o.m.grupo; if (o.dh === undefined) { o.dh = hypot(o.vx, o.vz) > .3 ? atan2(o.vx, o.vz) : o.h + PI; o.deita = 0; } // cai de costas, com a cabeça pro lado que voou
  let forca = 0; const n = max(1, Math.ceil(hypot(o.vx, o.vz) * dt / .2)), d = dt / n;
  for (let i = 0; i < n; i++) { o.x += o.vx * d; o.z += o.vz * d; const [ex, ez] = encosta(o, colide, o.deita), e = hypot(ex, ez); if (e > .003) { const nx = ex / e, nz = ez / e, vn = o.vx * nx + o.vz * nz; if (vn < 0) { forca = max(forca, -vn); o.vx -= 1.3 * vn * nx; o.vz -= 1.3 * vn * nz; } } }
  const k = exp(-dt * 2.6); o.vx *= k; o.vz *= k; o.vy = (o.vy || 0) - 9 * dt; o.y = max(0, (o.y || 0) + o.vy * dt); o.deita += (1 - o.deita) * min(1, dt * 9); encosta(o, colide, o.deita);
  let dif = o.dh + PI - o.h; dif = atan2(sin(dif), cos(dif)); o.h += dif * min(1, dt * 12); g.rotation.order = 'YXZ'; g.rotation.set(-1.45 * o.deita, o.h, 0); g.position.set(o.x, o.y + .16 * o.deita, o.z); return forca;
}
/** Para onde deitar parado sem entrar em nada: testa os quatro lados. */
export function ladoLivre(o, colide) { let melhor = o.h + PI, menor = 1e9; for (const a of [PI, 0, PI / 2, -PI / 2]) { let s = 0; for (const u of [.5, 1]) { const q = { x: o.x + sin(o.h + a) * COMP * u, z: o.z + cos(o.h + a) * COMP * u, y: 0 }, x = q.x, z = q.z; colide(q, .3); s += hypot(q.x - x, q.z - z); } if (s < menor - .01) { menor = s; melhor = o.h + a; } } return melhor; }
