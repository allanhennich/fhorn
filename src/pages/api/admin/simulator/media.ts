/** POST /api/admin/simulator/media — envia uma imagem (PNG, JPG ou WebP, até 2 MB). */
import { saveMedia } from '../../../../data/admin/simulator';
import { json, route } from '../../../../lib/api';

export const POST = route('Simulator media upload', async ({ request }) => {
  const form = await request.formData();
  return json({ success: true, id: await saveMedia(form.get('file')) }, 201);
});
