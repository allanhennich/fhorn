/** POST /api/admin/simulator/items/reorder — { categoryId, ids } na nova ordem. */
import { reorderSimItems } from '../../../../../data/admin/simulator';
import { found, readJson, route } from '../../../../../lib/api';

export const POST = route('Simulator item reorder', async ({ request }) => {
  await reorderSimItems(await readJson(request));
  return found(true);
});
