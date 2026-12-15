import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { siteConfig } from '../../config/site';
import {
  evaluate, itemPieces, itemVolume,
  type Catalog, type Piece, type SimBox,
} from '../../lib/simulator/engine';
import { SimVisual } from '../../lib/simulator/icons';

const STORAGE_KEY = 'fhorn-calculator-selection';
const CUSTOM_KEY = 'fhorn-calculator-custom';
const MAX_QTY = 99;

/** Nomes comerciais usados nos cartões de box do site. */
const volumeMap: Record<string, number> = {
  'mini': 3, 'mini-plus': 3, 'box-p': 5, 'box-m': 7,
  'box-m-plus': 8, 'box-g': 9, 'box-gg': 10, 'box-xg': 11,
};

const boxDisplayName = (box: SimBox) => `Box ${volumeMap[box.slug] ?? Math.round(box.volume)}m³`;
const boxPrice = (box: SimBox) =>
  box.price == null ? '' : box.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmt = (n: number, digits: number) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

interface Choice { qty: number; dis: boolean }
type Selection = Record<string, Choice>;
/** Medidas em metros, como o visitante informa. */
interface CustomItem { id: string; name: string; w: number; h: number; d: number; qty: number; stackable: boolean }

function load<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // armazenamento cheio ou desativado
  }
}

/** Aceita também o formato antigo, em que a seleção guardava só a quantidade. */
function loadSelection(): Selection {
  const raw = load<Record<string, number | Choice>>(STORAGE_KEY, {});
  return Object.fromEntries(Object.entries(raw).map(([id, v]) =>
    [id, typeof v === 'number' ? { qty: v, dis: false } : v]));
}

const customPiece = (c: CustomItem): Piece => ({
  name: c.name,
  quantity: c.qty,
  volume: c.w * c.h * c.d,
  dims: [c.w * 100, c.h * 100, c.d * 100],
  stackable: c.stackable,
  keepUpright: false,
});

const customLabel = (c: CustomItem) => `${c.name} (${fmt(c.w, 2)} × ${fmt(c.h, 2)} × ${fmt(c.d, 2)} m)`;

function scrollToElement(selector: string) {
  setTimeout(() => {
    const el = document.querySelector(selector);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 100, behavior: 'smooth' });
  }, 100);
}

function Stepper({ name, qty, onChange }: { name: string; qty: number; onChange: (delta: number) => void }) {
  return (
    <div className="calc-item-controls">
      <button type="button" onClick={() => onChange(-1)} disabled={qty === 0} className="calc-qty-btn" aria-label={`Remover ${name}`}>−</button>
      <span className="calc-qty" aria-live="polite">{qty}</span>
      <button type="button" onClick={() => onChange(1)} disabled={qty >= MAX_QTY} className="calc-qty-btn calc-qty-add" aria-label={`Adicionar ${name}`}>+</button>
    </div>
  );
}

export default function SpaceCalculator() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState(false);
  const [activeCategory, setActiveCategory] = useState('');
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState<Selection>({});
  const [customItems, setCustomItems] = useState<CustomItem[]>([]);
  const [restored, setRestored] = useState(false);
  const [showResult, setShowResult] = useState(false);

  const loadCatalog = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch('/api/simulator/catalog');
      if (!res.ok) throw new Error(String(res.status));
      const data: Catalog = await res.json();
      setCatalog(data);
      setActiveCategory((cur) => (data.categories.some((c) => c.id === cur) ? cur : data.categories[0]?.id ?? ''));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    setSelection(loadSelection());
    setCustomItems(load<CustomItem[]>(CUSTOM_KEY, []));
    setRestored(true);
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (!restored) return;
    save(STORAGE_KEY, selection);
    save(CUSTOM_KEY, customItems);
  }, [restored, selection, customItems]);

  const changeItem = useCallback((id: string, delta: number) => {
    setSelection((prev) => {
      const { [id]: cur, ...rest } = prev;
      const qty = Math.min(MAX_QTY, (cur?.qty ?? 0) + delta);
      return qty > 0 ? { ...prev, [id]: { qty, dis: cur?.dis ?? false } } : rest;
    });
  }, []);

  const setDisassembled = useCallback((id: string, dis: boolean) => {
    setSelection((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], dis } } : prev));
  }, []);

  const changeCustom = useCallback((id: string, delta: number) => {
    setCustomItems((prev) => prev
      .map((c) => (c.id === id ? { ...c, qty: Math.min(MAX_QTY, c.qty + delta) } : c))
      .filter((c) => c.qty > 0));
  }, []);

  const selected = useMemo(() => (catalog?.items ?? [])
    .filter((item) => selection[item.id]?.qty > 0)
    .map((item) => ({ item, qty: selection[item.id].qty, dis: item.canDisassemble && selection[item.id].dis })),
  [catalog, selection]);

  const totalItems = selected.reduce((n, s) => n + s.qty, 0) + customItems.reduce((n, c) => n + c.qty, 0);

  const result = useMemo(() => {
    if (!catalog) return null;
    const pieces = [
      ...selected.flatMap((s) => itemPieces(s.item, s.qty, s.dis)),
      ...customItems.map(customPiece),
    ];
    return evaluate(pieces, catalog.boxes, catalog.settings);
  }, [catalog, selected, customItems]);

  // A visualização do painel mostra o simulador em um iframe e recebe o diagnóstico por aqui.
  useEffect(() => {
    if (result && window.parent !== window) {
      window.parent.postMessage({ type: 'fhorn-simulator', result }, window.location.origin);
    }
  }, [result]);

  if (failed) {
    return (
      <div className="calc-container calc-status" role="alert">
        <p>Não foi possível carregar o simulador agora.</p>
        <div className="calc-status-actions">
          <button type="button" className="calc-result-btn" onClick={loadCatalog}>Tentar novamente</button>
          <a className="calc-clear-btn" href={`https://wa.me/${siteConfig.contact.whatsappRaw}`} target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a>
        </div>
      </div>
    );
  }
  if (!catalog || !result) {
    return <div className="calc-container calc-status" role="status">Carregando os itens do simulador…</div>;
  }

  const term = normalize(search);
  const category = catalog.categories.find((c) => c.id === activeCategory);
  const visibleItems = catalog.items.filter((i) => (term ? normalize(i.name).includes(term) : i.categoryId === activeCategory));
  const { recommended, larger, unfit, unverified, volume, requiredVolume } = result;

  const lines = [
    ...selected.map((s) => ({ key: s.item.id, label: s.item.name + (s.dis ? ' (desmontado)' : ''), qty: s.qty })),
    ...customItems.map((c) => ({ key: c.id, label: customLabel(c), qty: c.qty })),
  ];

  const priceText = (box: SimBox) => (boxPrice(box) ? ` – ${boxPrice(box)}/mês` : '');
  const message = [
    'Olá! Fiz uma simulação no site e gostaria de um orçamento.',
    '',
    '*Objetos selecionados:*',
    ...lines.map((l) => `- ${l.qty}x ${l.label}`),
    '',
    `Volume dos objetos: ${fmt(volume, 2)} m³`,
    `Volume estimado com margem: ${fmt(requiredVolume, 2)} m³`,
    recommended
      ? `*Box recomendado:* ${boxDisplayName(recommended)} (${recommended.dimensionLabel})${priceText(recommended)}`
      : '*Box recomendado:* preciso de avaliação da equipe',
    ...(larger ? [`Alternativa maior: ${boxDisplayName(larger)} (${larger.dimensionLabel})${priceText(larger)}`] : []),
    ...(unfit.length ? [`Itens a avaliar: ${unfit.join(', ')}`] : []),
    '',
    'Sei que é uma estimativa. Aguardo retorno. Obrigado!',
  ].join('\n');
  const contactUrl = siteConfig.contact.whatsappRaw
    ? `https://wa.me/${siteConfig.contact.whatsappRaw}?text=${encodeURIComponent(message)}`
    : null;

  return (
    <div className="calc-container">
      {/* Busca */}
      <div className="calc-search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar objeto pelo nome"
          aria-label="Buscar objeto pelo nome"
        />
      </div>

      {/* Category tabs */}
      {!term && (
        <div className="calc-tabs" role="tablist" aria-label="Categorias de objetos">
          {catalog.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat.id}
              className={`calc-tab ${activeCategory === cat.id ? 'calc-tab-active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              <SimVisual icon={cat.icon} image={cat.image} size={16} />
              {cat.name}
            </button>
          ))}
        </div>
      )}
      {!term && category?.description && <p className="calc-category-desc">{category.description}</p>}

      {/* Items grid */}
      <div className="calc-items" role={term ? undefined : 'tabpanel'}>
        {visibleItems.length === 0 && (
          <p className="calc-empty">
            {term ? `Nenhum objeto encontrado para “${search.trim()}”. ` : 'Nenhum objeto nesta categoria. '}
            Você pode informar as medidas em “Item personalizado”, logo abaixo.
          </p>
        )}
        {visibleItems.map((item) => {
          const choice = selection[item.id];
          const qty = choice?.qty ?? 0;
          return (
            <div key={item.id} className={`calc-item ${qty > 0 ? 'calc-item-selected' : ''}`}>
              <span className="calc-item-visual"><SimVisual icon={item.icon} image={item.image} /></span>
              <div className="calc-item-info">
                <span className="calc-item-name">{item.name}</span>
                {item.description && <span className="calc-item-desc">{item.description}</span>}
                <span className="calc-item-vol">{fmt(itemVolume(item, choice?.dis), 2)} m³</span>
              </div>
              <Stepper name={item.name} qty={qty} onChange={(delta) => changeItem(item.id, delta)} />
              {qty > 0 && (item.canDisassemble || item.guidance) && (
                <div className="calc-item-extra">
                  {item.canDisassemble && (
                    <label className="calc-check">
                      <input type="checkbox" checked={choice.dis} onChange={(e) => setDisassembled(item.id, e.target.checked)} />
                      Vou guardar desmontado
                    </label>
                  )}
                  {item.guidance && <p>{item.guidance}</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <CustomItemForm
        catalog={catalog}
        items={customItems}
        onAdd={(item) => setCustomItems((prev) => [...prev, item])}
        onChange={changeCustom}
      />

      {/* Summary bar */}
      {totalItems > 0 && (
        <div className="calc-summary">
          <div className="calc-summary-stats">
            <div className="calc-stat">
              <span className="calc-stat-label">Itens</span>
              <span className="calc-stat-value">{totalItems}</span>
            </div>
            <div className="calc-stat">
              <span className="calc-stat-label">Volume</span>
              <span className="calc-stat-value">{fmt(volume, 1)} m³</span>
            </div>
            <div className="calc-stat">
              <span className="calc-stat-label">Estimado</span>
              <span className="calc-stat-value calc-stat-highlight">{fmt(requiredVolume, 1)} m³</span>
            </div>
          </div>
          <div className="calc-summary-actions">
            <button
              type="button"
              onClick={() => { setSelection({}); setCustomItems([]); setShowResult(false); }}
              className="calc-clear-btn"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={() => { setShowResult(true); scrollToElement('.calc-result-title'); }}
              className="calc-result-btn"
            >
              Ver resultado
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {showResult && totalItems > 0 && (
        <div className="calc-result">
          <h3 className="calc-result-title">Resultado estimado</h3>

          <div className="calc-result-items">
            {lines.map((l) => (
              <div key={l.key} className="calc-result-item">
                <span>{l.label}</span>
                <span className="calc-result-qty">{l.qty}x</span>
              </div>
            ))}
          </div>

          <div className="calc-result-volume">
            <div className="calc-result-row">
              <span>Volume dos objetos:</span>
              <strong>{fmt(volume, 1)} m³</strong>
            </div>
            <div className="calc-result-row">
              <span>Volume total estimado (margem de +{fmt(catalog.settings.marginPct, 0)}%):</span>
              <strong>{fmt(requiredVolume, 1)} m³</strong>
            </div>
          </div>

          {recommended ? (
            <div className="calc-suggestion">
              <p className="calc-suggestion-label">Box recomendado (estimativa):</p>
              <div className="calc-suggestion-box">
                <div>
                  <strong className="calc-suggestion-name">{boxDisplayName(recommended)}</strong>
                  {boxPrice(recommended) && <span className="calc-suggestion-price">{boxPrice(recommended)}/mês</span>}
                </div>
                <span className="calc-suggestion-dims">{recommended.dimensionLabel}</span>
              </div>
              {larger && (
                <p className="calc-suggestion-alt">
                  Alternativa maior: <strong>{boxDisplayName(larger)}</strong> · {larger.dimensionLabel}
                  {boxPrice(larger) && ` (${boxPrice(larger)}/mês)`}
                </p>
              )}
            </div>
          ) : (
            <div className="calc-suggestion">
              <p className="calc-suggestion-label">Avaliação da equipe</p>
              <p className="calc-notice-text">
                {unfit.length > 0
                  ? `Pelas medidas, estes objetos podem não caber em nossos boxes: ${unfit.join(', ')}. Fale com a equipe para avaliarmos uma solução.`
                  : 'O conjunto de objetos passa da capacidade estimada de um único box. Recomendamos uma avaliação com a nossa equipe, que pode indicar mais de um box.'}
              </p>
            </div>
          )}

          {unverified.length > 0 && (
            <p className="calc-notice-text calc-unverified">
              Encaixe a confirmar com a equipe (calculado só pelo volume): {unverified.join(', ')}.
            </p>
          )}

          <p className="calc-disclaimer">
            Esta é uma estimativa, e não uma garantia de acomodação. O encaixe real depende das medidas exatas, da
            desmontagem, do empilhamento e da organização interna. A disponibilidade do box também precisa ser
            confirmada. Consulte nossa equipe para uma avaliação precisa.
          </p>

          {/* Actions */}
          <div className="calc-result-actions">
            {contactUrl ? (
              <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="calc-whatsapp-btn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                </svg>
                Solicitar orçamento via WhatsApp
              </a>
            ) : (
              <a href="/contato/" className="calc-whatsapp-btn" style={{ backgroundColor: 'var(--color-brand-700)' }}>
                Solicitar orçamento
              </a>
            )}
            <button
              type="button"
              onClick={() => { setShowResult(false); scrollToElement('.calc-search'); }}
              className="calc-back-btn"
            >
              Voltar ao simulador
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface CustomFormProps {
  catalog: Catalog;
  items: CustomItem[];
  onAdd: (item: CustomItem) => void;
  onChange: (id: string, delta: number) => void;
}

const EMPTY_FORM = { name: '', w: '', h: '', d: '', stackable: false };

/** Item informado pelo visitante. Fica só no navegador dele, nunca vai para o catálogo. */
function CustomItemForm({ catalog, items, onAdd, onChange }: CustomFormProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  function add() {
    const [w, h, d] = [form.w, form.h, form.d].map((v) => Number(v.trim().replace(',', '.') || NaN));
    if (![w, h, d].every((n) => n > 0 && n <= 20)) {
      setFeedback({ ok: false, message: 'Informe largura, altura e profundidade em metros, com valores maiores que zero. Exemplo: 1,20.' });
      return;
    }
    const item: CustomItem = {
      id: `custom-${Date.now()}`, name: form.name.trim() || 'Item personalizado', w, h, d, qty: 1, stackable: form.stackable,
    };
    const fit = evaluate([customPiece(item)], catalog.boxes, catalog.settings).boxes
      .find((b) => !b.reasons.some((r) => r.code === 'dimensao' || r.code === 'porta'));
    if (!fit) {
      setFeedback({ ok: false, message: 'Este objeto não cabe em nenhum dos nossos boxes. Entre em contato para avaliarmos uma solução.' });
      return;
    }
    onAdd(item);
    setForm(EMPTY_FORM);
    const price = boxPrice(fit.box);
    setFeedback({ ok: true, message: `Adicionado. Pelas medidas, cabe a partir do ${boxDisplayName(fit.box)}${price ? ` — ${price}/mês` : ''}` });
  }

  const measure = (key: 'w' | 'h' | 'd', label: string) => (
    <input
      type="text"
      inputMode="decimal"
      placeholder={label}
      aria-label={label}
      value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      className="calc-custom-input"
    />
  );

  return (
    <div className="calc-custom">
      <h4 className="calc-custom-title">Item personalizado</h4>
      <p className="calc-custom-desc">Não encontrou o objeto? Informe as medidas em metros.</p>
      <div className="calc-custom-form">
        <input
          type="text"
          placeholder="Nome (opcional)"
          aria-label="Nome do item personalizado"
          maxLength={60}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="calc-custom-input calc-custom-name"
        />
        <div className="calc-custom-measures">
          {measure('w', 'Largura (m)')}
          <span className="calc-custom-x">×</span>
          {measure('h', 'Altura (m)')}
          <span className="calc-custom-x">×</span>
          {measure('d', 'Prof. (m)')}
        </div>
        <label className="calc-check">
          <input type="checkbox" checked={form.stackable} onChange={(e) => setForm({ ...form, stackable: e.target.checked })} />
          Pode ser empilhado
        </label>
        <button type="button" onClick={add} className="calc-custom-add">Adicionar</button>
      </div>
      {feedback && (
        <div role="status" className={`calc-custom-feedback ${feedback.ok ? 'calc-feedback-ok' : 'calc-feedback-no'}`}>
          {feedback.ok ? '✓' : '✗'} {feedback.message}
        </div>
      )}
      {items.length > 0 && (
        <div className="calc-custom-list">
          {items.map((c) => (
            <div key={c.id} className="calc-custom-item">
              <span>{customLabel(c)} = {fmt(c.w * c.h * c.d, 2)} m³</span>
              <Stepper name={c.name} qty={c.qty} onChange={(delta) => onChange(c.id, delta)} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
