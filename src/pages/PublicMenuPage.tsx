import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowUp,
  ChevronRight,
  Clock,
  Eye,
  MapPin,
  Package,
  Phone,
  Search,
  Sparkles,
  Store,
  Tag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { publicMenuService } from '../services/public-menu.service';
import { storageService } from '../services/storage.service';
import {
  formatBRL,
  formatDateTimeInTz,
  formatTimeShort,
  getAccessibleTextColor,
  getDiscountPercent,
} from '../lib/formatters';
import type { PublicMenuProduct } from '../types/domain';
import { PublicProductModal } from '../components/menu/PublicProductModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ErrorState } from '../components/ui/Feedback';

function PublicMenuSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando cardápio..."
      className="min-h-screen w-full overflow-x-clip bg-[#faf8f5]"
    >
      <span className="sr-only">Carregando cardápio...</span>
      <div className="bg-stone-300/80 px-4 pt-6 pb-5 sm:pt-8 sm:pb-6">
        <div className="mx-auto max-w-3xl space-y-3">
          <div className="flex items-center gap-3.5">
            <div className="h-14 w-14 shrink-0 animate-pulse rounded-2xl bg-white/60 sm:h-18 sm:w-18" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3 w-20 animate-pulse rounded-full bg-white/60" />
              <div className="h-6 w-48 animate-pulse rounded-lg bg-white/70" />
            </div>
          </div>
          <div className="h-3.5 w-full max-w-md animate-pulse rounded-md bg-white/55" />
          <div className="flex gap-2">
            <div className="h-6 w-44 animate-pulse rounded-full bg-white/50" />
            <div className="h-6 w-28 animate-pulse rounded-full bg-white/50" />
          </div>
        </div>
      </div>

      <div className="border-b border-stone-200 bg-white px-4 py-3">
        <div className="mx-auto max-w-3xl space-y-2.5">
          <div className="h-10 w-full animate-pulse rounded-xl bg-stone-200/80" />
          <div className="flex gap-2 overflow-hidden">
            <div className="h-8 w-24 shrink-0 animate-pulse rounded-full bg-stone-200/80" />
            <div className="h-8 w-28 shrink-0 animate-pulse rounded-full bg-stone-200/80" />
            <div className="h-8 w-24 shrink-0 animate-pulse rounded-full bg-stone-200/80" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-3 px-4 py-6">
        <div className="h-5 w-36 animate-pulse rounded-md bg-stone-200" />
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="flex items-stretch justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-3.5"
          >
            <div className="flex flex-1 flex-col justify-between gap-2">
              <div className="space-y-2">
                <div className="h-4 w-40 animate-pulse rounded-md bg-stone-200" />
                <div className="h-3 w-full max-w-xs animate-pulse rounded-md bg-stone-100" />
              </div>
              <div className="h-4 w-20 animate-pulse rounded-md bg-stone-200" />
            </div>
            <div className="h-24 w-24 shrink-0 animate-pulse rounded-xl bg-stone-200 sm:h-28 sm:w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PublicMenuPage() {
  const { slug = '' } = useParams();
  const [searchParams] = useSearchParams();
  const isPreviewRequest = searchParams.get('preview') === '1';
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<PublicMenuProduct | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, true>>({});
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string>('');
  const [showBackToTop, setShowBackToTop] = useState(false);

  const navPillRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const markImageFailed = (src: string) => {
    setFailedImages((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['public-menu', slug, isPreviewRequest ? 'preview' : 'public'],
    queryFn: () =>
      isPreviewRequest
        ? publicMenuService.getPreviewBySlug(slug)
        : publicMenuService.getBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 15_000,
  });

  const trimmedSearch = search.trim();
  const isSearching = trimmedSearch.length > 0;

  const filteredCategories = useMemo(() => {
    if (!data || data.status !== 'ok' || !data.categories) return [];
    const q = trimmedSearch.toLowerCase();
    if (!q) return data.categories;
    return data.categories
      .map((cat) => ({
        ...cat,
        products: cat.products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.description ?? '').toLowerCase().includes(q) ||
            (p.variants ?? []).some((v) => v.name.toLowerCase().includes(q))
        ),
      }))
      .filter((cat) => cat.products.length > 0);
  }, [data, trimmedSearch]);

  const totalFilteredCount = useMemo(
    () => filteredCategories.reduce((sum, cat) => sum + cat.products.length, 0),
    [filteredCategories]
  );

  const sectionIds = useMemo(() => {
    if (!data || data.status !== 'ok') return [] as string[];
    const promotionsOn = Boolean(
      data.features?.basic_promotions || data.features?.scheduled_promotions
    );
    const bundlesList = data.bundles ?? [];
    const highlightedBundlesList = bundlesList.filter((b) => b.highlight_top);
    const hasOffers =
      promotionsOn &&
      ((data.active_promotions?.length ?? 0) > 0 ||
        (data.highlighted_products?.length ?? 0) > 0 ||
        highlightedBundlesList.length > 0);

    const ids: string[] = [];
    if (!isSearching) {
      if (hasOffers) ids.push('ofertas');
      if (bundlesList.length > 0) ids.push('combos');
    }
    for (const cat of filteredCategories) {
      ids.push(`cat-${cat.id}`);
    }
    return ids;
  }, [data, filteredCategories, isSearching]);

  useEffect(() => {
    if (sectionIds.length === 0) return;
    setActiveSectionId((prev) => (prev && sectionIds.includes(prev) ? prev : sectionIds[0]));

    if (typeof IntersectionObserver === 'undefined') return;

    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-128px 0px -60% 0px',
        threshold: [0, 0.1],
      }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [sectionIds]);

  useEffect(() => {
    if (!activeSectionId) return;
    const pill = navPillRefs.current[activeSectionId];
    pill?.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeSectionId]);

  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 450);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (isLoading) {
    return <PublicMenuSkeleton />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <ErrorState
          title="Erro de conexão"
          message={
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar o cardápio agora.'
          }
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  if (!data || data.status === 'not_found') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f5] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-2xs">
          <Store className="mx-auto h-10 w-10 text-stone-400" />
          <h1 className="mt-4 font-display text-xl font-bold text-stone-900">
            Cardápio não encontrado
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            O endereço consultado não corresponde a nenhum estabelecimento cadastrado.
          </p>
        </div>
      </main>
    );
  }

  if (data.status === 'unpublished') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f5] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-2xs">
          <Clock className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-4 font-display text-xl font-bold text-stone-900">
            Cardápio em preparação
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Este estabelecimento ainda não publicou o cardápio digital. Tente novamente em breve.
          </p>
        </div>
      </main>
    );
  }

  if (data.status === 'unavailable' || !data.store) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f5] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-2xs">
          <AlertCircle className="mx-auto h-10 w-10 text-stone-500" />
          <h1 className="mt-4 font-display text-xl font-bold text-stone-900">
            Cardápio temporariamente indisponível
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Este cardápio não está disponível para consulta pública no momento.
          </p>
        </div>
      </main>
    );
  }

  const {
    store,
    features,
    categories = [],
    active_promotions = [],
    highlighted_products = [],
    bundles = [],
  } = data;
  const accentColor = store.primary_color || '#0f766e';
  const contrastText = getAccessibleTextColor(accentColor);
  const isLightHeader = contrastText === '#0f172a';
  const headerChipClass = isLightHeader
    ? 'bg-black/8 hover:bg-black/12'
    : 'bg-black/15 hover:bg-black/22';
  const logoUrl = storageService.getPublicUrl(store.logo_path);
  const promotionsEnabled = Boolean(features?.basic_promotions || features?.scheduled_promotions);
  const highlightedBundles = bundles.filter((b) => b.highlight_top);
  const allProductsById = new Map(
    categories.flatMap((cat) => cat.products.map((p) => [p.id, p] as const))
  );
  const hasTopHighlights =
    promotionsEnabled &&
    (active_promotions.length > 0 ||
      highlighted_products.length > 0 ||
      highlightedBundles.length > 0);
  const storeDescription = store.description?.trim() ?? '';
  const isLongDescription = storeDescription.length > 110;

  const navItems: Array<{ id: string; label: string }> = [];
  if (!isSearching) {
    if (hasTopHighlights) navItems.push({ id: 'ofertas', label: 'Ofertas' });
    if (bundles.length > 0) navItems.push({ id: 'combos', label: 'Combos' });
  }
  for (const cat of isSearching ? filteredCategories : categories) {
    navItems.push({ id: `cat-${cat.id}`, label: cat.name });
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#faf8f5] text-stone-900">
      {data.is_preview ? (
        <div
          role="status"
          className="relative z-30 flex items-center justify-center gap-2 bg-zinc-950 px-4 py-2 text-center text-xs font-medium text-white"
        >
          <Eye className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span>
            Modo prévia — visível apenas para você e para o operador
            {data.lifecycle_status === 'pending_setup' ? ' (cardápio ainda não publicado)' : ''}.
          </span>
        </div>
      ) : null}

      {/* Cabeçalho do estabelecimento */}
      <header
        className="relative overflow-hidden px-4 pt-6 pb-5 shadow-xs sm:pt-8 sm:pb-6"
        style={{ backgroundColor: accentColor, color: contrastText }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/15"
        />
        <div className="relative mx-auto max-w-3xl">
          <div className="flex items-center gap-3.5">
            {logoUrl && !failedImages[logoUrl] ? (
              <img
                src={logoUrl}
                alt={`Logotipo de ${store.name}`}
                onError={() => markImageFailed(logoUrl)}
                className="h-14 w-14 shrink-0 rounded-2xl border border-white/25 bg-white object-cover shadow-xs sm:h-18 sm:w-18"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-lg font-bold shadow-xs sm:h-18 sm:w-18 sm:text-xl">
                {store.name.slice(0, 2).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 flex-1">
              {store.business_type ? (
                <p className="truncate text-[11px] font-bold tracking-wider uppercase opacity-85">
                  {store.business_type}
                </p>
              ) : null}
              <h1 className="mt-0.5 font-display text-2xl font-extrabold leading-tight tracking-tight break-words sm:text-3xl">
                {store.name}
              </h1>
            </div>
          </div>

          {storeDescription ? (
            <div className="mt-3">
              <p
                className={`text-sm leading-relaxed break-words opacity-95 ${
                  isLongDescription && !descriptionExpanded ? 'line-clamp-2' : ''
                }`}
              >
                {storeDescription}
              </p>
              {isLongDescription ? (
                <button
                  type="button"
                  onClick={() => setDescriptionExpanded((prev) => !prev)}
                  className="mt-1 text-xs font-bold underline underline-offset-2 opacity-90 hover:opacity-100"
                >
                  {descriptionExpanded ? 'Ver menos' : 'Ver mais'}
                </button>
              ) : null}
            </div>
          ) : null}

          {store.public_address || store.public_phone ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              {store.public_address ? (
                <span
                  className={`inline-flex max-w-full items-start gap-1.5 rounded-full px-3 py-1.5 leading-snug ${headerChipClass}`}
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span className="break-words">{store.public_address}</span>
                </span>
              ) : null}
              {store.public_phone ? (
                <a
                  href={`tel:${store.public_phone.replace(/[^\d+]/g, '')}`}
                  className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 font-medium transition-colors ${headerChipClass}`}
                >
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span>{store.public_phone}</span>
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      {/* Busca e navegação inteligente por categorias */}
      {categories.length > 0 ? (
        <div className="sticky top-0 z-20 border-b border-stone-200/90 bg-white/95 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-md">
          <div className="mx-auto max-w-3xl space-y-2.5 px-4 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                aria-label="Buscar no cardápio"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar item no cardápio..."
                className="h-10 w-full rounded-xl border border-stone-300 bg-stone-50 pr-10 pl-9 text-[16px] text-stone-900 placeholder:text-stone-400 focus:border-zinc-950 focus:bg-white focus:outline-none sm:text-sm"
              />
              {search.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpar busca"
                  className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-200 hover:text-stone-800"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>

            {isSearching ? (
              <div className="flex items-center justify-between gap-2 text-xs text-stone-600">
                <span className="font-medium tabular-nums">
                  {totalFilteredCount}{' '}
                  {totalFilteredCount === 1 ? 'item encontrado' : 'itens encontrados'}
                </span>
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="font-semibold text-stone-800 underline underline-offset-2 hover:text-stone-950"
                >
                  Limpar
                </button>
              </div>
            ) : null}

            {navItems.length > 0 ? (
              <div className="relative">
                <nav
                  aria-label="Categorias do cardápio"
                  className="no-scrollbar flex gap-2 overflow-x-auto pr-8 pb-0.5"
                >
                  {navItems.map((item) => {
                    const isActive = activeSectionId === item.id;
                    return (
                      <a
                        key={item.id}
                        ref={(el) => {
                          navPillRefs.current[item.id] = el;
                        }}
                        href={`#${item.id}`}
                        onClick={() => setActiveSectionId(item.id)}
                        className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                          isActive
                            ? 'border-transparent shadow-2xs'
                            : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-100'
                        }`}
                        style={
                          isActive
                            ? { backgroundColor: accentColor, color: contrastText }
                            : undefined
                        }
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </nav>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent"
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-3xl space-y-7 px-4 py-5 sm:space-y-8 sm:py-6">
        {/* Destaque de ofertas vigentes no topo */}
        {hasTopHighlights && !isSearching ? (
          <section
            id="ofertas"
            aria-label="Ofertas vigentes"
            className="scroll-mt-36 space-y-3.5 overflow-hidden rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs sm:p-4"
            style={{ borderTopColor: accentColor, borderTopWidth: '3px' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: accentColor, color: contrastText }}
                >
                  <Tag className="h-3.5 w-3.5" />
                </span>
                <h2 className="truncate text-sm font-extrabold tracking-wide text-stone-900 uppercase">
                  Ofertas vigentes agora
                </h2>
              </div>
            </div>

            {highlighted_products.length > 0 ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {highlighted_products.map((hp) => {
                  const fullProd = allProductsById.get(hp.product_id);
                  const hpThumb = storageService.getPublicUrl(hp.image_path);
                  const discountPct = getDiscountPercent(hp.original_price, hp.promotional_price);

                  return (
                    <button
                      key={hp.product_id}
                      type="button"
                      onClick={() => {
                        if (fullProd) setSelectedProduct(fullProd);
                      }}
                      className="group flex w-full min-w-0 max-w-full items-center justify-between gap-3 overflow-hidden rounded-xl border border-stone-200/90 bg-stone-50/70 p-3 text-left transition-all hover:border-stone-300 hover:bg-white hover:shadow-xs active:scale-[0.99]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-bold leading-snug break-words text-stone-900">
                          {hp.name}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-stone-400 line-through tabular-nums">
                            {formatBRL(hp.original_price)}
                          </span>
                          <span
                            className="rounded-md px-2 py-0.5 text-sm font-extrabold tabular-nums"
                            style={{ backgroundColor: accentColor, color: contrastText }}
                          >
                            {formatBRL(hp.promotional_price)}
                          </span>
                          {discountPct ? (
                            <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums">
                              -{discountPct}%
                            </span>
                          ) : null}
                        </div>
                      </div>
                      {hpThumb && !failedImages[hpThumb] ? (
                        <img
                          src={hpThumb}
                          alt={hp.name}
                          onError={() => markImageFailed(hpThumb)}
                          className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-black/5 transition-transform duration-200 group-hover:scale-105"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {highlightedBundles.length > 0 ? (
              <div className="grid grid-cols-1 gap-2.5">
                {highlightedBundles.map((bundle) => {
                  const bundleDiscountPct = getDiscountPercent(
                    bundle.regular_total,
                    bundle.promo_price
                  );
                  return (
                    <div
                      key={bundle.id}
                      className="w-full min-w-0 overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <Package className="h-4 w-4 shrink-0 text-emerald-700" />
                            <p className="text-sm font-bold break-words text-stone-900">
                              {bundle.name}
                            </p>
                          </div>
                          {bundle.description ? (
                            <p className="mt-0.5 break-words text-xs text-stone-600">
                              {bundle.description}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          <span className="text-xs text-stone-400 line-through tabular-nums">
                            {formatBRL(bundle.regular_total)}
                          </span>
                          <span
                            className="rounded-lg px-2.5 py-0.5 text-sm font-extrabold tabular-nums"
                            style={{ backgroundColor: accentColor, color: contrastText }}
                          >
                            {formatBRL(bundle.promo_price)}
                          </span>
                          {bundleDiscountPct ? (
                            <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums">
                              -{bundleDiscountPct}%
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {bundle.items.map((item) => (
                          <span
                            key={item.product_id}
                            className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-stone-700 ring-1 ring-stone-200/80"
                          >
                            {item.quantity}x {item.product_name}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {active_promotions.length > 0 ? (
              <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
                {active_promotions.map((promo) => (
                  <div
                    key={promo.promotion_id}
                    className="w-full min-w-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs text-stone-800 sm:w-auto"
                  >
                    <p className="font-bold break-words text-emerald-800">{promo.name}</p>
                    {promo.description ? (
                      <p className="break-words text-stone-600">{promo.description}</p>
                    ) : null}
                    {promo.schedule_type === 'once' && promo.ends_at ? (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-stone-500">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>Válida até {formatDateTimeInTz(promo.ends_at, store.timezone)}</span>
                      </p>
                    ) : promo.end_time ? (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-stone-500">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>Hoje até {formatTimeShort(promo.end_time)}</span>
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Combos e Promoções em Lote */}
        {bundles.length > 0 && !isSearching ? (
          <section id="combos" aria-label="Combos e promoções em lote" className="scroll-mt-36 space-y-3">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 shrink-0 text-stone-900" />
              <h2 className="font-display text-xl font-bold text-stone-900">
                Combos e Promoções em Lote
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {bundles.map((bundle) => {
                const discountPct = getDiscountPercent(bundle.regular_total, bundle.promo_price);
                const savings = bundle.regular_total - bundle.promo_price;

                return (
                  <div
                    key={bundle.id}
                    className="w-full min-w-0 overflow-hidden rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold break-words text-stone-900">
                          {bundle.name}
                        </h3>
                        {bundle.description ? (
                          <p className="mt-0.5 break-words text-xs text-stone-600 sm:text-sm">
                            {bundle.description}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-stone-400 line-through tabular-nums">
                            {formatBRL(bundle.regular_total)}
                          </span>
                          <span
                            className="rounded-lg px-2.5 py-0.5 text-base font-extrabold tabular-nums"
                            style={{ backgroundColor: accentColor, color: contrastText }}
                          >
                            {formatBRL(bundle.promo_price)}
                          </span>
                        </div>
                        {discountPct || savings > 0 ? (
                          <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                            {discountPct ? `-${discountPct}%` : ''}
                            {discountPct && savings > 0 ? ' • ' : ''}
                            {savings > 0 ? `Economize ${formatBRL(savings)}` : ''}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {bundle.items.map((item) => (
                        <span
                          key={item.product_id}
                          className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700"
                        >
                          {item.quantity}x {item.product_name}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
            <UtensilsCrossed className="mx-auto h-8 w-8 text-stone-400" />
            <h2 className="mt-3 text-base font-semibold text-stone-900">Cardápio vazio</h2>
            <p className="mt-1 text-sm text-stone-500">
              Este estabelecimento ainda não cadastrou itens disponíveis para visualização.
            </p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-2xs">
            <p className="break-words text-sm text-stone-600">
              Nenhum produto encontrado para "{search}".
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setSearch('')}>
              Limpar busca
            </Button>
          </div>
        ) : (
          filteredCategories.map((category) => (
            <section
              key={category.id}
              id={`cat-${category.id}`}
              className="scroll-mt-36 space-y-3"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="min-w-0 font-display text-xl font-bold break-words text-stone-900">
                    {category.name}
                  </h2>
                  <span className="shrink-0 rounded-full bg-stone-200/70 px-2 py-0.5 text-[11px] font-semibold text-stone-600 tabular-nums">
                    {category.products.length}{' '}
                    {category.products.length === 1 ? 'item' : 'itens'}
                  </span>
                </div>
                {category.description ? (
                  <p className="mt-0.5 break-words text-sm text-stone-500">
                    {category.description}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3">
                {category.products.map((product) => {
                  const thumbUrl = storageService.getPublicUrl(product.image_path);
                  const hasPromo =
                    promotionsEnabled && product.is_available && Boolean(product.promotion);
                  const discountPct =
                    hasPromo && product.promotion
                      ? getDiscountPercent(
                          product.promotion.original_price,
                          product.promotion.promotional_price
                        )
                      : null;
                  const hasProductBadges =
                    !product.is_available ||
                    (product.is_featured && product.is_available) ||
                    hasPromo;
                  const variantsCount = product.variants?.length ?? 0;
                  const hasOptionGroups = product.option_groups.length > 0;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className={`group flex w-full min-w-0 max-w-full items-stretch justify-between gap-3 overflow-hidden rounded-2xl border bg-white p-3.5 text-left transition-all hover:shadow-md active:scale-[0.99] ${
                        !product.is_available
                          ? 'border-stone-200 bg-stone-50/80 opacity-75'
                          : hasPromo
                            ? 'border-emerald-300 shadow-2xs'
                            : 'border-stone-200/90 shadow-2xs'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                        <div className="min-w-0">
                          {hasProductBadges ? (
                            <div className="mb-1 flex flex-wrap items-center gap-1.5">
                              {product.is_featured && product.is_available ? (
                                <Badge tone="info">
                                  <Sparkles className="h-3 w-3 shrink-0" />
                                  Destaque
                                </Badge>
                              ) : null}
                              {!product.is_available ? (
                                <Badge tone="danger">
                                  <AlertCircle className="h-3 w-3 shrink-0" />
                                  Indisponível
                                </Badge>
                              ) : null}
                              {hasPromo && product.promotion ? (
                                <Badge tone="success">
                                  <Tag className="h-3 w-3 shrink-0" />
                                  {product.promotion.name}
                                </Badge>
                              ) : null}
                            </div>
                          ) : null}

                          <h3 className="text-base font-bold leading-snug break-words text-stone-900">
                            {product.name}
                          </h3>

                          {product.description ? (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed break-words text-stone-600 sm:text-sm">
                              {product.description}
                            </p>
                          ) : null}

                          {variantsCount > 0 ? (
                            <div className="mt-2 flex flex-wrap items-center gap-1">
                              <span className="text-[11px] font-semibold text-stone-500">
                                {product.variant_label || 'Variantes'}:
                              </span>
                              {(product.variants ?? []).slice(0, 4).map((v) => (
                                <span
                                  key={v.id}
                                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                                    v.is_available
                                      ? 'bg-stone-100 text-stone-700'
                                      : 'bg-stone-100 text-stone-400 opacity-60 line-through'
                                  }`}
                                >
                                  {v.name}
                                </span>
                              ))}
                              {variantsCount > 4 ? (
                                <span className="text-[11px] font-semibold text-stone-500">
                                  +{variantsCount - 4}
                                </span>
                              ) : null}
                            </div>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {hasPromo && product.promotion ? (
                              <>
                                <span className="text-xs text-stone-500 line-through tabular-nums">
                                  {formatBRL(product.promotion.original_price)}
                                </span>
                                <span
                                  className="rounded-lg px-2 py-0.5 text-sm font-extrabold tabular-nums"
                                  style={{ backgroundColor: accentColor, color: contrastText }}
                                >
                                  {formatBRL(product.promotion.promotional_price)}
                                </span>
                                {discountPct ? (
                                  <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums">
                                    -{discountPct}%
                                  </span>
                                ) : null}
                              </>
                            ) : (
                              <span className="text-base font-extrabold text-stone-900 tabular-nums">
                                {formatBRL(product.price)}
                              </span>
                            )}
                          </div>

                          {hasOptionGroups || variantsCount > 0 ? (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-stone-500 group-hover:text-stone-700">
                              <span>
                                {hasOptionGroups
                                  ? `Ver adicionais (${product.option_groups.length})`
                                  : 'Ver sabores'}
                              </span>
                              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {thumbUrl && !failedImages[thumbUrl] ? (
                        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100 ring-1 ring-black/5 sm:h-28 sm:w-28">
                          <img
                            src={thumbUrl}
                            alt={product.name}
                            loading="lazy"
                            decoding="async"
                            onError={() => markImageFailed(thumbUrl)}
                            className={`h-full w-full object-cover transition-transform duration-200 group-hover:scale-105 ${
                              !product.is_available ? 'grayscale' : ''
                            }`}
                          />
                          {hasPromo && discountPct ? (
                            <span className="absolute top-1.5 left-1.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs tabular-nums">
                              -{discountPct}%
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </main>

      {showBackToTop ? (
        <button
          type="button"
          onClick={() => window.scrollTo?.({ top: 0, behavior: 'smooth' })}
          aria-label="Voltar ao topo"
          className="fixed right-4 bottom-5 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95"
          style={{ backgroundColor: accentColor, color: contrastText }}
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      ) : null}

      <footer className="mt-10 border-t border-stone-200 bg-white px-4 py-6 text-center text-xs text-stone-500">
        <p className="font-semibold text-stone-800">{store.name}</p>
        {store.public_address ? (
          <p className="mx-auto mt-1 max-w-md break-words">{store.public_address}</p>
        ) : null}
        {store.public_phone ? (
          <p className="mt-1">
            <a
              href={`tel:${store.public_phone.replace(/[^\d+]/g, '')}`}
              className="font-medium text-stone-700 underline underline-offset-2 hover:text-stone-950"
            >
              {store.public_phone}
            </a>
          </p>
        ) : null}
        <p className="mt-3 text-[11px] text-stone-400">
          Cardápio digital informativo • Valores em reais (BRL)
        </p>
      </footer>

      <PublicProductModal
        product={selectedProduct}
        accentColor={accentColor}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
