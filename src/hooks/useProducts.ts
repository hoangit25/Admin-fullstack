import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { productService } from "../services/product.service";
import type {
  GetProductsParams,
  CreateProductInput,
  UpdateProductInput,
} from "../types/product.type";

export const productQueryKeys = {
  all: ["products"] as const,
  lists: () => [...productQueryKeys.all, "list"] as const,
  list: (params: GetProductsParams) => [...productQueryKeys.lists(), params] as const,
  details: () => [...productQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...productQueryKeys.details(), id] as const,
  categories: ["categories"] as const,
};

// 1. Hook lấy danh sách sản phẩm phân trang & bộ lọc
export function useProductsQuery(params: GetProductsParams = {}) {
  return useQuery({
    queryKey: productQueryKeys.list(params),
    queryFn: () => productService.getProducts(params),
    placeholderData: (previousData) => previousData, // Giữ dữ liệu cũ tránh nhấp nháy UI
  });
}

// 2. Hook lấy chi tiết sản phẩm theo ID
export function useProductDetailQuery(id?: string) {
  return useQuery({
    queryKey: productQueryKeys.detail(id || ""),
    queryFn: () => productService.getProductById(id!),
    enabled: !!id,
  });
}

// 3. Hook lấy danh mục sản phẩm
export function useCategoriesQuery() {
  return useQuery({
    queryKey: productQueryKeys.categories,
    queryFn: () => productService.getCategories(),
    staleTime: 1000 * 60 * 5, // Cache 5 phút
  });
}

// 4. Mutation Tạo sản phẩm mới
export function useCreateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateProductInput) => productService.createProduct(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productQueryKeys.all });
    },
  });
}

// 5. Mutation Cập nhật sản phẩm
export function useUpdateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateProductInput }) =>
      productService.updateProduct(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productQueryKeys.all });
    },
  });
}

// 6. Mutation Xóa sản phẩm
export function useDeleteProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => productService.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productQueryKeys.all });
    },
  });
}

// 7. Mutation Nhân bản sản phẩm
export function useDuplicateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (product: any) => {
      const duplicatedData: CreateProductInput = {
        name: `${product.name} (Bản sao)`,
        categoryId:
          typeof product.categoryId === "object"
            ? product.categoryId._id
            : product.categoryId ||
              (typeof product.category === "object"
                ? product.category?._id
                : product.category),
        price: product.price,
        originalPrice: product.originalPrice,
        costPrice: product.costPrice,
        stock: product.stock,
        unit: product.unit,
        description: product.description,
        brand: product.brand,
        image: product.image,
        images: product.images,
        status: "DRAFT",
      };
      return productService.createProduct(duplicatedData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productQueryKeys.all });
    },
  });
}

// 8. Mutation Upload ảnh lên Cloudinary
export function useUploadProductImagesMutation() {
  return useMutation({
    mutationFn: (files: File[]) => productService.uploadImages(files),
  });
}

// 9. Mutation Tạo danh mục mới
export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { name: string; description?: string; image?: string }) =>
      productService.createCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productQueryKeys.categories });
    },
  });
}

// 9. Mutation Xóa danh mục
export function useDeleteCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => productService.deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productQueryKeys.categories });
    },
  });
}
