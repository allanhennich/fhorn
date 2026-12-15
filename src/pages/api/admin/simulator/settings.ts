/** PUT /api/admin/simulator/settings — configurações de cálculo. */
import { saveSimSettings } from '../../../../data/admin/simulator';
import { found, readJson, route } from '../../../../lib/api';

export const PUT = route('Simulator settings', async ({ request }) => {
  await saveSimSettings(await readJson(request));
  return found(true);
});
