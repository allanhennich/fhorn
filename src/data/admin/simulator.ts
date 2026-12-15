/**
 * F.Horn Self Storage — Gestão do Simulador (tabelas sim_*).
 *
 * Categorias, itens, componentes, configurações de cálculo e regras por box.
 * Os boxes continuam em admin_boxes; aqui só ficam as regras do simulador.
 */

import { randomUUID } from 'node:crypto';
import type { PoolConnection } from 'mysql2/promise';
import { query, getPool } from './db.js';
import { generateSlug, listBoxes } from './boxes.js';
import { ValidationError } from './inventory.js';
import { DEFAULT_SETTINGS } from '../../lib/simulator/engine';
import type {
  Catalog, Dims, Shape, SimBox, SimComponent, SimItem, SimSettings,
} from '../../lib/simulator/engine';
import { isIcon } from '../../lib/simulator/icons';

export interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  imageId: string | null;
  sortOrder: number;
  active: boolean;
  itemCount: number;
}

export interface AdminItem extends Omit<SimItem, 'image'> {
  slug: string;
  imageId: string | null;
  active: boolean;
  sortOrder: number;
}

export interface BoxRule extends SimBox {
  active: boolean;
  recommend: boolean;
  inventoryTotal: number;
  inventoryAvailable: number;
}

const MAX_CM = 2000;
const MAX_M3 = 200;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export const mediaUrl = (id: string | null) => (id ? `/api/simulator/media/${id}` : null);

// ── Validação ────────────────────────────────────────────────────────────

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const flag = (v: unknown) => v === true;

/** Número positivo opcional: vazio vira null; inválido, zero ou negativo é recusado. */
function positive(v: unknown, label: string, max: number, decimals = 2): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.trim().replace(',', '.')) : NaN;
  const rounded = Number.isFinite(n) ? Number(n.toFixed(decimals)) : NaN;
  if (!(rounded > 0) || rounded > max) {
    throw new ValidationError(`${label}: informe um valor maior que zero e até ${max}.`);
  }
  return rounded;
}

function parseShape(v: unknown): Shape {
  if (v === 'retangular' || v === 'cilindrico' || v === 'irregular') return v;
  throw new ValidationError('Formato inválido.');
}

function parseDims(data: any, label: string): Dims & { storageVolume: number | null } {
  const shape = parseShape(data?.shape);
  const cyl = shape === 'cilindrico';
  const dims = {
    shape,
    width: cyl ? null : positive(data.width, `${label} – largura`, MAX_CM),
    height: positive(data.height, `${label} – altura`, MAX_CM),
    depth: cyl ? null : positive(data.depth, `${label} – profundidade`, MAX_CM),
    diameter: cyl ? positive(data.diameter, `${label} – diâmetro`, MAX_CM) : null,
    storageVolume: positive(data.storageVolume, `${label} – volume personalizado`, MAX_M3, 4),
  };
  if (cyl) {
    if (!dims.diameter || !dims.height) throw new ValidationError(`${label}: informe o diâmetro e a altura.`);
    return dims;
  }
  const filled = [dims.width, dims.height, dims.depth].filter((n) => n !== null).length;
  const onlyVolume = shape === 'irregular' && filled === 0 && dims.storageVolume !== null;
  if (filled !== 3 && !onlyVolume) {
    throw new ValidationError(shape === 'irregular'
      ? `${label}: informe as três medidas ou, sem nenhuma delas, o volume personalizado.`
      : `${label}: informe largura, altura e profundidade.`);
  }
  return dims;
}

const parseIcon = (v: unknown) => (typeof v === 'string' && isIcon(v) ? v : '');

async function parseImageId(v: unknown): Promise<string | null> {
  if (!v) return null;
  const [rows] = await query<any[]>('SELECT id FROM sim_media WHERE id = ?', [String(v)]);
  if (rows.length === 0) throw new ValidationError('Imagem não encontrada. Envie novamente.');
  return rows[0].id;
}

// ── Utilidades ───────────────────────────────────────────────────────────

async function transaction<T>(fn: (c: PoolConnection) => Promise<T>): Promise<T> {
  const c = await getPool().getConnection();
  try {
    await c.beginTransaction();
    const result = await fn(c);
    await c.commit();
    return result;
  } catch (err) {
    await c.rollback();
    throw err;
  } finally {
    c.release();
  }
}

async function uniqueSlug(table: 'sim_categories' | 'sim_items', name: string): Promise<string> {
  const base = generateSlug(name).slice(0, 100) || 'registro';
  const [rows] = await query<any[]>(`SELECT slug FROM ${table} WHERE slug = ? OR slug LIKE ?`, [base, `${base}-%`]);
  const used = new Set(rows.map((r) => r.slug));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

async function nextOrder(sql: string, params: any[] = []): Promise<number> {
  const [rows] = await query<any[]>(sql, params);
  return Number(rows[0]?.n ?? 0);
}

/** Apaga a imagem antiga quando nenhum registro a utiliza mais. */
async function dropUnusedMedia(id: string | null, current: string | null = null): Promise<void> {
  if (!id || id === current) return;
  await query(
    `DELETE FROM sim_media WHERE id = ?
       AND NOT EXISTS (SELECT 1 FROM sim_items WHERE image_id = ?)
       AND NOT EXISTS (SELECT 1 FROM sim_categories WHERE image_id = ?)`,
    [id, id, id],
  );
}

/** Grava a nova ordem. `ids` precisa conter exatamente os registros do grupo. */
async function saveOrder(table: 'sim_categories' | 'sim_items', ids: string[], existing: string[]): Promise<void> {
  if (ids.length !== existing.length || new Set(ids).size !== ids.length || !ids.every((id) => existing.includes(id))) {
    throw new ValidationError('A lista mudou. Recarregue a página e tente novamente.', 409);
  }
  await transaction(async (c) => {
    for (const [i, id] of ids.entries()) {
      await c.execute(`UPDATE ${table} SET sort_order = ? WHERE id = ?`, [i, id]);
    }
  });
}

const parseIds = (v: unknown): string[] => {
  if (!Array.isArray(v) || !v.every((id) => typeof id === 'string')) throw new ValidationError('Ordem inválida.');
  return v;
};

// ── Categorias ───────────────────────────────────────────────────────────

export async function listSimCategories(): Promise<AdminCategory[]> {
  const [rows] = await query<any[]>(
    `SELECT c.*, (SELECT COUNT(*) FROM sim_items i WHERE i.category_id = c.id) AS item_count
       FROM sim_categories c ORDER BY c.sort_order, c.name`,
  );
  return rows.map((r) => ({
    id: r.id, slug: r.slug, name: r.name, description: r.description, icon: r.icon,
    imageId: r.image_id, sortOrder: r.sort_order, active: Boolean(r.active), itemCount: Number(r.item_count),
  }));
}

export async function saveSimCategory(id: string | null, data: any): Promise<string | null> {
  const name = text(data?.name, 80);
  if (!name) throw new ValidationError('Informe o nome da categoria.');
  const [same] = await query<any[]>('SELECT id FROM sim_categories WHERE name = ? AND id <> ?', [name, id ?? '']);
  if (same.length) throw new ValidationError(`Já existe a categoria "${name}".`, 409);
  const imageId = await parseImageId(data.imageId);
  const values = [name, text(data.description, 500), parseIcon(data.icon), imageId, flag(data.active)];

  if (id) {
    const [old] = await query<any[]>('SELECT image_id FROM sim_categories WHERE id = ?', [id]);
    if (!old.length) return null;
    await query('UPDATE sim_categories SET name=?, description=?, icon=?, image_id=?, active=? WHERE id=?', [...values, id]);
    await dropUnusedMedia(old[0].image_id, imageId);
    return id;
  }
  const newId = randomUUID();
  const slug = await uniqueSlug('sim_categories', name);
  const order = await nextOrder('SELECT COALESCE(MAX(sort_order) + 1, 0) AS n FROM sim_categories');
  await query(
    'INSERT INTO sim_categories (name, description, icon, image_id, active, id, slug, sort_order) VALUES (?,?,?,?,?,?,?,?)',
    [...values, newId, slug, order],
  );
  return newId;
}

export async function deleteSimCategory(id: string): Promise<boolean> {
  const [rows] = await query<any[]>(
    'SELECT image_id, (SELECT COUNT(*) FROM sim_items WHERE category_id = ?) AS n FROM sim_categories WHERE id = ?', [id, id]);
  if (!rows.length) return false;
  if (Number(rows[0].n) > 0) {
    throw new ValidationError(`Esta categoria tem ${rows[0].n} item(ns). Mova ou exclua os itens antes, ou apenas desative a categoria.`, 409);
  }
  await query('DELETE FROM sim_categories WHERE id = ?', [id]);
  await dropUnusedMedia(rows[0].image_id);
  return true;
}

export async function reorderSimCategories(data: any): Promise<void> {
  const [rows] = await query<any[]>('SELECT id FROM sim_categories');
  await saveOrder('sim_categories', parseIds(data?.ids), rows.map((r) => r.id));
}

export async function setSimActive(table: 'sim_categories' | 'sim_items', id: string, active: unknown): Promise<boolean> {
  if (typeof active !== 'boolean') throw new ValidationError('Status inválido.');
  const [rows] = await query<any[]>(`SELECT id FROM ${table} WHERE id = ?`, [id]);
  if (!rows.length) return false;
  await query(`UPDATE ${table} SET active = ? WHERE id = ?`, [active, id]);
  return true;
}

// ── Itens ────────────────────────────────────────────────────────────────

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

const rowDims = (r: any) => ({
  shape: r.shape as Shape,
  width: num(r.width_cm), height: num(r.height_cm), depth: num(r.depth_cm),
  diameter: num(r.diameter_cm), storageVolume: num(r.storage_volume_m3),
});

export async function listSimItems(id?: string): Promise<AdminItem[]> {
  const [rows] = await query<any[]>(
    `SELECT i.* FROM sim_items i JOIN sim_categories c ON c.id = i.category_id
      ${id ? 'WHERE i.id = ?' : ''} ORDER BY c.sort_order, c.name, i.sort_order, i.name`, id ? [id] : []);
  const [parts] = await query<any[]>(
    `SELECT * FROM sim_item_components ${id ? 'WHERE item_id = ?' : ''} ORDER BY item_id, sort_order`, id ? [id] : []);

  const byItem = new Map<string, SimComponent[]>();
  for (const p of parts) {
    const list = byItem.get(p.item_id) ?? [];
    list.push({ name: p.name, quantity: p.quantity, stackable: Boolean(p.stackable), ...rowDims(p) });
    byItem.set(p.item_id, list);
  }

  return rows.map((r) => ({
    id: r.id, slug: r.slug, name: r.name, categoryId: r.category_id,
    description: r.description, guidance: r.guidance ?? '', icon: r.icon, imageId: r.image_id,
    ...rowDims(r),
    stackable: Boolean(r.stackable),
    keepUpright: Boolean(r.keep_upright),
    canDisassemble: Boolean(r.can_disassemble),
    separatePieces: Boolean(r.separate_pieces),
    disassembled: r.dis_width_cm !== null && r.dis_height_cm !== null && r.dis_depth_cm !== null
      ? { width: Number(r.dis_width_cm), height: Number(r.dis_height_cm), depth: Number(r.dis_depth_cm) }
      : null,
    components: byItem.get(r.id) ?? [],
    active: Boolean(r.active),
    sortOrder: r.sort_order,
  }));
}

async function parseItem(data: any) {
  const name = text(data?.name, 120);
  if (!name) throw new ValidationError('Informe o nome do item.');
  const [cat] = await query<any[]>('SELECT id FROM sim_categories WHERE id = ?', [String(data.categoryId ?? '')]);
  if (!cat.length) throw new ValidationError('Selecione uma categoria.');

  const rawParts = data.components ?? [];
  if (!Array.isArray(rawParts) || rawParts.length > 30) throw new ValidationError('Lista de componentes inválida (máximo de 30).');
  const components: SimComponent[] = rawParts.map((c: any, i: number) => {
    const label = text(c?.name, 120);
    if (!label) throw new ValidationError(`Componente ${i + 1}: informe o nome.`);
    const quantity = Number(c.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new ValidationError(`${label}: a quantidade deve ser um número inteiro de 1 a 99.`);
    }
    return { name: label, quantity, stackable: flag(c.stackable), ...parseDims(c, label) };
  });

  const separatePieces = flag(data.separatePieces);
  const canDisassemble = !separatePieces && flag(data.canDisassemble);
  if (separatePieces && !components.length) throw new ValidationError('Cadastre ao menos um componente para o item em peças separadas.');
  if (components.length && !separatePieces && !canDisassemble) {
    throw new ValidationError('Para usar componentes, marque o item como desmontável ou em peças separadas.');
  }

  const dims = separatePieces
    ? { shape: 'retangular' as Shape, width: null, height: null, depth: null, diameter: null, storageVolume: null }
    : parseDims(data, name);

  let dis: (number | null)[] = [null, null, null];
  if (canDisassemble) {
    dis = [
      positive(data.disassembled?.width, 'Desmontado – largura', MAX_CM),
      positive(data.disassembled?.height, 'Desmontado – altura', MAX_CM),
      positive(data.disassembled?.depth, 'Desmontado – profundidade', MAX_CM),
    ];
    const filled = dis.filter((n) => n !== null).length;
    if (filled !== 0 && filled !== 3) throw new ValidationError('Informe as três medidas do item desmontado.');
    if (filled === 0 && !components.length) {
      throw new ValidationError('Item desmontável: informe as medidas desmontado ou cadastre os componentes.');
    }
  }

  const imageId = await parseImageId(data.imageId);
  const columns: Record<string, any> = {
    name,
    category_id: cat[0].id,
    description: text(data.description, 500),
    guidance: text(data.guidance, 2000) || null,
    icon: parseIcon(data.icon),
    image_id: imageId,
    shape: dims.shape,
    width_cm: dims.width, height_cm: dims.height, depth_cm: dims.depth,
    diameter_cm: dims.diameter, storage_volume_m3: dims.storageVolume,
    stackable: flag(data.stackable),
    keep_upright: flag(data.keepUpright),
    can_disassemble: canDisassemble,
    separate_pieces: separatePieces,
    dis_width_cm: dis[0], dis_height_cm: dis[1], dis_depth_cm: dis[2],
    active: flag(data.active),
  };
  return { columns, components, imageId };
}

async function insertRow(c: PoolConnection, table: string, row: Record<string, any>) {
  const keys = Object.keys(row);
  await c.execute(`INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, Object.values(row));
}

async function writeComponents(c: PoolConnection, itemId: string, components: SimComponent[]) {
  await c.execute('DELETE FROM sim_item_components WHERE item_id = ?', [itemId]);
  for (const [i, p] of components.entries()) {
    await insertRow(c, 'sim_item_components', {
      id: randomUUID(), item_id: itemId, name: p.name, quantity: p.quantity, shape: p.shape,
      width_cm: p.width, height_cm: p.height, depth_cm: p.depth, diameter_cm: p.diameter,
      storage_volume_m3: p.storageVolume, stackable: p.stackable, sort_order: i,
    });
  }
}

const nextItemOrder = (categoryId: string) =>
  nextOrder('SELECT COALESCE(MAX(sort_order) + 1, 0) AS n FROM sim_items WHERE category_id = ?', [categoryId]);

export async function saveSimItem(id: string | null, data: any): Promise<string | null> {
  const { columns, components, imageId } = await parseItem(data);

  if (id) {
    const [old] = await query<any[]>('SELECT image_id, category_id FROM sim_items WHERE id = ?', [id]);
    if (!old.length) return null;
    // Ao trocar de categoria, o item vai para o fim da nova lista.
    if (old[0].category_id !== columns.category_id) columns.sort_order = await nextItemOrder(columns.category_id);
    await transaction(async (c) => {
      await c.execute(
        `UPDATE sim_items SET ${Object.keys(columns).map((k) => `${k} = ?`).join(', ')} WHERE id = ?`,
        [...Object.values(columns), id]);
      await writeComponents(c, id, components);
    });
    await dropUnusedMedia(old[0].image_id, imageId);
    return id;
  }

  const newId = randomUUID();
  const slug = await uniqueSlug('sim_items', columns.name);
  const sort_order = await nextItemOrder(columns.category_id);
  await transaction(async (c) => {
    await insertRow(c, 'sim_items', { id: newId, slug, sort_order, ...columns });
    await writeComponents(c, newId, components);
  });
  return newId;
}

/** Duplica o item como inativo, para ser revisado antes de aparecer no site. */
export async function duplicateSimItem(id: string): Promise<string | null> {
  const [item] = await listSimItems(id);
  if (!item) return null;
  return saveSimItem(null, { ...item, name: `${item.name.slice(0, 112)} (cópia)`, active: false });
}

export async function deleteSimItem(id: string): Promise<boolean> {
  const [rows] = await query<any[]>('SELECT image_id FROM sim_items WHERE id = ?', [id]);
  if (!rows.length) return false;
  await query('DELETE FROM sim_items WHERE id = ?', [id]);
  await dropUnusedMedia(rows[0].image_id);
  return true;
}

export async function reorderSimItems(data: any): Promise<void> {
  const [rows] = await query<any[]>('SELECT id FROM sim_items WHERE category_id = ?', [String(data?.categoryId ?? '')]);
  await saveOrder('sim_items', parseIds(data?.ids), rows.map((r) => r.id));
}

// ── Configurações de cálculo ─────────────────────────────────────────────

const SETTING_LIMITS: Record<keyof SimSettings, { label: string; min: number; max: number; integer?: boolean }> = {
  marginPct: { label: 'Margem de segurança', min: 0, max: 200 },
  utilizationPct: { label: 'Aproveitamento interno', min: 10, max: 100 },
  circulationPct: { label: 'Espaço de circulação', min: 0, max: 80 },
  topClearanceCm: { label: 'Folga até o teto', min: 0, max: 100 },
  fitToleranceCm: { label: 'Folga de encaixe', min: 0, max: 50 },
  maxLayers: { label: 'Camadas de empilhamento', min: 1, max: 20, integer: true },
};
const SETTING_KEYS = Object.keys(SETTING_LIMITS) as (keyof SimSettings)[];

export async function getSimSettings(): Promise<SimSettings> {
  const [rows] = await query<any[]>('SELECT setting_key, setting_value FROM sim_settings');
  const settings = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if (SETTING_KEYS.includes(r.setting_key)) settings[r.setting_key as keyof SimSettings] = Number(r.setting_value);
  }
  return settings;
}

export async function saveSimSettings(data: any): Promise<void> {
  const values = SETTING_KEYS.map((key) => {
    const { label, min, max, integer } = SETTING_LIMITS[key];
    const raw = data?.[key];
    const n = typeof raw === 'number' ? raw : NaN;
    if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
      throw new ValidationError(`${label}: informe um ${integer ? 'número inteiro' : 'valor'} de ${min} a ${max}.`);
    }
    return [key, n] as const;
  });
  await transaction(async (c) => {
    for (const [key, n] of values) {
      await c.execute(
        'INSERT INTO sim_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)',
        [key, n]);
    }
  });
}

// ── Recomendação de boxes ────────────────────────────────────────────────

export async function listBoxRules(withInventory = false): Promise<BoxRule[]> {
  const boxes = await listBoxes();
  const [rules] = await query<any[]>('SELECT * FROM sim_box_rules');
  const byBox = new Map(rules.map((r) => [r.box_id, r]));

  const stock = new Map<string, { total: number; available: number }>();
  if (withInventory) {
    const [rows] = await query<any[]>(
      "SELECT category, COUNT(*) AS total, SUM(status = 'disponivel') AS available FROM box_units GROUP BY category");
    for (const r of rows) stock.set(String(r.category).toLowerCase(), { total: Number(r.total), available: Number(r.available) });
  }

  return boxes.map((b) => {
    const r = byBox.get(b.id);
    const s = stock.get(b.name.toLowerCase());
    const cm = (m: number) => Number((m * 100).toFixed(2));
    return {
      id: b.id, slug: b.slug, name: b.name, volume: b.volume, dimensionLabel: b.dimensionLabel,
      width: cm(b.dimensions.width), height: cm(b.dimensions.height), depth: cm(b.dimensions.depth),
      // Mesma regra de preço dos cartões de box do site.
      price: b.price != null && b.pricePromotional != null && b.pricePromotional < b.price ? b.pricePromotional : b.price,
      usableHeight: num(r?.usable_height_cm),
      doorWidth: num(r?.door_width_cm),
      doorHeight: num(r?.door_height_cm),
      active: b.active,
      recommend: r ? Boolean(r.recommend) : true,
      inventoryTotal: s?.total ?? 0,
      inventoryAvailable: s?.available ?? 0,
    };
  });
}

export async function saveBoxRule(id: string, data: any): Promise<boolean> {
  const box = (await listBoxes()).find((b) => b.id === id);
  if (!box) return false;
  const usable = positive(data?.usableHeight, 'Altura útil', MAX_CM);
  if (usable !== null && usable > box.dimensions.height * 100 + 0.01) {
    throw new ValidationError(`Altura útil: não pode passar da altura do box (${(box.dimensions.height * 100).toFixed(0)} cm).`);
  }
  await query(
    `INSERT INTO sim_box_rules (box_id, recommend, usable_height_cm, door_width_cm, door_height_cm) VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE recommend = VALUES(recommend), usable_height_cm = VALUES(usable_height_cm),
       door_width_cm = VALUES(door_width_cm), door_height_cm = VALUES(door_height_cm)`,
    [id, flag(data.recommend), usable,
      positive(data.doorWidth, 'Largura da porta', MAX_CM), positive(data.doorHeight, 'Altura da porta', MAX_CM)]);
  return true;
}

// ── Imagens ──────────────────────────────────────────────────────────────

/** Identifica o tipo pelo conteúdo do arquivo, e não pelo nome ou tipo declarado. */
function detectMime(b: Buffer): string | null {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export async function saveMedia(file: unknown): Promise<string> {
  if (!(file instanceof File) || file.size === 0) throw new ValidationError('Nenhuma imagem enviada.');
  if (file.size > MAX_IMAGE_BYTES) throw new ValidationError('A imagem deve ter no máximo 2 MB.');
  const data = Buffer.from(await file.arrayBuffer());
  const mime = detectMime(data);
  if (!mime) throw new ValidationError('Envie uma imagem PNG, JPG ou WebP.');
  const id = randomUUID();
  await query('INSERT INTO sim_media (id, mime, data) VALUES (?, ?, ?)', [id, mime, data]);
  return id;
}

export async function getMedia(id: string): Promise<{ mime: string; data: Buffer } | null> {
  const [rows] = await query<any[]>('SELECT mime, data FROM sim_media WHERE id = ?', [id]);
  return rows[0] ?? null;
}

// ── Catálogo público ─────────────────────────────────────────────────────

/** Só o necessário para o simulador: registros ativos, sem dados internos. */
export async function getPublicCatalog(): Promise<Catalog> {
  const [categories, items, boxes, settings] = await Promise.all([
    listSimCategories(), listSimItems(), listBoxRules(), getSimSettings(),
  ]);
  const slugs = new Map(categories.filter((c) => c.active).map((c) => [c.id, c.slug]));
  const visible: SimItem[] = items
    .filter((i) => i.active && slugs.has(i.categoryId))
    .map(({ slug, imageId, active, sortOrder, ...i }) => ({
      ...i, id: slug, categoryId: slugs.get(i.categoryId)!, image: mediaUrl(imageId),
    }));
  const used = new Set(visible.map((i) => i.categoryId));

  return {
    categories: categories
      .filter((c) => used.has(c.slug))
      .map((c) => ({ id: c.slug, name: c.name, description: c.description, icon: c.icon, image: mediaUrl(c.imageId) })),
    items: visible,
    boxes: boxes
      .filter((b) => b.active && b.recommend)
      .map(({ active, recommend, inventoryTotal, inventoryAvailable, ...b }) => ({ ...b, id: b.slug })),
    settings,
  };
}
