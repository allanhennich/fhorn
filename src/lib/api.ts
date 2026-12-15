import type { APIRoute } from 'astro';
import { ValidationError } from '../data/admin/inventory';

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

/** Executa a rota e converte erros de validação e inesperados em respostas JSON. */
export const route = (label: string, fn: APIRoute): APIRoute => async (ctx) => {
  try {
    return await fn(ctx);
  } catch (err) {
    if (err instanceof ValidationError) return json({ error: err.message }, err.status);
    console.error(`${label}:`, err);
    return json({ error: 'Não foi possível concluir a operação. Tente novamente.' }, 500);
  }
};

export const readJson = async (request: Request): Promise<any> => {
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== 'object') throw new ValidationError('Dados inválidos.');
  return data;
};

/** Resposta de uma operação sobre um registro: 404 quando ele não existe. */
export const found = (ok: unknown, body: object = {}) =>
  ok ? json({ success: true, ...body }) : json({ error: 'Registro não encontrado.' }, 404);
