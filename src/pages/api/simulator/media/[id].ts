/** GET /api/simulator/media/[id] — imagem de categoria ou item. O id nunca é reaproveitado. */
import { getMedia } from '../../../../data/admin/simulator';
import { json, route } from '../../../../lib/api';

export const prerender = false;

export const GET = route('Simulator media', async ({ params }) => {
  const media = await getMedia(params.id ?? '');
  if (!media) return json({ error: 'Imagem não encontrada.' }, 404);
  return new Response(new Uint8Array(media.data), {
    headers: {
      'Content-Type': media.mime,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});
