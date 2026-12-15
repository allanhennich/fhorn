/** /api/admin/simulator/categories/[id] — PUT edita, PATCH ativa/desativa, DELETE exclui. */
import { deleteSimCategory, saveSimCategory, setSimActive } from '../../../../../data/admin/simulator';
import { found, readJson, route } from '../../../../../lib/api';

export const PUT = route('Simulator category update', async ({ params, request }) =>
  found(await saveSimCategory(params.id!, await readJson(request))));

export const PATCH = route('Simulator category status', async ({ params, request }) =>
  found(await setSimActive('sim_categories', params.id!, (await readJson(request)).active)));

export const DELETE = route('Simulator category delete', async ({ params }) =>
  found(await deleteSimCategory(params.id!)));
