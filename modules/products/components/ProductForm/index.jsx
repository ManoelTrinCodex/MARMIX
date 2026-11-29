"use client";

import { useRef, useState, useCallback } from "react";
import {
  FiX,
  FiPlus,
  FiLayers,
  FiTag,
  FiDollarSign,
  FiPackage,
  FiHash,
  FiTruck,
  FiEye,
  FiArchive,
  FiSettings,
  FiHelpCircle,
  FiInfo,
  FiImage,
  FiCamera,
  FiUpload,
  FiTrash2,
  FiRefreshCw,
  FiEdit2,
  FiTrash,
  FiCheck,
} from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { discardTemporaryProductImage } from "../../services/productApiService";
import { createClient } from "@/libs/supabase/client";
import { toast } from "react-hot-toast";

const BUCKET = "trin-agent-catalog";

function getInitialValues(product, productPrompt) {
  return {
    categoryId: product?.category_id || "",
    sku: product?.sku || "",
    name: product?.name || "",
    description: product?.description || "",
    imagePath: product?.image_path || null,
    imageUrl: product?.image_url || "",
    price: product?.price === undefined ? "" : String(product.price),
    unitOfMeasure: product?.unit_of_measure || "un",
    measureValue:
      product?.measure_value === null || product?.measure_value === undefined
        ? ""
        : String(product.measure_value),
    status: product?.status || "unavailable",
    trackStock: Boolean(product?.track_stock),
    stockQuantity:
      product?.stock_quantity === undefined
        ? "0"
        : String(product.stock_quantity),
    zIndex: product?.z_index === undefined ? "0" : String(product.z_index),
    displayOrder:
      product?.display_order === undefined
        ? "0"
        : String(product.display_order),
    productPrompt: productPrompt || "",
  };
}

const STATUS_OPTIONS = [
  { value: "available", label: "Disponível" },
  { value: "unavailable", label: "Indisponível" },
  { value: "archived", label: "Arquivado" },
];

const UNIT_OPTIONS = [
  { value: "un", label: "Unidade (un)" },
  { value: "kg", label: "Quilograma (kg)" },
  { value: "g", label: "Grama (g)" },
  { value: "l", label: "Litro (l)" },
  { value: "ml", label: "Mililitro (ml)" },
  { value: "cx", label: "Caixa (cx)" },
  { value: "pct", label: "Pacote (pct)" },
];

function SectionHeader({ icon: Icon, title, description, className = "" }) {
  return (
    <div className={`mb-5 flex items-center gap-3 ${className}`}>
      {Icon && (
        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center">
          <Icon className="h-5 w-5 text-indigo-600" />
        </div>
      )}
      <div>
        <p className="text-sm font-bold text-slate-800">{title}</p>
        {description && (
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        )}
      </div>
    </div>
  );
}

function HelpTooltip({ message }) {
  return (
    <FiInfo
      className="h-3.5 w-3.5 text-slate-400 cursor-help"
      title={message}
    />
  );
}

// Componente de Upload de Imagem customizado para o ProductForm (maior e mais bonito)
function ProductImageUpload({ value, onChange, adminId, onUploadStateChange }) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const supabase = createClient();

  const getFilePathFromUrl = (url) => {
    if (!url || typeof url !== "string") return null;
    const marker = `${BUCKET}/`;
    const index = url.indexOf(marker);
    if (index !== -1) {
      return url.substring(index + marker.length);
    }
    return null;
  };

  const deleteFileFromStorage = async (fileUrl) => {
    const filePath = getFilePathFromUrl(fileUrl);
    if (!filePath) return;

    const { error } = await supabase.storage.from(BUCKET).remove([filePath]);

    if (error) {
      console.error("Erro ao remover arquivo do Storage:", error.message);
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;

    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];
    const isAllowedType = allowedMimeTypes.includes(file.type);

    if (!isAllowedType) {
      toast.error("Selecione uma imagem JPG, PNG ou WEBP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("A imagem excede o tamanho máximo de 5MB.");
      return;
    }

    setUploading(true);
    onUploadStateChange?.(true);

    let uploadedFilePath = null;
    try {
      if (value) {
        await deleteFileFromStorage(value);
      }

      const extensionByMimeType = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      };
      const fileExt =
        extensionByMimeType[file.type] || file.name.split(".").pop() || "png";
      const cleanFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const filePath = `${adminId}/products/${cleanFileName}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError) throw uploadError;
      uploadedFilePath = filePath;

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath);

      if (!data?.publicUrl)
        throw new Error("Não foi possível gerar a URL pública da imagem.");

      await onChange(data.publicUrl, filePath);
      uploadedFilePath = null;
      toast.success("Imagem atualizada com sucesso!");
    } catch (error) {
      if (uploadedFilePath) {
        try {
          await supabase.storage.from(BUCKET).remove([uploadedFilePath]);
        } catch (cleanupError) {
          console.error(
            "Não foi possível limpar o upload incompleto.",
            cleanupError,
          );
        }
      }
      console.error("Erro no upload da imagem:", error.message);
      toast.error(
        `Erro ao enviar imagem: ${error.message || "Falha na conexão"}`,
      );
    } finally {
      setUploading(false);
      onUploadStateChange?.(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (cameraInputRef.current) cameraInputRef.current.value = "";
    }
  };

  const handleRemoveImage = async (e) => {
    e.stopPropagation();
    if (!value) return;

    setUploading(true);
    onUploadStateChange?.(true);
    try {
      await deleteFileFromStorage(value);
      await onChange("", null);
      toast.success("Imagem removida do servidor!");
    } catch (error) {
      console.error("Erro ao remover imagem:", error);
      toast.error("Erro ao remover imagem do servidor.");
    } finally {
      setUploading(false);
      onUploadStateChange?.(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Área principal da imagem - maior e mais bonita */}
      <div className="relative">
        <div
          onClick={() => !uploading && fileInputRef.current?.click()}
          className="relative w-full aspect-square rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100 border-2 border-slate-200/80 shadow-sm flex flex-col items-center justify-center overflow-hidden transition-all duration-300 hover:shadow-lg hover:border-indigo-300/50 cursor-pointer group"
        >
          {value ? (
            <>
              <img
                src={value}
                alt={`Imagem do produto`}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-end p-4 gap-2">
                <FiUpload className="w-6 h-6 text-white animate-bounce" />
                <span className="text-sm font-semibold text-white uppercase tracking-wider">
                  Alterar imagem
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 gap-4 p-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
                <FiImage className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <span className="text-sm font-bold text-slate-700 block tracking-tight">
                  Adicionar imagem do produto
                </span>
                <span className="text-xs text-slate-500 block font-medium">
                  JPG, PNG ou WEBP · até 5 MB
                </span>
              </div>
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex items-center justify-center z-30">
              <div className="flex flex-col items-center gap-3">
                <FiRefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
                <span className="text-sm font-medium text-indigo-600">
                  Enviando imagem...
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Inputs Ocultos */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) =>
            e.target.files?.[0] && handleFileUpload(e.target.files[0])
          }
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
        />
        <input
          type="file"
          ref={cameraInputRef}
          onChange={(e) =>
            e.target.files?.[0] && handleFileUpload(e.target.files[0])
          }
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="hidden"
        />

        {/* Botão Câmera */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!uploading) cameraInputRef.current?.click();
          }}
          disabled={uploading}
          title="Tirar foto com a câmera"
          className="absolute bottom-4 right-4 w-12 h-12 rounded-xl bg-amber-500 hover:bg-amber-600 text-white flex items-center justify-center shadow-lg transition-all transform hover:scale-110 cursor-pointer border-2 border-white z-20 disabled:opacity-50"
        >
          <FiCamera className="w-5 h-5" />
        </button>

        {/* Botão Deletar */}
        {value && !uploading && (
          <button
            type="button"
            onClick={handleRemoveImage}
            title="Remover imagem do servidor"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-md transition-all transform hover:scale-110 cursor-pointer border-2 border-white z-20"
          >
            <FiTrash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="text-xs text-center text-slate-500">
        JPG, PNG ou WEBP · até 5 MB · Clique na imagem ou use os botões
      </p>
    </div>
  );
}

export function ProductForm({
  product,
  productPrompt,
  categories,
  adminId,
  onClose,
  onSave,
  onCreateCategory,
  onPartialSave,
  onCategoriesChange,
}) {
  const [values, setValues] = useState(() =>
    getInitialValues(product, productPrompt),
  );
  const [productId, setProductId] = useState(product?.id || null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [formError, setFormError] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  // Optimistic update for category name while saving
  const [optimisticCategoryName, setOptimisticCategoryName] = useState(null);
  const currentImagePathRef = useRef(product?.image_path || null);
  const originalImagePathRef = useRef(product?.image_path || null);

  const setField = useCallback((name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
  }, []);

  const removeTemporaryImage = useCallback(async (path) => {
    if (!path || path === originalImagePathRef.current) return true;

    try {
      await discardTemporaryProductImage(path);
    } catch (error) {
      console.error(
        "Não foi possível limpar uma imagem temporária do produto.",
        error,
      );
      toast.error("Uma imagem temporária não pôde ser removida do Storage.");
      return false;
    }

    return true;
  }, []);

  const handleImageChange = useCallback(
    async (url, path) => {
      const nextPath = path || null;
      const previousPath = currentImagePathRef.current;
      currentImagePathRef.current = nextPath;
      setValues((current) => ({
        ...current,
        imagePath: nextPath,
        imageUrl: url || "",
      }));

      if (
        previousPath &&
        previousPath !== originalImagePathRef.current &&
        previousPath !== nextPath
      ) {
        await removeTemporaryImage(previousPath);
      }
    },
    [removeTemporaryImage],
  );

  const handleClose = useCallback(async () => {
    if (isClosing || isUploadingImage || isSaving) return;
    setIsClosing(true);
    try {
      const currentPath = currentImagePathRef.current;
      const removed = await removeTemporaryImage(currentPath);
      if (removed) {
        onClose();
      } else {
        setIsClosing(false);
      }
    } catch (error) {
      console.error(
        "Não foi possível encerrar o formulário do produto.",
        error,
      );
      toast.error(
        "Não foi possível limpar a imagem temporária. Tente novamente.",
      );
      setIsClosing(false);
    }
  }, [isClosing, isUploadingImage, isSaving, onClose, removeTemporaryImage]);

  const handleCreateCategory = useCallback(async () => {
    const name = categoryName.trim();
    if (!name) return;

    setIsCreatingCategory(true);
    setFormError("");
    try {
      const category = await onCreateCategory(name);
      setField("categoryId", category.id);
      setCategoryName("");
      setIsCategoryFormOpen(false);
      onCategoriesChange?.();
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsCreatingCategory(false);
    }
  }, [categoryName, onCreateCategory, setField, onCategoriesChange]);

  const handleEditCategory = useCallback(async (category) => {
    setEditingCategoryId(category.id);
    setEditingCategoryName(category.name);
  }, []);

  const handleSaveCategory = useCallback(async () => {
    const name = editingCategoryName.trim();
    if (!name || !editingCategoryId) return;

    setIsEditingCategory(true);
    setOptimisticCategoryName({ id: editingCategoryId, name });
    setFormError("");
    try {
      const response = await fetch(
        `/api/products/categories/${editingCategoryId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error?.message || "Erro ao atualizar categoria");
      toast.success("Categoria atualizada com sucesso!");
      setEditingCategoryId(null);
      setEditingCategoryName("");
      onCategoriesChange?.();
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsEditingCategory(false);
      // Clear optimistic update after a short delay to allow parent reload
      setTimeout(() => setOptimisticCategoryName(null), 500);
    }
  }, [editingCategoryId, editingCategoryName, onCategoriesChange]);

  const handleCancelEditCategory = useCallback(() => {
    setEditingCategoryId(null);
    setEditingCategoryName("");
    setOptimisticCategoryName(null);
  }, []);

  const handleDeleteCategory = useCallback((category) => {
    setCategoryToDelete(category);
    setIsDeleteConfirmOpen(true);
  }, []);

  const handleConfirmDeleteCategory = useCallback(async () => {
    if (!categoryToDelete) return;

    setDeletingCategoryId(categoryToDelete.id);
    setIsDeletingCategory(true);
    setIsDeleteConfirmOpen(false);
    try {
      const response = await fetch(
        `/api/products/categories/${categoryToDelete.id}`,
        {
          method: "DELETE",
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error?.message || "Erro ao excluir categoria");
      toast.success("Categoria excluída com sucesso!");
      setDeletingCategoryId(null);
      setCategoryToDelete(null);
      onCategoriesChange?.();
    } catch (error) {
      setFormError(error.message);
      setCategoryToDelete(null);
    } finally {
      setIsDeletingCategory(false);
    }
  }, [categoryToDelete, onCategoriesChange]);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      setIsSaving(true);
      setFormError("");

      const payload = {
        categoryId: values.categoryId || null,
        sku: values.sku.trim() || null,
        name: values.name.trim(),
        description: values.description.trim() || null,
        imagePath: values.imagePath || null,
        price: Number(values.price),
        unitOfMeasure: values.unitOfMeasure.trim(),
        measureValue:
          values.measureValue === "" ? null : Number(values.measureValue),
        status: values.status,
        trackStock: values.trackStock,
        stockQuantity: Number(values.stockQuantity || 0),
        zIndex: Number(values.zIndex || 0),
        displayOrder: Number(values.displayOrder || 0),
        productPrompt: values.productPrompt,
      };

      try {
        const savedProduct = await onSave(productId, payload);
        setProductId(savedProduct.id);
      } catch (error) {
        if (
          error.code === "PRODUCT_PROMPT_SAVE_FAILED" &&
          error.details?.productId
        ) {
          setProductId(error.details.productId);
          originalImagePathRef.current = currentImagePathRef.current;
          onPartialSave?.();
        }
        setFormError(error.message);
      } finally {
        setIsSaving(false);
      }
    },
    [values, productId, onSave, onPartialSave],
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60  p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-form-title"
        className="p-10 flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        {/* Header mais robusto */}
        <header className="flex-shrink-0 flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 bg-slate-50/50">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
              Catálogo de Produtos
            </p>
            <h2
              id="product-form-title"
              className="mt-1.5 text-2xl font-bold text-slate-900"
            >
              {productId ? "Editar produto" : "Novo produto"}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Cadastre informações, preço, disponibilidade e contexto para o
              atendimento.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving || isUploadingImage || isClosing}
            aria-label="Fechar formulário"
            className="flex-shrink-0 rounded-xl p-2.5 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 disabled:opacity-50"
          >
            <FiX className="h-5 w-5" />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 overflow-y-auto scrollbar-thin scrollbar-track-slate-100 scrollbar-thumb-slate-300 hover:scrollbar-thumb-slate-400"
        >
          <div className="grid lg:grid-cols-[340px_minmax(0,1fr)] gap-6">
            {/* Lado Esquerdo - Imagem + Identificação - Fundo colorido sólido com cantos arredondados */}
            <aside className="relative flex flex-col bg-gradient-to-b from-indigo-600 via-indigo-700 to-indigo-900 rounded-2xl p-6 lg:p-7 overflow-visible">
              {/* Upload de Imagem - Componente customizado maior */}
              <ProductImageUpload
                value={values.imageUrl}
                onChange={handleImageChange}
                adminId={adminId}
                onUploadStateChange={setIsUploadingImage}
              />

              {/* Campos rápidos - Card com fundo sólido */}
              <div className="mt-6 space-y-4 pt-6 border-t border-indigo-700/50 rounded-2xl bg-indigo-900/20 p-4">
                <SectionHeader
                  icon={FiTag}
                  title="Identificação Rápida"
                  description="Campos essenciais para o catálogo"
                  className="text-indigo-100"
                />

                <div className="space-y-4">
                  <Input
                    label="Nome do produto"
                    name="name"
                    value={values.name}
                    onChange={(e) => setField("name", e.target.value)}
                    placeholder="Ex.: Pizza Margherita"
                    maxLength={160}
                    required
                    leftIcon={FiTag}
                    className="bg-white/10 border-indigo-600 text-white placeholder-indigo-300 focus:border-indigo-400 focus:ring-indigo-400/30 rounded-xl"
                    labelClassName="text-indigo-200"
                  />

                  <Select
                    label="Categoria"
                    name="categoryId"
                    value={values.categoryId}
                    onChange={(e) => setField("categoryId", e.target.value)}
                    options={categories.map(({ id, name }) => ({
                      value: id,
                      label: name.toUpperCase(),
                    }))}
                    placeholder="Selecione uma categoria"
                    leftIcon={FiLayers}
                    className="bg-white/10 border-indigo-600 text-white placeholder-indigo-300 focus:border-indigo-400 focus:ring-indigo-400/30 rounded-xl"
                    labelClassName="text-indigo-200"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCategoryFormOpen((open) => !open)}
                      className="text-sm font-semibold text-indigo-200 hover:text-indigo-100 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-800/50 hover:bg-indigo-700/50 border border-indigo-700 transition-colors"
                    >
                      <FiPlus className="h-4 w-4" />
                      Nova categoria
                    </button>
                  </div>
                </div>

                {/* Lista de categorias com ações de editar/excluir */}
                {categories.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">
                      Categorias existentes
                    </p>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto scrollbar-thin scrollbar-track-indigo-800/50 scrollbar-thumb-indigo-500 hover:scrollbar-thumb-indigo-400">
                      {categories.map((cat) => {
                        const isEditing = editingCategoryId === cat.id;
                        const isDeleting = deletingCategoryId === cat.id;
                        return (
                          <div
                            key={cat.id}
                            className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-colors ${
                              isEditing
                                ? "bg-indigo-800/50 border border-indigo-600"
                                : "bg-indigo-900/30 hover:bg-indigo-800/50 border border-indigo-700/50"
                            }`}
                          >
                            {isEditing ? (
                              <>
                                <Input
                                  aria-label="Editar nome da categoria"
                                  value={editingCategoryName}
                                  onChange={(e) =>
                                    setEditingCategoryName(e.target.value)
                                  }
                                  placeholder="Nome da categoria"
                                  maxLength={80}
                                  className="flex-1 min-w-0 bg-white/10 border-indigo-600 text-white placeholder-indigo-300 focus:border-indigo-400 focus:ring-indigo-400/30 rounded-xl"
                                  leftIcon={FiTag}
                                />
                                <button
                                  type="button"
                                  onClick={handleSaveCategory}
                                  disabled={
                                    isEditingCategory ||
                                    !editingCategoryName.trim()
                                  }
                                  className="flex-shrink-0 text-sm font-semibold text-white px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                  {isEditingCategory ? (
                                    <FiRefreshCw className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <FiCheck className="h-4 w-4" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEditCategory}
                                  disabled={isEditingCategory}
                                  className="flex-shrink-0 p-2 text-indigo-300 hover:text-indigo-100 hover:bg-indigo-800/50 rounded-xl transition-colors"
                                  aria-label="Cancelar edição"
                                >
                                  <FiX className="h-4 w-4" />
                                </button>
                              </>
                            ) : (
                              <>
                                {optimisticCategoryName?.id === cat.id ? (
                                  <span className="flex-1 flex items-center gap-2 text-sm font-medium text-indigo-100 truncate">
                                    {optimisticCategoryName.name.toUpperCase()}
                                    <FiRefreshCw className="h-3.5 w-3.5 text-indigo-300 animate-spin flex-shrink-0" />
                                  </span>
                                ) : (
                                  <span className="flex-1 text-sm font-medium text-indigo-100 truncate">
                                    {cat.name.toUpperCase()}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleEditCategory(cat)}
                                  className="flex-shrink-0 p-2 text-indigo-300 hover:text-indigo-100 hover:bg-indigo-800/50 rounded-xl transition-colors"
                                  aria-label="Editar categoria"
                                >
                                  <FiEdit2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCategory(cat)}
                                  disabled={isDeleting}
                                  className="flex-shrink-0 p-2 text-indigo-300 hover:text-red-400 hover:bg-red-900/30 rounded-xl transition-colors disabled:opacity-50"
                                  aria-label="Excluir categoria"
                                >
                                  {isDeleting ? (
                                    <FiRefreshCw className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <FiTrash className="h-4 w-4" />
                                  )}
                                </button>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isCategoryFormOpen && (
                  <div className="mt-4 space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/80 p-4">
                    <Input
                      aria-label="Nome da nova categoria"
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      placeholder="Nome da categoria"
                      maxLength={80}
                      leftIcon={FiTag}
                    />
                    <Button
                      type="button"
                      onClick={handleCreateCategory}
                      isLoading={isCreatingCategory}
                      disabled={!categoryName.trim()}
                      className="w-full"
                    >
                      Criar categoria
                    </Button>
                  </div>
                )}
              </div>
            </aside>

            {/* Lado Direito - Formulário Completo */}
            <div className="flex-1 min-w-0">
              <div className="overflow-y-auto p-6 lg:p-8 scrollbar-thin scrollbar-track-slate-100 scrollbar-thumb-slate-300 hover:scrollbar-thumb-slate-400">
                <div className="space-y-7 max-w-4xl mx-auto">
                  {/* Informações Básicas */}
                  <section className="space-y-4">
                    <SectionHeader
                      icon={FiTag}
                      title="Informações Básicas"
                      description="Dados principais do produto para exibição no catálogo"
                    />

                    <Textarea
                      label="Descrição"
                      value={values.description}
                      onChange={(e) => setField("description", e.target.value)}
                      rows={4}
                      maxLength={5000}
                      placeholder="Descreva o produto: ingredientes, detalhes, diferenciais..."
                      leftIcon={FiHelpCircle}
                    />
                  </section>

                  {/* Preço e Medidas - Card com cor sólida */}
                  <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <SectionHeader
                      icon={FiDollarSign}
                      title="Preço e Unidade de Medida"
                      description="Configure como o produto será precificado e vendido"
                    />

                    <div className="grid gap-4 sm:grid-cols-3">
                      <Input
                        label="Preço (R$)"
                        type="number"
                        name="price"
                        min="0"
                        step="0.01"
                        value={values.price}
                        onChange={(e) => setField("price", e.target.value)}
                        required
                        leftIcon={FiDollarSign}
                      />
                      <Select
                        label="Unidade de medida"
                        name="unitOfMeasure"
                        value={values.unitOfMeasure}
                        onChange={(e) =>
                          setField("unitOfMeasure", e.target.value)
                        }
                        options={UNIT_OPTIONS}
                        placeholder="un"
                        required
                        leftIcon={FiPackage}
                      />
                      <Input
                        label="Qtd. por unidade"
                        type="number"
                        name="measureValue"
                        min="0.001"
                        step="0.001"
                        value={values.measureValue}
                        onChange={(e) =>
                          setField("measureValue", e.target.value)
                        }
                        placeholder="Ex: 500 (para 500g)"
                        leftIcon={FiHash}
                      />
                    </div>
                  </section>

                  {/* Disponibilidade e SKU */}
                  <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <SectionHeader
                      icon={FiEye}
                      title="Disponibilidade e Código"
                      description="Controle de visibilidade e identificação interna"
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Select
                        label="Status"
                        name="status"
                        value={values.status}
                        onChange={(e) => setField("status", e.target.value)}
                        options={STATUS_OPTIONS}
                        leftIcon={FiEye}
                      />
                      <Input
                        label="SKU / Código interno"
                        name="sku"
                        value={values.sku}
                        onChange={(e) => setField("sku", e.target.value)}
                        maxLength={80}
                        placeholder="Opcional: EX: PIZ-001"
                        leftIcon={FiHash}
                      />
                    </div>
                  </section>

                  {/* Controle de Estoque - Card verde */}
                  <section className="space-y-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 shadow-sm">
                    <SectionHeader
                      icon={FiTruck}
                      title="Controle de Estoque"
                      description="Quando ativo, a disponibilidade considera a quantidade em estoque"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-slate-700">
                          Rastrear estoque
                        </span>
                        <ToggleSwitch
                          checked={values.trackStock}
                          onChange={(checked) =>
                            setField("trackStock", checked)
                          }
                          label={values.trackStock ? "Ativado" : "Desativado"}
                        />
                      </div>
                    </div>

                    <div
                      className="grid gap-4 sm:grid-cols-3"
                      style={{
                        opacity: values.trackStock ? 1 : 0.5,
                        pointerEvents: values.trackStock ? "auto" : "none",
                      }}
                    >
                      <Input
                        label="Quantidade em estoque"
                        type="number"
                        min="0"
                        step="0.001"
                        value={values.stockQuantity}
                        onChange={(e) =>
                          setField("stockQuantity", e.target.value)
                        }
                        disabled={!values.trackStock}
                        required={values.trackStock}
                        leftIcon={FiPackage}
                      />
                      <Input
                        label="Ordem de exibição"
                        type="number"
                        min="0"
                        step="1"
                        value={values.displayOrder}
                        onChange={(e) =>
                          setField("displayOrder", e.target.value)
                        }
                        leftIcon={FiSettings}
                      />
                      <Input
                        label="Elevação visual (z-index)"
                        type="number"
                        min="-100000"
                        max="100000"
                        step="1"
                        value={values.zIndex}
                        onChange={(e) => setField("zIndex", e.target.value)}
                        leftIcon={FiArchive}
                      />
                    </div>
                  </section>

                  {/* Instruções para IA - Card roxo/índigo */}
                  <section className="space-y-5 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-6 shadow-sm">
                    <SectionHeader
                      icon={FiLayers}
                      title="Instruções para a IA"
                      description="Regras complementares sobre este produto. Será salvo como contexto para o agente."
                    />
                    <Textarea
                      label="Prompt do produto"
                      value={values.productPrompt}
                      onChange={(e) =>
                        setField("productPrompt", e.target.value)
                      }
                      rows={5}
                      maxLength={5000}
                      placeholder="Ex.: Informe os ingredientes e avise que este item contém lactose. Não ofereça como opção vegana."
                      leftIcon={FiLayers}
                    />
                  </section>
                </div>
              </div>

              {/* Footer fixo com fundo sólido */}
              <footer className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-white px-6 py-5 sm:flex-row sm:justify-end sm:px-8 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={isSaving || isUploadingImage || isClosing}
                  className="w-full sm:w-auto"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  isLoading={isSaving}
                  disabled={isUploadingImage || isClosing}
                  className="w-full sm:w-auto"
                >
                  Salvar produto
                </Button>
              </footer>
            </div>
          </div>

          {formError && (
            <div className="px-6 pb-4">
              <p
                role="alert"
                className="mx-auto max-w-4xl rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {formError}
              </p>
            </div>
          )}

          {/* Modal de confirmação para exclusão de categoria */}
          <ConfirmModal
            isOpen={isDeleteConfirmOpen}
            onClose={() => {
              setIsDeleteConfirmOpen(false);
              setCategoryToDelete(null);
            }}
            onConfirm={handleConfirmDeleteCategory}
            title="Excluir categoria"
            description={`Tem certeza que deseja excluir a categoria "${categoryToDelete?.name?.toUpperCase()}"? Produtos vinculados ficarão sem categoria.`}
            confirmText="Excluir"
            cancelText="Cancelar"
            variant="danger"
            isLoading={isDeletingCategory}
          />
        </form>
      </section>
    </div>
  );
}
