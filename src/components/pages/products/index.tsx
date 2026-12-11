import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  Archive,
  Box,
  Search,
  ChevronDown,
  MoreVertical,
  Edit,
  Trash2,
  Copy,
  Plus,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  FolderPlus,
  Upload,
  Image as ImageIcon,
} from "lucide-react";
import type {
  Product,
  ProductStatus,
} from "../../../types/product.type";
import {
  useProductsQuery,
  useCategoriesQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useDuplicateProductMutation,
  useUploadProductImagesMutation,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
} from "../../../hooks/useProducts";

type ActiveTab = "san-pham" | "danh-muc";

const formatPrice = (price: number = 0) =>
  new Intl.NumberFormat("vi-VN").format(price);

// Fallback image khi sản phẩm chưa có ảnh hoặc link ảnh lỗi
const FALLBACK_IMAGE = "/local-assets/asset_1cecf9f8c065dbc22780bcbb.png";

// ==================== PRODUCT ROW COMPONENT ====================

interface ProductRowProps {
  product: Product;
  selected: boolean;
  categoryName: string;
  onSelect: (id: string) => void;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
  onDuplicate: (product: Product) => void;
}

const ProductRow = React.memo(function ProductRow({
  product,
  selected,
  categoryName,
  onSelect,
  onEdit,
  onDelete,
  onDuplicate,
}: ProductRowProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [menuUp, setMenuUp] = useState(false);
  const [imgSrc, setImgSrc] = useState(product.image || FALLBACK_IMAGE);

  const menuRef = useRef<HTMLDivElement>(null);
  const productId = product._id || (product.id as string);
  const sku = product.sku || `SP-${productId.slice(-6).toUpperCase()}`;
  const unit = product.unit || "Cái";

  useEffect(() => {
    setImgSrc(product.image || FALLBACK_IMAGE);
  }, [product.image]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showMenu]);

  const toggleMenu = () => {
    if (!showMenu && menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setMenuUp(spaceBelow < 190);
    }
    setShowMenu((prev) => !prev);
  };

  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-gray-100 px-3 py-3 transition-colors sm:grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(55px,0.6fr)_minmax(90px,1fr)_minmax(55px,0.6fr)_40px] sm:gap-3 sm:px-4 ${
        selected ? "bg-green-50/50" : "bg-white hover:bg-gray-50"
      }`}
    >
      {/* Product Info */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onSelect(productId)}
          aria-label={`Chọn ${product.name}`}
          className="h-4 w-4 shrink-0 cursor-pointer rounded border-gray-300 accent-green-600"
        />

        <img
          src={imgSrc}
          alt={product.name}
          onError={() => setImgSrc(FALLBACK_IMAGE)}
          className="h-9 w-9 shrink-0 rounded-md object-cover sm:h-10 sm:w-10 border border-gray-100 bg-gray-50"
        />

        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-gray-800" title={product.name}>
            {product.name}
          </p>

          <p className="mt-0.5 truncate text-xs text-gray-400">
            SKU: {sku}
          </p>

          {/* Mobile Information */}
          <div className="mt-1 flex min-w-0 items-center gap-1.5 sm:hidden">
            <span className="max-w-[120px] truncate text-xs text-gray-500">
              {categoryName}
            </span>

            <span className="text-gray-300">•</span>

            <span className="text-xs text-gray-500">{unit}</span>
          </div>
        </div>
      </div>

      {/* Category */}
      <div className="hidden min-w-0 sm:block">
        <span
          className="block max-w-full truncate rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-600"
          title={categoryName}
        >
          {categoryName}
        </span>
      </div>

      {/* Unit */}
      <div className="hidden text-sm text-gray-600 sm:block">{unit}</div>

      {/* Selling Price */}
      <div className="text-right">
        <p className="text-sm font-medium text-gray-800">
          {formatPrice(product.price)}
        </p>

        <p className="mt-0.5 text-[11px] text-gray-400 sm:hidden">Giá bán</p>
      </div>

      {/* Stock */}
      <div className="hidden text-right sm:block">
        <span
          className={`text-sm font-medium ${
            product.stock <= 5 ? "text-red-500 font-semibold" : "text-gray-700"
          }`}
        >
          {product.stock}
        </span>
      </div>

      {/* Actions */}
      <div className="relative flex justify-end" ref={menuRef}>
        <button
          type="button"
          onClick={toggleMenu}
          aria-label="Thao tác sản phẩm"
          aria-expanded={showMenu}
          className={`rounded-lg p-2 transition-colors ${
            showMenu
              ? "bg-gray-100 text-gray-700"
              : "text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          }`}
        >
          <MoreVertical size={19} />
        </button>

        {showMenu && (
          <div
            className={`absolute right-0 z-50 w-48 overflow-hidden rounded-xl border border-gray-100 bg-white p-1.5 shadow-xl ${
              menuUp ? "bottom-full mb-2" : "top-full mt-2"
            }`}
          >
            <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Quản lý sản phẩm
            </p>

            <button
              type="button"
              onClick={() => {
                onEdit(product);
                setShowMenu(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Edit size={16} className="text-gray-500" />
              <span>Chỉnh sửa sản phẩm</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onDuplicate(product);
                setShowMenu(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Copy size={16} className="text-gray-500" />
              <span>Nhân bản sản phẩm</span>
            </button>

            <div className="my-1 border-t border-gray-100" />

            <button
              type="button"
              onClick={() => {
                onDelete(productId);
                setShowMenu(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
            >
              <Trash2 size={16} />
              <span>Xóa sản phẩm</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

// ==================== MAIN PAGE COMPONENT ====================

export default function ProductsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("san-pham");

  // Query & Filter States
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("");

  // Selections
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pendingProductFiles, setPendingProductFiles] = useState<Record<string, File>>({});
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDesc, setNewCategoryDesc] = useState("");
  const [newCategoryImage, setNewCategoryImage] = useState("");
  const [pendingCategoryFile, setPendingCategoryFile] = useState<File | null>(null);

  // Product Form State
  const [formData, setFormData] = useState({
    name: "",
    categoryId: "",
    price: 0,
    originalPrice: 0,
    stock: 0,
    unit: "Cái",
    sku: "",
    description: "",
    brand: "",
    image: "",
    images: [] as string[],
    status: "ACTIVE" as ProductStatus,
  });

  // Toast
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [search]);

  // ==================== TANSTACK QUERY ====================

  const {
    data: categories = [],
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
    error: categoriesError,
    refetch: refetchCategories,
  } = useCategoriesQuery();

  const {
    data: productsData,
    isLoading: isProductsLoading,
    isFetching,
    refetch: refetchProducts,
  } = useProductsQuery({
    page,
    limit,
    keyword: debouncedSearch || undefined,
    categoryId: categoryFilter && categoryFilter !== "all" ? categoryFilter : undefined,
    status: visibilityFilter && visibilityFilter !== "all" ? visibilityFilter : undefined,
    sortBy: "_id",
    sortOrder: "desc",
  });

  const products = useMemo(() => productsData?.products || [], [productsData?.products]);
  const pagination = productsData?.meta || {
    totalItems: products.length,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };

  // Mutations
  const createProductMutation = useCreateProductMutation();
  const updateProductMutation = useUpdateProductMutation();
  const deleteProductMutation = useDeleteProductMutation();
  const duplicateProductMutation = useDuplicateProductMutation();
  const uploadImagesMutation = useUploadProductImagesMutation();
  const createCategoryMutation = useCreateCategoryMutation();
  const deleteCategoryMutation = useDeleteCategoryMutation();

  const isMutating =
    createProductMutation.isPending ||
    updateProductMutation.isPending ||
    deleteProductMutation.isPending ||
    duplicateProductMutation.isPending ||
    createCategoryMutation.isPending ||
    deleteCategoryMutation.isPending;

  // Map category ID to Category Name
  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => {
      map.set(c._id, c.name);
      if (c.slug) map.set(c.slug, c.name);
    });
    return map;
  }, [categories]);

  const getCategoryName = (product: Product): string => {
    if (product.categoryName) return product.categoryName;

    const raw = product.categoryId ?? product.category;
    if (!raw) return "Chưa phân loại";
    if (typeof raw === "object") {
      return raw.name || categoryMap.get(String(raw._id)) || "Chưa phân loại";
    }
    return categoryMap.get(String(raw)) || "Chưa phân loại";
  };

  // ==================== SELECTION LOGIC ====================

  const allSelected =
    products.length > 0 &&
    products.every((p) => selectedIds.includes(p._id || (p.id as string)));

  const handleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p._id || (p.id as string)));
    }
  };

  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // ==================== ACTIONS ====================

  const clearPendingProductFiles = (filesMap: Record<string, File> = pendingProductFiles) => {
    Object.keys(filesMap).forEach((url) => URL.revokeObjectURL(url));
    setPendingProductFiles({});
  };

  const closeProductModal = () => {
    clearPendingProductFiles();
    setProductModalOpen(false);
  };

  const closeCategoryModal = () => {
    if (pendingCategoryFile && newCategoryImage) {
      URL.revokeObjectURL(newCategoryImage);
    }
    setPendingCategoryFile(null);
    setNewCategoryImage("");
    setCategoryModalOpen(false);
  };

  const handleOpenCreateModal = () => {
    clearPendingProductFiles();
    setEditingProduct(null);
    setFormData({
      name: "",
      categoryId: categories[0]?._id || "",
      price: 0,
      originalPrice: 0,
      stock: 10,
      unit: "Cái",
      sku: "",
      description: "",
      brand: "",
      image: "",
      images: [],
      status: "ACTIVE",
    });
    setProductModalOpen(true);
  };

  const handleEdit = (product: Product) => {
    clearPendingProductFiles();
    setEditingProduct(product);
    const rawCategory = product.categoryId ?? product.category;
    const catId =
      rawCategory && typeof rawCategory === "object"
        ? rawCategory._id
        : rawCategory || categories[0]?._id || "";

    const initialImages =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.image
        ? [product.image]
        : [];

    setFormData({
      name: product.name || "",
      categoryId: catId,
      price: product.price || 0,
      originalPrice: product.originalPrice || 0,
      stock: product.stock || 0,
      unit: product.unit || "Cái",
      sku: product.sku || "",
      description: product.description || "",
      brand: product.brand || "",
      image: product.image || initialImages[0] || "",
      images: initialImages,
      status: product.status || "ACTIVE",
    });
    setProductModalOpen(true);
  };

  const handleProductImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 10 - formData.images.length);
    if (remainingSlots === 0) {
      showToast("Tối đa 10 ảnh cho mỗi sản phẩm", "error");
      return;
    }

    const filesToPreview = files.slice(0, remainingSlots);
    const nextPending: Record<string, File> = {};
    const previewUrls = filesToPreview.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      nextPending[previewUrl] = file;
      return previewUrl;
    });

    setPendingProductFiles((prev) => ({ ...prev, ...nextPending }));
    setFormData((prev) => {
      const merged = [...prev.images, ...previewUrls];
      return {
        ...prev,
        image: prev.image || merged[0] || "",
        images: merged,
      };
    });
  };

  const handleRemoveProductImage = (urlToRemove: string) => {
    if (pendingProductFiles[urlToRemove]) {
      URL.revokeObjectURL(urlToRemove);
      setPendingProductFiles((prev) => {
        const next = { ...prev };
        delete next[urlToRemove];
        return next;
      });
    }
    setFormData((prev) => {
      const nextImages = prev.images.filter((url) => url !== urlToRemove);
      const nextPrimary =
        prev.image === urlToRemove ? nextImages[0] || "" : prev.image;
      return {
        ...prev,
        image: nextPrimary,
        images: nextImages,
      };
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast("Vui lòng nhập tên sản phẩm", "error");
      return;
    }
    if (!formData.categoryId) {
      showToast("Vui lòng chọn danh mục", "error");
      return;
    }

    try {
      let resolvedImages = [...formData.images];
      let resolvedPrimary = formData.image.trim();

      const pendingUrls = resolvedImages.filter((url) =>
        Boolean(pendingProductFiles[url])
      );

      if (pendingUrls.length > 0) {
        const filesToUpload = pendingUrls.map((url) => pendingProductFiles[url]);
        const uploadedUrls = await uploadImagesMutation.mutateAsync(filesToUpload);
        if (uploadedUrls.length !== pendingUrls.length) {
          showToast("Không nhận đủ đường dẫn ảnh từ Cloudinary", "error");
          return;
        }

        const urlMap: Record<string, string> = {};
        pendingUrls.forEach((blobUrl, idx) => {
          urlMap[blobUrl] = uploadedUrls[idx];
          URL.revokeObjectURL(blobUrl);
        });

        resolvedImages = resolvedImages.map((url) => urlMap[url] || url);
        if (resolvedPrimary && urlMap[resolvedPrimary]) {
          resolvedPrimary = urlMap[resolvedPrimary];
        }

        setPendingProductFiles((prev) => {
          const next = { ...prev };
          pendingUrls.forEach((blobUrl) => delete next[blobUrl]);
          return next;
        });
        setFormData((prev) => ({
          ...prev,
          image: resolvedPrimary || resolvedImages[0] || "",
          images: resolvedImages,
        }));
      }

      const primaryImage = resolvedPrimary || resolvedImages[0] || "";
      const allImages =
        resolvedImages.length > 0
          ? resolvedImages
          : primaryImage
          ? [primaryImage]
          : [];

      const payload = {
        ...formData,
        image: primaryImage || undefined,
        images: allImages,
      };

      if (editingProduct) {
        const id = editingProduct._id || (editingProduct.id as string);
        await updateProductMutation.mutateAsync({
          id,
          data: payload,
        });
        showToast(`Đã cập nhật sản phẩm "${formData.name}" thành công!`);
      } else {
        await createProductMutation.mutateAsync(payload);
        showToast(`Đã tạo sản phẩm "${formData.name}" thành công!`);
      }
      closeProductModal();
    } catch (err: any) {
      showToast(err.message || "Lưu sản phẩm thất bại", "error");
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm("Bạn có chắc chắn muốn xóa sản phẩm này?");
    if (!confirmed) return;

    try {
      await deleteProductMutation.mutateAsync(id);
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      showToast("Đã xóa sản phẩm thành công!");
    } catch (err: any) {
      showToast(err.message || "Xóa sản phẩm thất bại", "error");
    }
  };

  const handleDuplicate = async (product: Product) => {
    try {
      await duplicateProductMutation.mutateAsync(product);
      showToast(`Đã nhân bản sản phẩm "${product.name}"!`);
    } catch (err: any) {
      showToast(err.message || "Nhân bản sản phẩm thất bại", "error");
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa ${selectedIds.length} sản phẩm đã chọn?`
    );
    if (!confirmed) return;

    try {
      for (const id of selectedIds) {
        await deleteProductMutation.mutateAsync(id);
      }
      setSelectedIds([]);
      showToast(`Đã xóa ${selectedIds.length} sản phẩm thành công!`);
    } catch (err: any) {
      showToast(err.message || "Xóa nhiều sản phẩm thất bại", "error");
    }
  };

  const handleCategoryImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (pendingCategoryFile && newCategoryImage) {
      URL.revokeObjectURL(newCategoryImage);
    }
    const previewUrl = URL.createObjectURL(file);
    setPendingCategoryFile(file);
    setNewCategoryImage(previewUrl);
  };

  const handleRemoveCategoryImage = () => {
    if (pendingCategoryFile && newCategoryImage) {
      URL.revokeObjectURL(newCategoryImage);
    }
    setPendingCategoryFile(null);
    setNewCategoryImage("");
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      showToast("Vui lòng nhập tên danh mục", "error");
      return;
    }
    try {
      let categoryImageUrl = newCategoryImage;
      if (pendingCategoryFile) {
        const urls = await uploadImagesMutation.mutateAsync([pendingCategoryFile]);
        if (!urls[0]) {
          showToast("Không nhận được đường dẫn ảnh từ Cloudinary", "error");
          return;
        }
        if (newCategoryImage) {
          URL.revokeObjectURL(newCategoryImage);
        }
        categoryImageUrl = urls[0];
        setNewCategoryImage(urls[0]);
        setPendingCategoryFile(null);
      }

      await createCategoryMutation.mutateAsync({
        name: newCategoryName.trim(),
        description: newCategoryDesc.trim() || undefined,
        image: categoryImageUrl || undefined,
      });
      showToast(`Đã tạo danh mục "${newCategoryName}" thành công!`);
      setNewCategoryName("");
      setNewCategoryDesc("");
      closeCategoryModal();
    } catch (err: any) {
      showToast(err.message || "Tạo danh mục thất bại", "error");
    }
  };

  const handleDeleteCategory = async (catId: string, catName: string) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa danh mục "${catName}"?`
    );
    if (!confirmed) return;

    try {
      await deleteCategoryMutation.mutateAsync(catId);
      showToast(`Đã xóa danh mục "${catName}"!`);
    } catch (err: any) {
      showToast(err.message || "Xóa danh mục thất bại", "error");
    }
  };

  return (
    <div className="flex min-h-full w-full flex-col bg-white">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-xl transition-all duration-300 ${
            toast.type === "success"
              ? "bg-slate-900/95 text-white border-slate-700"
              : "bg-red-900/95 text-red-100 border-red-700"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 size={18} className="text-emerald-400" />
          ) : (
            <AlertCircle size={18} className="text-red-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Section */}
      <div className="border-b border-gray-200 bg-white">
        <div className="px-4 pt-4 sm:px-6 sm:pt-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-gray-800 sm:text-xl">
                Hàng hóa
              </h1>
              {isFetching && !isProductsLoading && (
                <span className="flex items-center gap-1 text-[11px] font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-md animate-pulse">
                  <Loader2 size={12} className="animate-spin" /> Đang đồng bộ...
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => refetchProducts()}
              title="Tải lại dữ liệu"
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50"
            >
              <RefreshCw size={13} className={isFetching ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-5 overflow-x-auto sm:gap-8">
            <button
              type="button"
              onClick={() => setActiveTab("san-pham")}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-1 pb-3 text-sm font-medium transition-colors sm:text-base ${
                activeTab === "san-pham"
                  ? "active-tab border-green-500 text-green-600 font-semibold"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              <Box
                size={18}
                className={
                  activeTab === "san-pham" ? "text-green-600" : "text-gray-400"
                }
              />
              <span>Sản phẩm ({pagination.totalItems})</span>
            </button>

            <div className="mb-3 hidden h-6 w-px bg-gray-300 sm:block" />

            <button
              type="button"
              onClick={() => setActiveTab("danh-muc")}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-1 pb-3 text-sm font-medium transition-colors sm:text-base ${
                activeTab === "danh-muc"
                  ? "border-green-500 text-green-600 font-semibold"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              <Archive
                size={18}
                className={
                  activeTab === "danh-muc" ? "text-green-600" : "text-gray-400"
                }
              />
              <span>Danh mục ({categories.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      {activeTab === "san-pham" && (
        <div className="flex flex-col gap-4 bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Search and Filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
            {/* Search Input */}
            <div className="relative w-full sm:col-span-2 lg:w-72">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm kiếm mã SKU / Tên SP"
                className="block w-full rounded-md border border-gray-300 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-green-500 focus:ring-1 focus:ring-green-500"
              />
            </div>

            {/* Category Filter */}
            <div className="relative w-full lg:w-44">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="block w-full appearance-none rounded-md border border-gray-300 bg-white py-2.5 pl-3 pr-10 text-sm text-gray-600 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 cursor-pointer"
              >
                <option value="">Danh mục</option>
                <option value="all">Tất cả danh mục</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
            </div>

            {/* Visibility Filter */}
            <div className="relative w-full lg:w-40">
              <select
                value={visibilityFilter}
                onChange={(e) => {
                  setVisibilityFilter(e.target.value);
                  setPage(1);
                }}
                className="block w-full appearance-none rounded-md border border-gray-300 bg-white py-2.5 pl-3 pr-10 text-sm text-gray-600 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 cursor-pointer"
              >
                <option value="">Hiển thị</option>
                <option value="all">Tất cả</option>
                <option value="ACTIVE">Đang bán (ACTIVE)</option>
                <option value="DRAFT">Bản nháp (DRAFT)</option>
                <option value="OUT_OF_STOCK">Hết hàng</option>
                <option value="ARCHIVED">Lưu trữ</option>
              </select>

              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex w-full items-center gap-2 sm:w-auto">
            {/* Create Button Group */}
            <div className="flex min-w-0 flex-1 rounded-md shadow-sm sm:flex-none">
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="flex-1 rounded-l-md border border-green-600 bg-green-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-green-700 sm:flex-none sm:px-4 cursor-pointer"
              >
                Tạo sản phẩm
              </button>

              <button
                type="button"
                onClick={handleOpenCreateModal}
                aria-label="Tùy chọn tạo sản phẩm"
                className="relative rounded-r-md border border-l border-green-600 bg-green-600 px-3 py-2.5 text-white transition hover:bg-green-700 cursor-pointer"
              >
                <ChevronDown size={16} />
              </button>
            </div>

            {/* More Actions (Bulk Delete) */}
            <button
              type="button"
              aria-label="Thao tác khác"
              onClick={handleDeleteSelected}
              disabled={selectedIds.length === 0 || isMutating}
              title={
                selectedIds.length > 0
                  ? `Xóa ${selectedIds.length} sản phẩm đã chọn`
                  : "Chọn sản phẩm để thao tác"
              }
              className="flex shrink-0 items-center justify-center rounded-md bg-green-600 p-2.5 text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <MoreVertical size={19} />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="mx-3 mb-4 min-h-[350px] flex-1 rounded-t-lg bg-white shadow-sm sm:mx-4">
        {activeTab === "san-pham" ? (
          <div className="w-full rounded-t-lg">
            {/* Table Header Desktop */}
            <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(55px,0.6fr)_minmax(90px,1fr)_minmax(55px,0.6fr)_40px] items-center gap-3 border-b border-gray-200 bg-gray-50 px-4 py-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 sm:grid">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={handleSelectAll}
                  aria-label="Chọn tất cả sản phẩm"
                  className="h-4 w-4 cursor-pointer accent-green-600"
                />
                <span>Sản phẩm</span>
              </div>

              <div>Danh mục</div>

              <div>Đơn vị</div>

              <div className="text-right">Giá bán</div>

              <div className="text-right">Tồn kho</div>

              <div />
            </div>

            {/* Mobile Header */}
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3 sm:hidden">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={handleSelectAll}
                  aria-label="Chọn tất cả sản phẩm"
                  className="h-4 w-4 cursor-pointer accent-green-600"
                />

                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Danh sách sản phẩm
                </span>
              </div>

              <span className="text-xs text-gray-400">
                {products.length} sản phẩm
              </span>
            </div>

            {/* Loading Skeleton */}
            {isProductsLoading ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center p-8 text-center">
                <Loader2 size={32} className="animate-spin text-green-600 mb-3" />
                <p className="text-sm font-medium text-gray-600">
                  Đang tải dữ liệu sản phẩm từ database...
                </p>
              </div>
            ) : products.length > 0 ? (
              /* Product List */
              products.map((product) => (
                <ProductRow
                  key={product._id || product.id}
                  product={product}
                  categoryName={getCategoryName(product)}
                  selected={selectedIds.includes(product._id || (product.id as string))}
                  onSelect={handleSelect}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onDuplicate={handleDuplicate}
                />
              ))
            ) : (
              /* Empty State */
              <div className="flex min-h-[300px] flex-col items-center justify-center px-4 text-center">
                <Box size={40} className="mb-3 text-gray-300" />

                <p className="text-sm font-medium text-gray-600">
                  Không tìm thấy sản phẩm
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  Thử thay đổi từ khóa hoặc bộ lọc tìm kiếm
                </p>
              </div>
            )}

            {/* Footer with Pagination */}
            {products.length > 0 && (
              <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <span>
                    Hiển thị <b>{products.length}</b> trên tổng số{" "}
                    <b>{pagination.totalItems}</b> sản phẩm
                  </span>
                  {selectedIds.length > 0 && (
                    <span className="font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded">
                      Đã chọn {selectedIds.length}
                    </span>
                  )}
                </div>

                {/* Pagination Controls */}
                {pagination.totalPages > 1 && (
                  <div className="flex items-center gap-1.5 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={!pagination.hasPrevPage}
                      className="flex h-8 w-8 items-center justify-center rounded border border-gray-200 text-gray-600 transition hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronLeft size={16} />
                    </button>

                    <span className="px-2 text-xs font-medium text-gray-700">
                      Trang {pagination.page} / {pagination.totalPages}
                    </span>

                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                      disabled={!pagination.hasNextPage}
                      className="flex h-8 w-8 items-center justify-center rounded border border-gray-200 text-gray-600 transition hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* ==================== DANH MỤC TAB ==================== */
          <div className="w-full p-4 sm:p-6">
            <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-gray-800">
                  Danh mục sản phẩm
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Quản lý danh sách các danh mục hàng hóa trong hệ thống
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCategoryModalOpen(true)}
                className="flex items-center gap-2 rounded-lg bg-green-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-green-700 cursor-pointer self-start sm:self-auto"
              >
                <Plus size={16} />
                <span>Thêm danh mục mới</span>
              </button>
            </div>

            {isCategoriesLoading ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center text-center">
                <Loader2 size={28} className="animate-spin text-green-600 mb-2" />
                <p className="text-xs text-gray-500">Đang tải danh mục...</p>
              </div>
            ) : isCategoriesError ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center text-center">
                <AlertCircle size={32} className="mb-2 text-red-500" />
                <p className="text-sm font-medium text-red-600">
                  Không thể tải danh mục: {categoriesError?.message || "Lỗi không xác định"}
                </p>
                <button
                  type="button"
                  onClick={() => refetchCategories()}
                  className="mt-3 text-xs font-semibold text-green-600 hover:underline cursor-pointer"
                >
                  Thử tải lại
                </button>
              </div>
            ) : categories.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-gray-100">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-[11px] font-semibold uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Tên danh mục</th>
                      <th className="px-4 py-3">Slug (Đường dẫn)</th>
                      <th className="px-4 py-3">Mô tả</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {categories.map((cat) => (
                      <tr key={cat._id} className="hover:bg-gray-50/80 transition-colors">
                        <td className="px-4 py-3 font-medium text-gray-800">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-green-700 font-bold text-xs">
                              {(cat.name || "?").charAt(0).toUpperCase()}
                            </span>
                            <span>{cat.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">
                          {cat.slug}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate">
                          {cat.description || "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat._id, cat.name)}
                            title="Xóa danh mục"
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition cursor-pointer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex min-h-[250px] flex-col items-center justify-center text-center">
                <Archive size={40} className="mb-3 text-gray-300" />
                <p className="text-sm font-medium text-gray-600">
                  Chưa có danh mục nào
                </p>
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(true)}
                  className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-green-600 hover:underline cursor-pointer"
                >
                  <Plus size={14} /> Thêm danh mục đầu tiên
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================== CREATE / EDIT PRODUCT MODAL ==================== */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-800">
                {editingProduct ? "Chỉnh sửa sản phẩm" : "Tạo sản phẩm mới"}
              </h3>
              <button
                type="button"
                onClick={closeProductModal}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Tên sản phẩm <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Nhập tên sản phẩm..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Danh mục <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Trạng thái
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value as ProductStatus })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 cursor-pointer"
                  >
                    <option value="ACTIVE">Đang bán (ACTIVE)</option>
                    <option value="DRAFT">Bản nháp (DRAFT)</option>
                    <option value="OUT_OF_STOCK">Hết hàng (OUT_OF_STOCK)</option>
                    <option value="ARCHIVED">Lưu trữ (ARCHIVED)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Giá bán (₫) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({ ...formData, price: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Giá gốc (₫)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.originalPrice}
                    onChange={(e) =>
                      setFormData({ ...formData, originalPrice: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Tồn kho
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.stock}
                    onChange={(e) =>
                      setFormData({ ...formData, stock: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Mã SKU (Tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="VD: SP-001..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Đơn vị tính
                  </label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    placeholder="Cái, Hộp, Bộ..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-gray-700">
                    Hình ảnh sản phẩm (Cloudinary)
                  </label>
                  <span className="text-[11px] text-gray-400">
                    {formData.images.length}/10 ảnh
                  </span>
                </div>

                {/* Upload Button */}
                <label className="flex items-center justify-center gap-2 w-full rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/70 px-4 py-3 text-xs font-medium text-gray-600 hover:border-green-500 hover:bg-green-50/40 hover:text-green-700 transition cursor-pointer">
                  {uploadImagesMutation.isPending ? (
                    <>
                      <Loader2 size={16} className="animate-spin text-green-600" />
                      <span>Đang tải ảnh lên Cloudinary...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={16} />
                      <span>Chọn ảnh từ máy (tối đa 10 ảnh)</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadImagesMutation.isPending || formData.images.length >= 10}
                    onChange={handleProductImageUpload}
                    className="hidden"
                  />
                </label>

                {/* Preview Grid */}
                {formData.images.length > 0 && (
                  <div className="mt-3 grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                    {formData.images.map((url, idx) => {
                      const isPrimary = formData.image === url || (!formData.image && idx === 0);
                      return (
                        <div
                          key={`${url}-${idx}`}
                          className={`group relative aspect-square rounded-lg overflow-hidden border-2 ${
                            isPrimary ? "border-green-500" : "border-gray-200"
                          }`}
                        >
                          <img
                            src={url}
                            alt={`Product ${idx + 1}`}
                            className="h-full w-full object-cover cursor-pointer"
                            onClick={() => setFormData((prev) => ({ ...prev, image: url }))}
                            title="Nhấn để đặt làm ảnh đại diện"
                          />
                          {isPrimary && (
                            <span className="absolute bottom-1 left-1 rounded bg-green-600/90 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                              Chính
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveProductImage(url)}
                            className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition hover:bg-red-600 cursor-pointer"
                            title="Xóa ảnh"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Mô tả sản phẩm
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Mô tả chi tiết sản phẩm..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={closeProductModal}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isMutating || uploadImagesMutation.isPending}
                  className="flex items-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition cursor-pointer disabled:opacity-50"
                >
                  {(isMutating || uploadImagesMutation.isPending) && (
                    <Loader2 size={14} className="animate-spin" />
                  )}
                  <span>{editingProduct ? "Lưu thay đổi" : "Tạo sản phẩm"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== CREATE CATEGORY MODAL ==================== */}
      {categoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <FolderPlus size={18} className="text-green-600" />
                <h3 className="text-base font-bold text-gray-800">
                  Thêm danh mục mới
                </h3>
              </div>
              <button
                type="button"
                onClick={closeCategoryModal}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Tên danh mục <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Ví dụ: Giày thể thao, Đồ công nghệ..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Ảnh danh mục (Cloudinary)
                </label>
                <div className="flex items-center gap-3">
                  {newCategoryImage ? (
                    <div className="relative h-16 w-16 shrink-0 rounded-lg overflow-hidden border border-gray-200">
                      <img
                        src={newCategoryImage}
                        alt="Category preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveCategoryImage}
                        className="absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-red-600 cursor-pointer"
                        title="Xóa ảnh"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 text-gray-400">
                      <ImageIcon size={20} />
                    </div>
                  )}

                  <label className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50/70 px-3 py-2.5 text-xs font-medium text-gray-600 hover:border-green-500 hover:bg-green-50/40 hover:text-green-700 transition cursor-pointer">
                    {uploadImagesMutation.isPending ? (
                      <>
                        <Loader2 size={15} className="animate-spin text-green-600" />
                        <span>Đang tải lên...</span>
                      </>
                    ) : (
                      <>
                        <Upload size={15} />
                        <span>{newCategoryImage ? "Đổi ảnh khác" : "Chọn ảnh danh mục"}</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadImagesMutation.isPending}
                      onChange={handleCategoryImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Mô tả danh mục
                </label>
                <textarea
                  rows={3}
                  value={newCategoryDesc}
                  onChange={(e) => setNewCategoryDesc(e.target.value)}
                  placeholder="Mô tả ngắn về danh mục..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={closeCategoryModal}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={createCategoryMutation.isPending || uploadImagesMutation.isPending}
                  className="flex items-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition cursor-pointer disabled:opacity-50"
                >
                  {(createCategoryMutation.isPending || uploadImagesMutation.isPending) && (
                    <Loader2 size={14} className="animate-spin" />
                  )}
                  <span>Tạo danh mục</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
