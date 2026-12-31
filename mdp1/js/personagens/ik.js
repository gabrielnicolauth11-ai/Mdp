// Braços e pernas que alcançam um ponto (guidão, volante, pedaleira, cintura): resolve os ângulos uma vez e guarda.
import { THREE, V } from './base.js';

const E1 = new THREE.Euler(), M1 = new THREE.Matrix4(), P1 = V(), UM = V(1, 1, 1);
const gira = (m, r) => m.multiply(M1.makeRotationFromEuler(E1.set(r[0], r[1], r[2])));
const anda = (m, p) => m.multiply(M1.makeTranslation(p.x, p.y, p.z));
/**
 * esq: Esqueleto; ossos: cadeia até o membro, ex. ['raiz','coluna']; pose: { osso: [x,y,z] } dos ossos da cadeia; altura e z da raiz.
 * membro: ['ombroE','cotoveloE']; ponta: Vector3 no espaço do último osso; alvo: Vector3 no espaço do grupo.
 * chute: [x,y,z do primeiro, x do segundo]. dobra: [min,max] do segundo. Devolve { [osso]: [x,y,z] }.
 */
export function alcanca(esq, { ossos, pose, altura, z = 0, membro, ponta, alvo, chute, dobra, zDobra = 0, firme = .004 }) {
  const base = new THREE.Matrix4().makeTranslation(0, altura, z); ossos.forEach((n, i) => { if (i) anda(base, esq.o[n].position); gira(base, pose[n] || [0, 0, 0]); }); anda(base, esq.o[membro[0]].position);
  const p2 = esq.o[membro[1]].position, m = new THREE.Matrix4(), q = [...chute];
  const custo = a => { m.copy(base); gira(m, [a[0], a[1], a[2]]); anda(m, p2); gira(m, [a[3], 0, zDobra]); P1.copy(ponta).applyMatrix4(m); let c = P1.distanceToSquared(alvo); for (let i = 0; i < 4; i++) c += firme * .02 * (a[i] - chute[i]) ** 2; return c + (a[3] < dobra[0] ? (dobra[0] - a[3]) ** 2 : a[3] > dobra[1] ? (a[3] - dobra[1]) ** 2 : 0); };
  let melhor = custo(q); for (let passo = .35, n = 0; passo > .002 && n < 400; n++) { let achou = false; for (let i = 0; i < 4; i++) for (const s of [1, -1]) { q[i] += s * passo; const c = custo(q); if (c < melhor) { melhor = c; achou = true; break; } q[i] -= s * passo; } if (!achou) passo *= .5; }
  return { [membro[0]]: [q[0], q[1], q[2]], [membro[1]]: [q[3], 0, zDobra], erro: Math.sqrt(melhor) };
}
