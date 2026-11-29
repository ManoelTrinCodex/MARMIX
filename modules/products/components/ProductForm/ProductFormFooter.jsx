'use client'

import { Button } from '@/components/ui/Button'

export function ProductFormFooter({
  formError,
  isSaving,
  isUploadingImage,
  isClosing,
  onClose,
  onSubmit,
}) {
  return (
    <>
      {formError && (
        <p role="alert" className="mx-5 mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-7">
          {formError}
        </p>
      )}
      <footer className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:flex-row sm:justify-end sm:px-7">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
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
    </>
  )
}