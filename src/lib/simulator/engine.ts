/**
 * F.Horn Self Storage — motor de cálculo do simulador.
 *
 * Módulo puro (sem banco e sem DOM), usado pelo site e pelo painel.
 * Medidas em centímetros; volumes em m³. O resultado é uma estimativa:
 * não faz o encaixe 3D completo dos objetos.
 */

export type Shape = 'retangular' | 'cilindrico' | 'irregular';

export interface Dims {
  shape: Shape;
  width: number | null;
  /** Altura. No formato cilíndrico, é a altura/comprimento do cilindro. */
  height: number | null;
  depth: number | null;
  diameter: number | null;
}

export interface SimComponent extends Dims {
  name: string;
  /** Quantidade da peça em UMA unidade do item. */
  quantity: number;
  /** Volume de armazenamento informado manualmente (m³). */
  storageVolume: number | null;
  stackable: boolean;
}

export interface SimItem extends Dims {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  guidance: string;
  icon: string;
  image: string | null;
  storageVolume: number | null;
  stackable: boolean;
  /** Não pode ser deitado nem tombado (ex.: geladeira). */
  keepUpright: boolean;
  canDisassemble: boolean;
  /** Sempre guardado em peças separadas (ex.: poltrona com puff). */
  separatePieces: boolean;
  /** Medidas desmontado (cm), usadas quando não há componentes. */
  disassembled: { width: number; height: number; depth: number } | null;
  components: SimComponent[];
}

export interface SimCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  image: string | null;
}

export interface SimBox {
  id: string;
  slug: string;
  name: string;
  /** Volume comercial (m³), só para exibição e ordenação. */
  volume: number;
  dimensionLabel: string;
  /** Medidas internas em cm. */
  width: number;
  height: number;
  depth: number;
  price: number | null;
  /** Altura útil informada pelo administrador (cm); null = altura − folga superior. */
  usableHeight: number | null;
  /** Vão da porta (cm); null = não informado, a verificação é ignorada. */
  doorWidth: number | null;
  doorHeight: number | null;
}

export interface SimSettings {
  /** Margem de segurança somada ao volume dos objetos (%). */
  marginPct: number;
  /** Aproveitamento interno do box (%). */
  utilizationPct: number;
  /** Parte do piso reservada para circulação (%). */
  circulationPct: number;
  /** Folga até o teto (cm). */
  topClearanceCm: number;
  /** Folga mínima exigida em cada medida do objeto (cm). */
  fitToleranceCm: number;
  /** Máximo de camadas de itens empilháveis. */
  maxLayers: number;
}

export const DEFAULT_SETTINGS: SimSettings = {
  marginPct: 30,
  utilizationPct: 95,
  circulationPct: 10,
  topClearanceCm: 10,
  fitToleranceCm: 2,
  maxLayers: 6,
};

export interface Catalog {
  categories: SimCategory[];
  items: SimItem[];
  boxes: SimBox[];
  settings: SimSettings;
}

/** Peça física a ser guardada, já com as regras de desmontagem aplicadas. */
export interface Piece {
  name: string;
  quantity: number;
  volume: number;
  dims: [number, number, number] | null; // largura, altura, profundidade
  stackable: boolean;
  keepUpright: boolean;
}

export type FailReason = 'dimensao' | 'porta' | 'volume' | 'piso';

export interface BoxEvaluation {
  box: SimBox;
  ok: boolean;
  reasons: { code: FailReason; pieces: string[] }[];
  capacity: number;
  floorAvailable: number;
  floorNeeded: number;
  doorChecked: boolean;
}

export interface Evaluation {
  volume: number;
  requiredVolume: number;
  boxes: BoxEvaluation[];
  recommended: SimBox | null;
  larger: SimBox | null;
  /** Peças que não cabem em nenhum box pelas medidas ou pela porta. */
  unfit: string[];
  /** Peças sem medidas completas: só o volume foi considerado. */
  unverified: string[];
}

const pos = (n: number | null | undefined): n is number => typeof n === 'number' && n > 0;

/** Volume geométrico em m³, ou null quando faltam medidas. */
export function geometricVolume(d: Dims): number | null {
  if (d.shape === 'cilindrico') {
    if (!pos(d.diameter) || !pos(d.height)) return null;
    return (Math.PI * (d.diameter / 2) ** 2 * d.height) / 1e6;
  }
  if (!pos(d.width) || !pos(d.height) || !pos(d.depth)) return null;
  return (d.width * d.height * d.depth) / 1e6;
}

/** Dimensões externas usadas no teste de encaixe. */
function outerDims(d: Dims): [number, number, number] | null {
  if (d.shape === 'cilindrico') {
    return pos(d.diameter) && pos(d.height) ? [d.diameter, d.height, d.diameter] : null;
  }
  return pos(d.width) && pos(d.height) && pos(d.depth) ? [d.width, d.height, d.depth] : null;
}

const storedVolume = (d: Dims & { storageVolume: number | null }): number =>
  d.storageVolume ?? geometricVolume(d) ?? 0;

/**
 * Converte um item em peças. Quando há componentes em uso, eles SUBSTITUEM
 * o item inteiro, para o volume nunca ser contado duas vezes.
 */
export function itemPieces(item: SimItem, quantity: number, disassembled = false): Piece[] {
  const usesParts = item.separatePieces || (disassembled && item.canDisassemble);

  if (usesParts && item.components.length > 0) {
    return item.components.map((c) => ({
      name: `${item.name} – ${c.name}`,
      quantity: quantity * c.quantity,
      volume: storedVolume(c),
      dims: outerDims(c),
      stackable: c.stackable,
      keepUpright: false,
    }));
  }

  if (usesParts && item.disassembled) {
    const { width, height, depth } = item.disassembled;
    return [{
      name: `${item.name} (desmontado)`,
      quantity,
      volume: (width * height * depth) / 1e6,
      dims: [width, height, depth],
      stackable: item.stackable,
      keepUpright: false,
    }];
  }

  return [{
    name: item.name,
    quantity,
    volume: storedVolume(item),
    dims: outerDims(item),
    stackable: item.stackable,
    keepUpright: item.keepUpright,
  }];
}

/** Volume de uma unidade do item, na forma escolhida. */
export function itemVolume(item: SimItem, disassembled = false): number {
  return piecesVolume(itemPieces(item, 1, disassembled));
}

export function piecesVolume(pieces: Piece[]): number {
  return pieces.reduce((sum, p) => sum + p.volume * p.quantity, 0);
}

export function usableHeight(box: SimBox, s: SimSettings): number {
  return Math.min(box.height, box.usableHeight ?? box.height - s.topClearanceCm);
}

interface Pose { a: number; b: number; h: number }

/** Posições possíveis da peça: base a × b e altura h. */
function poses(p: Piece): Pose[] {
  if (!p.dims) return [];
  const [w, h, d] = p.dims;
  const upright = { a: w, b: d, h };
  return p.keepUpright ? [upright] : [upright, { a: w, b: h, h: d }, { a: h, b: d, h: w }];
}

function validPoses(p: Piece, box: SimBox, s: SimSettings): Pose[] {
  const t = s.fitToleranceCm;
  const maxH = usableHeight(box, s);
  const [floorMin, floorMax] = [box.width, box.depth].sort((x, y) => x - y);
  return poses(p).filter(({ a, b, h }) =>
    h <= maxH && Math.min(a, b) + t <= floorMin && Math.max(a, b) + t <= floorMax);
}

function passesDoor(p: Piece, box: SimBox): boolean {
  if (!p.dims || (box.doorWidth === null && box.doorHeight === null)) return true;
  const dw = box.doorWidth ?? Infinity;
  const dh = box.doorHeight ?? Infinity;
  const [w, h, d] = p.dims;
  if (p.keepUpright) return Math.min(w, d) <= dw && h <= dh;
  // Entra reto, com a medida restante no sentido do comprimento.
  return [[w, h], [w, d], [h, d]].some(([a, b]) => (a <= dw && b <= dh) || (b <= dw && a <= dh));
}

function evaluateBox(pieces: Piece[], requiredVolume: number, box: SimBox, s: SimSettings): BoxEvaluation {
  const maxH = usableHeight(box, s);
  const freeFloor = (box.width * box.depth * (1 - s.circulationPct / 100)) / 1e4;
  const capacity = (freeFloor * maxH / 100) * (s.utilizationPct / 100);

  const noFit: string[] = [];
  const noDoor: string[] = [];
  let single = 0;       // piso dos itens não empilháveis
  let stacked = 0;      // piso dos empilháveis, dividido pelas camadas
  let largestBase = 0;  // a pilha ocupa no mínimo a maior base

  for (const p of pieces) {
    if (!p.dims) continue;
    if (!passesDoor(p, box)) noDoor.push(p.name);
    const valid = validPoses(p, box, s);
    if (valid.length === 0) {
      noFit.push(p.name);
      continue;
    }
    if (p.stackable) {
      const best = valid
        .map((o) => {
          const layers = Math.max(1, Math.min(s.maxLayers, Math.floor(maxH / o.h)));
          return { base: o.a * o.b, perUnit: (o.a * o.b) / layers };
        })
        .sort((x, y) => x.perUnit - y.perUnit)[0];
      stacked += best.perUnit * p.quantity;
      largestBase = Math.max(largestBase, best.base);
    } else {
      single += Math.min(...valid.map((o) => o.a * o.b)) * p.quantity;
    }
  }

  const floorNeeded = (single + Math.max(stacked, largestBase)) / 1e4;
  const reasons: BoxEvaluation['reasons'] = [];
  if (noFit.length) reasons.push({ code: 'dimensao', pieces: noFit });
  if (noDoor.length) reasons.push({ code: 'porta', pieces: noDoor });
  if (requiredVolume > capacity + 1e-9) reasons.push({ code: 'volume', pieces: [] });
  if (floorNeeded > freeFloor + 1e-9) reasons.push({ code: 'piso', pieces: [] });

  return {
    box,
    ok: reasons.length === 0,
    reasons,
    capacity,
    floorAvailable: freeFloor,
    floorNeeded,
    doorChecked: box.doorWidth !== null || box.doorHeight !== null,
  };
}

/** Avalia as peças em todos os boxes e recomenda o menor compatível. */
export function evaluate(pieces: Piece[], boxes: SimBox[], s: SimSettings): Evaluation {
  const volume = piecesVolume(pieces);
  const requiredVolume = volume * (1 + s.marginPct / 100);
  const evaluations = [...boxes]
    .sort((a, b) => a.volume - b.volume)
    .map((box) => evaluateBox(pieces, requiredVolume, box, s));

  const ok = pieces.length > 0 ? evaluations.filter((e) => e.ok) : [];
  const recommended = ok[0]?.box ?? null;
  const larger = recommended ? ok.find((e) => e.box.volume > recommended.volume)?.box ?? null : null;

  const blocked = (e: BoxEvaluation, name: string) =>
    e.reasons.some((r) => (r.code === 'dimensao' || r.code === 'porta') && r.pieces.includes(name));
  const unfit = evaluations.length === 0
    ? []
    : [...new Set(pieces.map((p) => p.name))].filter((name) => evaluations.every((e) => blocked(e, name)));

  return {
    volume,
    requiredVolume,
    boxes: evaluations,
    recommended,
    larger,
    unfit,
    unverified: [...new Set(pieces.filter((p) => !p.dims).map((p) => p.name))],
  };
}
