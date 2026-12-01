import { useEffect, useState } from 'react';
import {
  formatBRL,
  formatOptionSelectionHint,
  getAccessibleTextColor,
  getDiscountPercent,
} from '../../lib/formatters';
import { storageService } from '../../services/storage.service';
import type { PublicMenuProduct } from '../../types/domain';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { Tag, AlertCircle, Check, Sparkles, X, ZoomIn } from 'lucide-react';

interface PublicProductModalProps {
  product: PublicMenuProduct | null;
  accentColor: string;
  onClose: () => void;
}

export function PublicProductModal({ product, accentColor, onClose }: PublicProductModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setSelectedVariantId(null);
    setLightboxOpen(false);
    setImageFailed(false);
  }, [product?.id]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [lightboxOpen]);

  if (!product) return null;

  const rawImageUrl = storageService.getPublicUrl(product.image_path);
  const imageUrl = imageFailed ? null : rawImageUrl;
  const contrastText = getAccessibleTextColor(accentColor);
  const variants = product.variants ?? [];
  const availableVariantsCount = variants.filter((v) => v.is_available).length;
  const selectedVariant = variants.find((v) => v.id === selectedVariantId && v.is_available) ?? null;

  const hasPromo = Boolean(product.promotion && product.is_available);
  const discountPct =
    hasPromo && product.promotion
      ? getDiscountPercent(product.promotion.original_price, product.promotion.promotional_price)
      : null;
  const savingsAmount =
    hasPromo && product.promotion
      ? product.promotion.original_price - product.promotion.promotional_price
      : 0;
  const hasBadges = !product.is_available || product.is_featured || hasPromo;

  return (
    <>
      <Modal
        open={Boolean(product)}
        onClose={onClose}
        title={product.name}
        maxWidthClass="max-w-lg"
      >
        <div className="min-w-0 space-y-4">
          {imageUrl ? (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={`Ampliar imagem de ${product.name}`}
              className="group relative block w-full max-w-full overflow-hidden rounded-2xl bg-stone-100 text-left focus:outline-none"
            >
              <img
                src={imageUrl}
                alt={product.name}
                onError={() => setImageFailed(true)}
                className="aspect-[16/10] max-h-64 w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 via-transparent to-transparent"
              />
              <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex max-w-[calc(100%-1.25rem)] items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
                <ZoomIn className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Ampliar foto</span>
              </span>
            </button>
          ) : null}

          {hasBadges ? (
            <div className="flex flex-wrap items-center gap-2">
              {!product.is_available ? (
                <Badge tone="danger">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  Indisponível no momento
                </Badge>
              ) : null}
              {product.is_featured ? (
                <Badge tone="info">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  Destaque da casa
                </Badge>
              ) : null}
              {hasPromo && product.promotion ? (
                <Badge tone="success">
                  <Tag className="h-3.5 w-3.5 shrink-0" />
                  {product.promotion.name}
                </Badge>
              ) : null}
            </div>
          ) : null}

          {product.description ? (
            <p className="break-words text-sm leading-relaxed text-stone-700">
              {product.description}
            </p>
          ) : null}

          <div className="rounded-2xl border border-stone-200/80 bg-stone-50 p-4">
            {hasPromo && product.promotion ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-stone-500 line-through tabular-nums">
                    {formatBRL(product.promotion.original_price)}
                  </span>
                  <span
                    className="rounded-lg px-2.5 py-1 text-xl font-extrabold tabular-nums"
                    style={{ backgroundColor: accentColor, color: contrastText }}
                  >
                    {formatBRL(product.promotion.promotional_price)}
                  </span>
                  {discountPct ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 tabular-nums">
                      -{discountPct}%
                    </span>
                  ) : null}
                </div>
                {savingsAmount > 0 ? (
                  <p className="text-xs font-semibold text-emerald-700 tabular-nums">
                    Economize {formatBRL(savingsAmount)}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="text-xl font-extrabold text-stone-900 tabular-nums">
                {formatBRL(product.price)}
              </p>
            )}
            {product.promotion?.description && product.is_available ? (
              <p className="mt-1.5 break-words text-xs text-stone-600">
                {product.promotion.description}
              </p>
            ) : null}
          </div>

          {/* Variantes do item (ex.: Sabores) */}
          {variants.length > 0 ? (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="min-w-0 truncate text-sm font-bold tracking-wide text-stone-900 uppercase">
                  {product.variant_label || 'Variantes'}
                </h3>
                <span className="shrink-0 whitespace-nowrap text-xs font-medium text-stone-500 tabular-nums">
                  {availableVariantsCount} de {variants.length}{' '}
                  {variants.length === 1 ? 'disponível' : 'disponíveis'}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {variants.map((variant) => {
                  const isSelected = selectedVariantId === variant.id && variant.is_available;
                  const isDisabled = !variant.is_available || !product.is_available;

                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={isDisabled}
                      aria-pressed={isSelected}
                      onClick={() => {
                        if (isDisabled) return;
                        setSelectedVariantId((prev) => (prev === variant.id ? null : variant.id));
                      }}
                      className={`inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-xl border px-3.5 py-2 text-left text-sm font-semibold break-words transition-all ${
                        !variant.is_available
                          ? 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400 opacity-60'
                          : isSelected
                            ? 'border-transparent shadow-xs'
                            : 'border-stone-300 bg-white text-stone-800 hover:border-stone-400 hover:bg-stone-50'
                      }`}
                      style={
                        isSelected
                          ? { backgroundColor: accentColor, color: contrastText }
                          : undefined
                      }
                    >
                      {isSelected ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                      <span className={!variant.is_available ? 'line-through' : ''}>
                        {variant.name}
                      </span>
                      {!variant.is_available ? (
                        <span className="text-[10px] font-semibold tracking-wide text-stone-400 uppercase">
                          (Esgotado)
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {selectedVariant ? (
                <p className="rounded-lg bg-stone-100/80 px-3 py-2 text-xs text-stone-600">
                  Preferência selecionada:{' '}
                  <span className="font-semibold text-stone-900">{selectedVariant.name}</span> —
                  informe ao atendente.
                </p>
              ) : null}
            </div>
          ) : null}

          {product.option_groups.length > 0 ? (
            <div className="space-y-3 pt-1">
              <h3 className="text-sm font-bold tracking-wide text-stone-900 uppercase">
                Adicionais e Opções (Consulta)
              </h3>
              {product.option_groups.map((group) => (
                <div
                  key={group.id}
                  className="rounded-xl border border-stone-200 bg-white p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h4 className="break-words text-sm font-semibold text-stone-900">
                        {group.name}
                      </h4>
                      {group.description ? (
                        <p className="mt-0.5 break-words text-xs text-stone-500">
                          {group.description}
                        </p>
                      ) : null}
                    </div>
                    <Badge tone={group.is_required ? 'warning' : 'neutral'} className="shrink-0">
                      {group.is_required ? 'Obrigatório' : 'Opcional'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-stone-500">
                    {formatOptionSelectionHint(
                      group.min_selection,
                      group.max_selection,
                      group.is_required
                    )}
                  </p>

                  {group.options.length > 0 ? (
                    <ul className="mt-2.5 divide-y divide-stone-100">
                      {group.options.map((opt) => (
                        <li
                          key={opt.id}
                          className="flex items-center justify-between gap-3 py-2 text-sm"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="break-words font-medium text-stone-800">{opt.name}</p>
                            {opt.description ? (
                              <p className="break-words text-xs text-stone-500">
                                {opt.description}
                              </p>
                            ) : null}
                          </div>
                          <span className="shrink-0 font-semibold text-stone-900 tabular-nums">
                            {opt.extra_price > 0
                              ? `+ ${formatBRL(opt.extra_price)}`
                              : 'Sem acréscimo'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-stone-400">Nenhuma opção ativa neste grupo.</p>
                  )}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </Modal>

      {lightboxOpen && imageUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Imagem ampliada de ${product.name}`}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-[60] flex h-dvh w-full max-w-full flex-col items-center justify-center gap-3 bg-black/90 p-4 backdrop-blur-xs"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Fechar imagem ampliada"
            className="absolute top-4 right-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={imageUrl}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[78dvh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
          <p className="max-w-md truncate px-3 text-center text-sm font-medium text-white/90">
            {product.name}
          </p>
        </div>
      ) : null}
    </>
  );
}
