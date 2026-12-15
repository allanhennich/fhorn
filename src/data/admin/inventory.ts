/**
 * F.Horn Self Storage — Inventário físico de boxes (tabela box_units).
 *
 * Criação, edição e exclusão de unidades. A estrutura da tabela é a mesma
 * de produção; este módulo não altera o banco além das próprias linhas.
 * Volume e área são calculados a partir das medidas:
 *   volume = largura × altura × profundidade
 *   área   = largura × profundidade
 */

import { randomUUID } from 'node:crypto';
import { query } from './db.js';

export const FLOORS = [
  { value: 'terreo', label: 'Térreo' },
  { value: '1andar', label: '1º Andar' },
  { value: 'subsolo1', label: 'Subsolo 1' },
  { value: 'subsolo2', label: 'Subsolo 2' },
] as const;

export const SIDES = ['Direito', 'Esquerdo'] as const;

export const STATUSES = [
  { value: 'disponivel', label: 'Disponível' },
  { value: 'locado', label: 'Locado' },
  { value: 'reservado', label: 'Reservado' },
  { value: 'manutencao', label: 'Manutenção' },
  { value: 'uso_interno', label: 'Uso interno' },
  { value: 'nao_locar', label: 'Não locar' },
] as const;

export interface UnitInput {
  box_number: string;
  floor: string;
  side: string;
  width: number;
  height: number;
  depth: number;
  category: string;
  status: string;
  tenant_name: string;
  tenant_phone: string;
  tenant_email: string;
  tenant_notes: string;
}

export class ValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function str(v: unknown, max: number): string {
  return String(v ?? '').trim().slice(0, max);
}

function measure(v: unknown, label: string): number {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0 || n > 100) {
    throw new ValidationError(`${label} inválida. Informe um valor em metros, maior que zero.`);
  }
  return Math.round(n * 1000) / 1000;
}

/** Valida e normaliza os dados recebidos do formulário. */
export function parseUnitInput(data: any): UnitInput {
  const box_number = str(data?.box_number, 20);
  if (!box_number) throw new ValidationError('Informe o número do box.');

  const floor = str(data?.floor, 20);
  if (!FLOORS.some((f) => f.value === floor)) throw new ValidationError('Pavimento inválido.');

  const side = str(data?.side, 10);
  if (!(SIDES as readonly string[]).includes(side)) throw new ValidationError('Lado inválido.');

  const status = str(data?.status, 20) || 'disponivel';
  if (!STATUSES.some((s) => s.value === status)) throw new ValidationError('Status inválido.');

  const tenant_email = str(data?.tenant_email, 255);
  if (tenant_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tenant_email)) {
    throw new ValidationError('E-mail do locatário inválido.');
  }

  return {
    box_number,
    floor,
    side,
    width: measure(data?.width, 'Largura'),
    height: measure(data?.height, 'Altura'),
    depth: measure(data?.depth, 'Profundidade'),
    category: str(data?.category, 20),
    status,
    tenant_name: str(data?.tenant_name, 255),
    tenant_phone: str(data?.tenant_phone, 50),
    tenant_email,
    tenant_notes: String(data?.tenant_notes ?? '').trim().slice(0, 5000),
  };
}

function derived(u: UnitInput) {
  const floor_label = FLOORS.find((f) => f.value === u.floor)!.label;
  const volume = Math.round(u.width * u.height * u.depth * 1000) / 1000;
  const area = Math.round(u.width * u.depth * 1000) / 1000;
  return { floor_label, volume, area };
}

/** Impede dois boxes com o mesmo número no mesmo pavimento. */
async function assertUnique(u: UnitInput, ignoreId?: string): Promise<void> {
  const [rows] = await query<any[]>(
    'SELECT id FROM box_units WHERE box_number = ? AND floor = ? AND id <> ?',
    [u.box_number, u.floor, ignoreId ?? ''],
  );
  if (rows.length > 0) {
    throw new ValidationError(`Já existe o box ${u.box_number} neste pavimento.`, 409);
  }
}

export async function createUnit(u: UnitInput): Promise<string> {
  await assertUnique(u);
  const { floor_label, volume, area } = derived(u);
  const id = randomUUID();
  await query(
    `INSERT INTO box_units
       (id, box_number, floor, floor_label, side, status, tenant_name, tenant_phone,
        tenant_email, tenant_notes, depth, width, height, volume, area, category)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, u.box_number, u.floor, floor_label, u.side, u.status, u.tenant_name, u.tenant_phone,
      u.tenant_email, u.tenant_notes || null, u.depth, u.width, u.height, volume, area, u.category,
    ],
  );
  return id;
}

/** Atualiza todos os campos. Retorna false se o box não existir. */
export async function updateUnit(id: string, u: UnitInput): Promise<boolean> {
  const [existing] = await query<any[]>('SELECT id FROM box_units WHERE id = ?', [id]);
  if (existing.length === 0) return false;
  await assertUnique(u, id);
  const { floor_label, volume, area } = derived(u);
  await query(
    `UPDATE box_units SET
       box_number=?, floor=?, floor_label=?, side=?, status=?, tenant_name=?, tenant_phone=?,
       tenant_email=?, tenant_notes=?, depth=?, width=?, height=?, volume=?, area=?, category=?
     WHERE id=?`,
    [
      u.box_number, u.floor, floor_label, u.side, u.status, u.tenant_name, u.tenant_phone,
      u.tenant_email, u.tenant_notes || null, u.depth, u.width, u.height, volume, area, u.category, id,
    ],
  );
  return true;
}

export async function deleteUnit(id: string): Promise<boolean> {
  const [result] = await query<any>('DELETE FROM box_units WHERE id = ?', [id]);
  return (result?.affectedRows ?? 0) > 0;
}

/** Categorias sugeridas: nomes dos boxes do site + as já usadas no inventário. */
export async function listCategories(): Promise<string[]> {
  const [boxes] = await query<any[]>('SELECT name FROM admin_boxes ORDER BY sort_order');
  const [used] = await query<any[]>("SELECT DISTINCT category FROM box_units WHERE category <> ''");
  const all = [...boxes.map((b) => b.name), ...used.map((r) => r.category)];
  return [...new Set(all.map((c) => String(c).slice(0, 20)))];
}
