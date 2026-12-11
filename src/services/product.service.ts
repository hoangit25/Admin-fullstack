import { api } from "../utils/api";
import type {
  Product,
  ProductCategory,
  GetProductsParams,
  GetProductsResponse,
  CreateProductInput,
  UpdateProductInput,
} from "../types/product.type";

const toSlug = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const asCategoryRef = (value: unknown): { id?: string; name?: string } => {
  if (!value) return {};
  if (typeof value === "string") return { id: value };
  if (typeof value === "object") {
    const category = value as { _id?: string; id?: string; name?: string };
    const id = category._id || category.id;
    return { id: id ? String(id) : undefined, name: category.name };
  }
  return {};
};

export const productService = {
  getProducts: async (params?: GetProductsParams): Promise<GetProductsResponse> => {
    try {
      const res = await api.get<Product[]>("/products", params);
      const data = res?.data || (res as any);
      const meta = res?.meta;

      const rawProducts: any[] = Array.isArray(data)
        ? data
        : Array.isArray((data as any)?.items)
        ? (data as any).items
        : [];

      // API stores the relation as `category` (id or populated { _id, name, slug }).
      // The page reads `categoryId` / `categoryName`, so map it here.
      const products: Product[] = rawProducts.map((p) => {
        const category = asCategoryRef(p.categoryId ?? p.category);
        return {
          ...p,
          id: p._id || p.id,
          categoryId: category.id || p.categoryId,
          categoryName: p.categoryName || category.name,
        };
      });

      return {
        products,
        meta: meta || {
          totalItems: products.length,
          page: params?.page || 1,
          limit: params?.limit || 10,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        },
      };
    } catch (error) {
      console.error("Failed to fetch products:", error);
      return {
        products: [],
        meta: {
          totalItems: 0,
          page: params?.page || 1,
          limit: params?.limit || 10,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        },
      };
    }
  },

  getProductById: async (id: string): Promise<Product> => {
    const res = await api.get<Product>(`/products/${id}`);
    return res.data;
  },

  createProduct: async (data: CreateProductInput): Promise<Product> => {
    const res = await api.post<Product>("/products", data);
    return res.data;
  },

  updateProduct: async (id: string, data: UpdateProductInput): Promise<Product> => {
    const res = await api.put<Product>(`/products/${id}`, data);
    return res.data;
  },

  deleteProduct: async (id: string): Promise<{ id: string }> => {
    const res = await api.delete<{ id: string }>(`/products/${id}`);
    return res.data;
  },

  getCategories: async (): Promise<ProductCategory[]> => {
    const res = await api.get<ProductCategory[] | { items?: ProductCategory[]; categories?: ProductCategory[] }>(
      "/categories"
    );
    const data = res?.data || (res as any);
    const raw: any[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.categories)
      ? data.categories
      : [];

    return raw
      .map((category) => {
        const id = category?._id || category?.id;
        if (!id || !category?.name) return null;
        return {
          ...category,
          _id: String(id),
          name: String(category.name),
          slug: category.slug || toSlug(String(category.name)),
        } as ProductCategory;
      })
      .filter((category): category is ProductCategory => category !== null);
  },

  uploadImages: async (files: File[]): Promise<string[]> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("images", file);
    });
    const res = await api.post<{ urls: Array<string | { url?: string }> }>(
      "/products/upload-images",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    const rawUrls = res?.data?.urls || [];
    return rawUrls
      .map((item) => (typeof item === "string" ? item : item?.url || ""))
      .filter(Boolean);
  },

  createCategory: async (data: {
    name: string;
    description?: string;
    image?: string;
    slug?: string;
  }): Promise<ProductCategory> => {
    const slug = data.slug || toSlug(data.name);
    const res = await api.post<ProductCategory>("/categories", {
      ...data,
      slug,
    });
    return res.data;
  },

  deleteCategory: async (id: string): Promise<{ id: string }> => {
    const res = await api.delete<{ id: string }>(`/categories/${id}`);
    return res.data;
  },
};
