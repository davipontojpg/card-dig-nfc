import { describe, expect, it } from 'vitest';
import { getPublicStorageUrl } from './supabase';

describe('getPublicStorageUrl', () => {
  it('retorna null para valores vazios ou apenas espaços', () => {
    expect(getPublicStorageUrl('menu-media', null)).toBeNull();
    expect(getPublicStorageUrl('menu-media', undefined)).toBeNull();
    expect(getPublicStorageUrl('menu-media', '')).toBeNull();
    expect(getPublicStorageUrl('menu-media', '   ')).toBeNull();
  });

  it('mantém URLs absolutas HTTPS intactas mesmo com espaços ao redor', () => {
    const url = 'https://card-dig-nfc.davyybest123.workers.dev/catalog/adega-do-jota/combo-gin.jpg';
    expect(getPublicStorageUrl('menu-media', url)).toBe(url);
    expect(getPublicStorageUrl('menu-media', `  ${url}  `)).toBe(url);
  });

  it('mantém caminhos absolutos iniciados por barra e normaliza prefixo catalog/', () => {
    expect(getPublicStorageUrl('menu-media', '/catalog/adega-do-jota/combo-gin.jpg')).toBe(
      '/catalog/adega-do-jota/combo-gin.jpg'
    );
    expect(getPublicStorageUrl('menu-media', 'catalog/adega-do-jota/combo-gin.jpg')).toBe(
      '/catalog/adega-do-jota/combo-gin.jpg'
    );
  });

  it('delega caminhos relativos do bucket para o Supabase Storage', () => {
    const result = getPublicStorageUrl('menu-media', 'store-id/products/foto.webp');
    expect(result).toContain('/storage/v1/object/public/menu-media/store-id/products/foto.webp');
  });
});
