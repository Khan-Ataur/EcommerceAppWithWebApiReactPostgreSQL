import type { ProductDto, ProductImageDto } from '../types/api';

const API_HOST = 'http://localhost:5000';

// Returns a fully-qualified URL for a product image.
// - http(s):// urls pass through unchanged
// - relative /uploads/* paths get the API host prepended
// - empty/null returns ''
export function imageUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${API_HOST}${url}`;
  return url;
}

type ProductLike = Partial<ProductDto> & {
  Images?: ProductImageDto[];
  ImageUrl?: string;
};

// Pick the first image url for a product (Images[] preferred, fall back to ImageUrl)
export function primaryImage(product: ProductLike | null | undefined): string {
  if (!product) return '';
  const list = product.images ?? product.Images;
  if (Array.isArray(list) && list.length > 0) {
    const first = list[0] as ProductImageDto & { Url?: string };
    return imageUrl(first.url ?? first.Url);
  }
  return imageUrl(product.imageUrl ?? product.ImageUrl);
}

// Get all image urls for gallery use
export function allImages(product: ProductLike | null | undefined): string[] {
  if (!product) return [];
  const list = product.images ?? product.Images;
  if (Array.isArray(list) && list.length > 0) {
    return list.map((i) => imageUrl((i as ProductImageDto & { Url?: string }).url ?? (i as ProductImageDto & { Url?: string }).Url));
  }
  const single = imageUrl(product.imageUrl ?? product.ImageUrl);
  return single ? [single] : [];
}
