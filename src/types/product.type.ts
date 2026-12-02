export interface ProductCategory {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parentId?: string | null;
  position?: number;
  isActive?: boolean;
}

export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'OUT_OF_STOCK' | 'ARCHIVED';

export interface ProductAttribute {
  name: string;
  value: string;
}

export interface ProductDimensions {
  length?: number;
  width?: number;
  height?: number;
}

export interface Product {
  _id: string;
  id?: string | number; // compatibility
  name: string;
  slug: string;
  sku?: string;
  description?: string;
  brand?: string;
  image: string;
  images?: string[];
  categoryId: string | ProductCategory;
  /** Raw field from the product API (`category`), before it is normalized to categoryId. */
  category?: string | ProductCategory;
  categoryName?: string;
  unit?: string;
  price: number;
  originalPrice?: number;
  costPrice?: number;
  discount?: number;
  stock: number;
  available?: number;
  sold?: number;
  rating?: number;
  ratingCount?: number;
  attributes?: ProductAttribute[];
  tags?: string[];
  weight?: number;
  dimensions?: ProductDimensions;
  status: ProductStatus;
  isFeatured?: boolean;
  isActive: boolean;
  deleted?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductPaginationMeta {
  totalItems: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface GetProductsParams {
  page?: number;
  limit?: number;
  keyword?: string;
  categoryId?: string;
  brand?: string;
  status?: string;
  inStock?: boolean;
  isFeatured?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface GetProductsResponse {
  products: Product[];
  meta: ProductPaginationMeta;
}

export interface CreateProductInput {
  name: string;
  categoryId: string;
  price: number;
  originalPrice?: number;
  costPrice?: number;
  stock?: number;
  unit?: string;
  sku?: string;
  description?: string;
  brand?: string;
  image?: string;
  images?: string[];
  status?: ProductStatus;
  isFeatured?: boolean;
}

export interface UpdateProductInput extends Partial<CreateProductInput> {
  isActive?: boolean;
}
