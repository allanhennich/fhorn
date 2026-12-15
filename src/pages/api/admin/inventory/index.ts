/**
 * POST /api/admin/inventory — cadastra um novo box no inventário.
 * Protegido pelo middleware (exige sessão do painel).
 */

import type { APIRoute } from 'astro';
import { parseUnitInput, createUnit, ValidationError } from '../../../../data/admin/inventory';

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request }) => {
  try {
    const data = await request.json().catch(() => null);
    const unit = parseUnitInput(data);
    const id = await createUnit(unit);
    return json({ success: true, id }, 201);
  } catch (err) {
    if (err instanceof ValidationError) return json({ error: err.message }, err.status);
    console.error('Inventory create error:', err);
    return json({ error: 'Erro ao cadastrar box' }, 500);
  }
};
