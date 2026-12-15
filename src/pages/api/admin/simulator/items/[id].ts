/** /api/admin/simulator/items/[id] — PUT edita, PATCH ativa/desativa, DELETE exclui. */
import { deleteSimItem, saveSimItem, setSimActive } from '../../../../../data/admin/simulator';
import { found, readJson, route } from '../../../../../lib/api';

export const PUT = route('Simulator item update', async ({ params, request }) =>
  found(await saveSimItem(params.id!, await readJson(request))));

export const PATCH = route('Simulator item status', async ({ params, request }) =>
  found(await setSimActive('sim_items', params.id!, (await readJson(request)).active)));

export const DELETE = route('Simulator item delete', async ({ params }) =>
  found(await deleteSimItem(params.id!)));
