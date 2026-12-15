/** POST /api/admin/simulator/items/[id]/duplicate — cria uma cópia inativa. */
import { duplicateSimItem } from '../../../../../../data/admin/simulator';
import { found, route } from '../../../../../../lib/api';

export const POST = route('Simulator item duplicate', async ({ params }) => {
  const id = await duplicateSimItem(params.id!);
  return found(id, { id });
});
