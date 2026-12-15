/**
 * /api/admin/inventory/[id]
 *
 * PUT    — atualiza um box do inventário (todos os campos)
 * DELETE — exclui um box do inventário
 *
 * Protegido pelo middleware (exige sessão do painel).
 */

import type { APIRoute } from "astro";
import { parseUnitInput, updateUnit, deleteUnit, ValidationError } from "../../../../data/admin/inventory";

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const PUT: APIRoute = async ({ params, request }) => {
  const { id } = params;
  if (!id) return json({ error: "ID obrigatório" }, 400);

  try {
    const data = await request.json().catch(() => null);
    const unit = parseUnitInput(data);
    const ok = await updateUnit(id, unit);
    if (!ok) return json({ error: "Box não encontrado" }, 404);
    return json({ success: true }, 200);
  } catch (err) {
    if (err instanceof ValidationError) return json({ error: err.message }, err.status);
    console.error("Inventory update error:", err);
    return json({ error: "Erro ao atualizar box" }, 500);
  }
};

export const DELETE: APIRoute = async ({ params }) => {
  const { id } = params;
  if (!id) return json({ error: "ID obrigatório" }, 400);

  try {
    const ok = await deleteUnit(id);
    if (!ok) return json({ error: "Box não encontrado" }, 404);
    return json({ success: true }, 200);
  } catch (err) {
    console.error("Inventory delete error:", err);
    return json({ error: "Erro ao excluir box" }, 500);
  }
};
