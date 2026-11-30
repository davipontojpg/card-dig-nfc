import { useEffect, useState } from 'react';
import { getAccessibleTextColor, formatBRL } from '../../lib/formatters';
import { storageService } from '../../services/storage.service';
import type { PublicMenuProduct } from '../../types/domain';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { Tag, AlertCircle, Check, X, ZoomIn } from 'lucide-react';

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

  return (
    <>
      <Modal
        open={Boolean(product)}
        onClose={onClose}
        title={product.name}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          {imageUrl ? (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={`Ampliar imagem de ${product.name}`}
              className="group relative block w-full overflow-hidden rounded-2xl bg-slate-100 text-left focus:outline-none"
            >
              <img
                src={imageUrl}
                alt={product.name}
                onError={() => setImageFailed(true)}
                className="h-56 w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
              <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
                <ZoomIn className="h-3.5 w-3.5" />
                Ampliar foto
              </span>
            </button>
          ) : null}

        <div className="flex flex-wrap items-center gap-2">
          {!product.is_available ? (
            <Badge tone="danger">
              <AlertCircle className="h-3.5 w-3.5" />
              Indisponível no momento
            </Badge>
          ) : null}
          {product.is_featured ? <Badge tone="info">Destaque da casa</Badge> : null}
          {product.promotion && product.is_available ? (
            <Badge tone="success">
              <Tag className="h-3.5 w-3.5" />
              {product.promotion.name}
            </Badge>
          ) : null}
        </div>

        {product.description ? (
          <p className="text-sm leading-relaxed text-slate-700">{product.description}</p>
        ) : null}

        <div className="rounded-xl bg-slate-50 p-4">
          {product.promotion && product.is_available ? (
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-sm text-slate-500 line-through">
                {formatBRL(product.promotion.original_price)}
              </span>
              <span
                className="rounded-lg px-2.5 py-1 text-xl font-extrabold"
                style={{ backgroundColor: accentColor, color: contrastText }}
              >
                {formatBRL(product.promotion.promotional_price)}
              </span>
            </div>
          ) : (
            <p className="text-xl font-extrabold text-slate-900">{formatBRL(product.price)}</p>
          )}
          {product.promotion?.description && product.is_available ? (
            <p className="mt-1.5 text-xs text-slate-600">{product.promotion.description}</p>
          ) : null}
        </div>

        {/* Variantes do item (ex.: Sabores) */}
        {variants.length > 0 ? (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold tracking-wide text-slate-900 uppercase">
                {product.variant_label || 'Variantes'}
              </h3>
              <span className="text-xs text-slate-500">
                {variants.filter((v) => v.is_available).length} de {variants.length}{' '}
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
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all ${
                      !variant.is_available
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-55'
                        : isSelected
                          ? 'border-transparent shadow-xs'
                          : 'border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50'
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
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        (Esgotado)
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {product.option_groups.length > 0 ? (
          <div className="space-y-3 pt-1">
            <h3 className="text-sm font-bold tracking-wide text-slate-900 uppercase">
              Adicionais e Opções (Consulta)
            </h3>
            {product.option_groups.map((group) => (
              <div
                key={group.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">{group.name}</h4>
                    {group.description ? (
                      <p className="text-xs text-slate-500">{group.description}</p>
                    ) : null}
                  </div>
                  <Badge tone={group.is_required ? 'warning' : 'neutral'}>
                    {group.is_required ? 'Obrigatório' : 'Opcional'}
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Orientação: escolha de {group.min_selection} até {group.max_selection}{' '}
                  {group.max_selection === 1 ? 'opção' : 'opções'}
                </p>

                {group.options.length > 0 ? (
                  <ul className="mt-2.5 divide-y divide-slate-100">
                    {group.options.map((opt) => (
                      <li
                        key={opt.id}
                        className="flex items-center justify-between gap-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800">{opt.name}</p>
                          {opt.description ? (
                            <p className="text-xs text-slate-500">{opt.description}</p>
                          ) : null}
                        </div>
                        <span className="shrink-0 font-semibold text-slate-900">
                          {opt.extra_price > 0
                            ? `+ ${formatBRL(opt.extra_price)}`
                            : 'Sem acréscimo'}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">Nenhuma opção ativa neste grupo.</p>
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
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Fechar imagem ampliada"
            className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={imageUrl}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      ) : null}
    </>
  );
}
