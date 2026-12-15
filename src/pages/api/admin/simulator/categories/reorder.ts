/** POST /api/admin/simulator/categories/reorder — { ids } na nova ordem. */
import { reorderSimCategories } from '../../../../../data/admin/simulator';
import { found, readJson, route } from '../../../../../lib/api';

export const POST = route('Simulator category reorder', async ({ request }) => {
  await reorderSimCategories(await readJson(request));
  return found(true);
});
