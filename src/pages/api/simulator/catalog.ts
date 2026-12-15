/** GET /api/simulator/catalog — catálogo público do simulador (só registros ativos). */
import { getPublicCatalog } from '../../../data/admin/simulator';
import { json, route } from '../../../lib/api';

export const prerender = false;

// no-cache: o navegador sempre confirma, e a alteração do painel aparece na hora.
export const GET = route('Simulator catalog', async () =>
  json(await getPublicCatalog(), 200, { 'Cache-Control': 'no-cache' }));
