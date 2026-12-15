// Rodar com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, evaluate, geometricVolume, itemPieces, itemVolume } from '../src/lib/simulator/engine.ts';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);
const dims = (width, height, depth) => ({ shape: 'retangular', width, height, depth, diameter: null, storageVolume: null });
const item = (over = {}) => ({
  id: 'x', name: 'Item', categoryId: 'c', description: '', guidance: '', icon: '', image: null,
  ...dims(100, 50, 40), stackable: false, keepUpright: false, canDisassemble: false, separatePieces: false,
  disassembled: null, components: [], ...over,
});
const part = (name, quantity, d, over = {}) => ({ name, quantity, stackable: false, ...d, ...over });
const box = (slug, volume, width, height, depth, over = {}) => ({
  id: slug, slug, name: slug, volume, dimensionLabel: '', width, height, depth,
  price: null, usableHeight: null, doorWidth: null, doorHeight: null, ...over,
});
// Configuração neutra: isola a regra testada.
const neutral = { marginPct: 0, utilizationPct: 100, circulationPct: 0, topClearanceCm: 0, fitToleranceCm: 0, maxLayers: 20 };
const small = box('p', 4, 100, 200, 200);
const large = box('g', 12, 200, 200, 300);
const run = (pieces, boxes = [small, large], s = neutral) => evaluate(pieces, boxes, s);
const codes = (r, slug) => r.boxes.find((b) => b.box.slug === slug).reasons.map((x) => x.code);

test('volume: retangular, cilíndrico, irregular e personalizado', () => {
  near(geometricVolume(dims(100, 50, 40)), 0.2);
  near(geometricVolume({ shape: 'cilindrico', width: null, height: 200, depth: null, diameter: 20 }), Math.PI * 100 * 200 / 1e6);
  near(itemVolume(item({ shape: 'irregular', width: null, height: null, depth: null, storageVolume: 0.75 })), 0.75);
  near(itemVolume(item({ storageVolume: 0.3 })), 0.3);
});

test('quantidade multiplica o volume', () => near(run(itemPieces(item(), 3)).volume, 0.6));

test('desmontado por medidas próprias', () => {
  const it = item({ canDisassemble: true, disassembled: { width: 100, height: 10, depth: 40 } });
  near(itemVolume(it, false), 0.2);
  near(itemVolume(it, true), 0.04);
});

test('componentes substituem o item, sem somar o volume duas vezes', () => {
  const it = item({
    ...dims(200, 45, 140), canDisassemble: true, disassembled: { width: 1, height: 1, depth: 1 },
    components: [part('Colchão', 1, dims(188, 25, 138)), part('Ripa', 4, dims(140, 2, 10))],
  });
  near(itemVolume(it, false), 1.26);
  near(itemVolume(it, true), 0.6486 + 4 * 0.0028);
  assert.equal(itemPieces(it, 2, true)[1].quantity, 8);
});

test('peças separadas sempre usam os componentes', () => {
  const it = item({ separatePieces: true, width: null, height: null, depth: null, components: [part('Poltrona', 1, dims(80, 90, 80)), part('Puff', 1, dims(50, 40, 50))] });
  near(itemVolume(it), 0.576 + 0.1);
});

test('item que não desmonta ignora o pedido de desmontagem', () => near(itemVolume(item(), true), 0.2));

test('volume suficiente não basta: medida incompatível recusa o box', () => {
  const r = run(itemPieces(item(dims(250, 10, 10)), 1));
  assert.deepEqual(codes(r, 'p'), ['dimensao']);
  assert.equal(r.recommended.slug, 'g');
});

test('objeto incompatível com todos os boxes não recebe recomendação', () => {
  const r = run(itemPieces(item({ name: 'Mastro', ...dims(400, 10, 10) }), 1));
  assert.equal(r.recommended, null);
  assert.deepEqual(r.unfit, ['Mastro']);
});

test('manter em pé impede deitar o objeto', () => {
  const low = box('baixo', 4, 200, 140, 200);
  assert.equal(run(itemPieces(item(dims(65, 170, 65)), 1), [low]).recommended.slug, 'baixo');
  assert.deepEqual(codes(run(itemPieces(item({ ...dims(65, 170, 65), keepUpright: true }), 1), [low]), 'baixo'), ['dimensao']);
});

test('porta: recusa quando nenhuma face passa e é ignorada quando não informada', () => {
  const it = itemPieces(item(dims(90, 90, 90)), 1);
  assert.deepEqual(codes(run(it, [{ ...large, doorWidth: 80, doorHeight: 190 }]), 'g'), ['porta']);
  assert.equal(run(it, [large]).recommended.slug, 'g');
  // 200 × 90 × 70 entra de comprido por uma porta de 80 × 190
  assert.equal(run(itemPieces(item(dims(200, 90, 70)), 1), [{ ...large, doorWidth: 80, doorHeight: 190 }]).recommended.slug, 'g');
});

test('empilhamento reduz o piso necessário e respeita o limite de camadas', () => {
  const cubes = (stackable) => itemPieces(item({ ...dims(50, 50, 50), stackable }), 16);
  // Box P: piso de 2 m² e altura de 2 m. 16 cubos de 0,25 m²: 4 m² sem empilhar, 1 m² em 4 camadas.
  assert.deepEqual(codes(run(cubes(false), [small]), 'p'), ['piso']);
  near(run(cubes(true), [small]).boxes[0].floorNeeded, 1);
  near(run(cubes(true), [small], { ...neutral, maxLayers: 2 }).boxes[0].floorNeeded, 2);
});

test('margem, aproveitamento, circulação e altura útil entram na capacidade', () => {
  const p = itemPieces(item(dims(100, 100, 100)), 1);
  near(run(p, [large], { ...neutral, marginPct: 30 }).requiredVolume, 1.3);
  near(run(p, [large], { ...neutral, utilizationPct: 50 }).boxes[0].capacity, 6);
  near(run(p, [large], { ...neutral, circulationPct: 25 }).boxes[0].capacity, 9);
  near(run(p, [large], { ...neutral, topClearanceCm: 20 }).boxes[0].capacity, 10.8);
  near(run(p, [{ ...large, usableHeight: 150 }], neutral).boxes[0].capacity, 9);
});

test('recomenda o menor compatível e a próxima opção maior', () => {
  const r = run(itemPieces(item(), 1), [large, small]);
  assert.equal(r.recommended.slug, 'p');
  assert.equal(r.larger.slug, 'g');
  assert.equal(run(itemPieces(item(dims(250, 10, 10)), 1)).larger, null);
});

test('sem objetos ou sem boxes não há recomendação', () => {
  assert.equal(run([]).recommended, null);
  assert.equal(run(itemPieces(item(), 1), []).recommended, null);
});

test('item só com volume é sinalizado como não verificado', () => {
  const r = run(itemPieces(item({ name: 'Escultura', shape: 'irregular', width: null, height: null, depth: null, storageVolume: 1 }), 1));
  assert.deepEqual(r.unverified, ['Escultura']);
  assert.equal(r.recommended.slug, 'p');
});

test('padrões mantêm a margem de 30% já usada no site', () => assert.equal(DEFAULT_SETTINGS.marginPct, 30));
