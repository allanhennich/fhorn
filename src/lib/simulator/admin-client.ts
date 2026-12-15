/** Funções de navegador compartilhadas pelas telas de Gestão do Simulador. */

const API = '/api/admin/simulator/';

export const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;

export function toast(message: string, type: 'success' | 'error' = 'success') {
  (window as any).showToast?.(message, type);
}

/** Chama a API do painel. Mostra o erro e devolve null quando a operação falha. */
export async function api(path: string, method: string, body?: unknown): Promise<any | null> {
  try {
    const isForm = body instanceof FormData;
    const res = await fetch(API + path, {
      method,
      headers: body === undefined || isForm ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    if (res.status === 401) toast('Sua sessão expirou. Entre novamente no painel.', 'error');
    else toast(data.error || 'Não foi possível concluir a operação.', 'error');
  } catch {
    toast('Erro de conexão.', 'error');
  }
  return null;
}

/** Executa uma ação com o botão bloqueado; em caso de sucesso, avisa e navega. */
export async function run(btn: HTMLButtonElement, action: () => Promise<unknown>, message: string, url?: string) {
  btn.disabled = true;
  const ok = await action();
  if (!ok) {
    btn.disabled = false;
    return;
  }
  toast(message);
  setTimeout(() => (url ? (location.href = url) : location.reload()), 600);
}

/** Campo numérico: aceita vírgula. Vazio vira null; texto inválido segue para o servidor recusar. */
export function num(input: HTMLInputElement | null): number | string | null {
  const v = input?.value.trim() ?? '';
  if (!v) return null;
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? n : v;
}

/** Ações de lista: ativar/desativar, mover, duplicar e excluir (atributos data-*). */
export function bindList(resource: 'categories' | 'items', order: (row: HTMLElement) => object = () => ({})) {
  document.querySelectorAll<HTMLElement>('tr[data-id]').forEach((row) => {
    const id = row.dataset.id!;
    const on = (sel: string, fn: (btn: HTMLButtonElement) => void) =>
      row.querySelectorAll<HTMLButtonElement>(sel).forEach((b) => b.addEventListener('click', () => fn(b)));

    on('.btn-toggle', (b) => {
      const active = b.dataset.active !== 'true';
      run(b, () => api(`${resource}/${id}`, 'PATCH', { active }), active ? 'Ativado.' : 'Desativado.');
    });
    on('.btn-move', (b) => {
      const group = [...document.querySelectorAll<HTMLElement>(`tr[data-group="${row.dataset.group}"]`)];
      const ids = group.map((r) => r.dataset.id!);
      const i = ids.indexOf(id);
      const j = i + Number(b.dataset.dir);
      if (j < 0 || j >= ids.length) return;
      [ids[i], ids[j]] = [ids[j], ids[i]];
      run(b, () => api(`${resource}/reorder`, 'POST', { ids, ...order(row) }), 'Ordem atualizada.');
    });
    on('.btn-duplicate', (b) => {
      b.disabled = true;
      api(`${resource}/${id}/duplicate`, 'POST').then((r) => {
        if (r) location.href = `/admin/simulator/${resource}/${r.id}/`;
        else b.disabled = false;
      });
    });
    on('.btn-delete', () => confirmDelete(`${resource}/${id}`, row.dataset.name!));
  });
}

/** Usa o modal SimDeleteModal.astro presente na página. */
function confirmDelete(path: string, name: string) {
  const modal = $<HTMLDivElement>('simDeleteModal');
  $('simDeleteName').textContent = name;
  modal.classList.add('open');
  const close = () => modal.classList.remove('open');
  $('simDeleteCancel').onclick = close;
  $('simDeleteClose').onclick = close;
  modal.onclick = (e) => { if (e.target === modal) close(); };
  modal.onkeydown = (e) => { if (e.key === 'Escape') close(); };
  const confirm = $<HTMLButtonElement>('simDeleteConfirm');
  confirm.disabled = false;
  confirm.onclick = async () => {
    confirm.disabled = true;
    if (await api(path, 'DELETE')) {
      toast('Excluído.');
      setTimeout(() => location.reload(), 600);
    } else close();
  };
  $('simDeleteCancel').focus();
}

/** Campo de ícone/imagem (VisualField.astro). Devolve uma função que envia a imagem e retorna os valores. */
export function visualField() {
  const root = $<HTMLDivElement>('visualField');
  const file = $('imageFile');
  const preview = $<HTMLImageElement>('imagePreview');
  const remove = $<HTMLButtonElement>('imageRemove');
  let imageId = root.dataset.imageId || null;

  const show = (src: string | null) => {
    preview.hidden = remove.hidden = !src;
    if (src) preview.src = src;
  };
  file.addEventListener('change', () => {
    const f = file.files?.[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      toast('A imagem deve ter no máximo 2 MB.', 'error');
      file.value = '';
      return;
    }
    show(URL.createObjectURL(f));
  });
  remove.addEventListener('click', () => {
    file.value = '';
    imageId = null;
    show(null);
  });

  return async (): Promise<{ icon: string; imageId: string | null } | null> => {
    const f = file.files?.[0];
    if (f) {
      const form = new FormData();
      form.append('file', f);
      const res = await api('media', 'POST', form);
      if (!res) return null;
      imageId = res.id;
      file.value = '';
    }
    return { icon: root.querySelector<HTMLInputElement>('input[name="icon"]:checked')?.value ?? '', imageId };
  };
}
