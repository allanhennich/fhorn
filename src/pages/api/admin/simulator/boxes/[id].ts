/** PUT /api/admin/simulator/boxes/[id] — regras de recomendação de um box. */
import { saveBoxRule } from '../../../../../data/admin/simulator';
import { found, readJson, route } from '../../../../../lib/api';

export const PUT = route('Simulator box rule', async ({ params, request }) =>
  found(await saveBoxRule(params.id!, await readJson(request))));
