/** POST /api/admin/simulator/categories — cadastra uma categoria. */
import { saveSimCategory } from '../../../../../data/admin/simulator';
import { json, readJson, route } from '../../../../../lib/api';

export const POST = route('Simulator category create', async ({ request }) =>
  json({ success: true, id: await saveSimCategory(null, await readJson(request)) }, 201));
