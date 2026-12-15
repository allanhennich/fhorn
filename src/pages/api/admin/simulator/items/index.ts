/** POST /api/admin/simulator/items — cadastra um item. */
import { saveSimItem } from '../../../../../data/admin/simulator';
import { json, readJson, route } from '../../../../../lib/api';

export const POST = route('Simulator item create', async ({ request }) =>
  json({ success: true, id: await saveSimItem(null, await readJson(request)) }, 201));
