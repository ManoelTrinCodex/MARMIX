 

// 'use client'

// import { useState, useRef } from 'react'
// import { createClient } from '@/libs/supabase/client'
// import { FiCamera, FiUpload, FiTrash2, FiRefreshCw } from 'react-icons/fi'
// import { toast } from 'react-hot-toast' // Ou 'sonner'

// export function ImageUpload({ 
//   value, 
//   onChange, 
//   bucketName = 'public-bucket', 
//   folder = 'logos' 
// }) {
//   const [uploading, setUploading] = useState(false)
//   const fileInputRef = useRef(null)
//   const cameraInputRef = useRef(null)
//   const supabase = createClient()

//   const handleFileUpload = async (file) => {
//     if (!file) return

//     // Validação do tipo de arquivo
//     if (!file.type.startsWith('image/')) {
//       toast.error('Selecione um arquivo de imagem válido (PNG, JPG, WEBP, SVG).')
//       return
//     }

//     // Validação do tamanho (Máx 5MB)
//     if (file.size > 5 * 1024 * 1024) {
//       toast.error('A imagem excede o tamanho máximo de 5MB.')
//       return
//     }

//     setUploading(true)

//     try {
//       const fileExt = file.name.split('.').pop() || 'png'
//       const cleanFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`
//       const filePath = `${folder}/${cleanFileName}`

//       const { error: uploadError } = await supabase.storage
//         .from(bucketName)
//         .upload(filePath, file, {
//           cacheControl: '3600',
//           upsert: true,
//         })

//       if (uploadError) throw uploadError

//       const { data } = supabase.storage
//         .from(bucketName)
//         .getPublicUrl(filePath)

//       if (data?.publicUrl) {
//         onChange(data.publicUrl)
//         toast.success('Imagem enviada com sucesso!')
//       }
//     } catch (error) {
//       console.error('Erro no upload da imagem:', error.message)
      
//       if (error.message?.includes('Bucket not found')) {
//         toast.error('Erro ao fazer upload da imagem: Bucket not found. Execute o script SQL no Supabase.')
//       } else {
//         toast.error(`Erro ao enviar imagem: ${error.message || 'Falha na conexão'}`)
//       }
//     } finally {
//       setUploading(false)
//       if (fileInputRef.current) fileInputRef.current.value = ''
//       if (cameraInputRef.current) cameraInputRef.current.value = ''
//     }
//   }

//   const handleFileChange = (e) => {
//     if (e.target.files && e.target.files[0]) {
//       handleFileUpload(e.target.files[0])
//     }
//   }

//   const handleRemoveImage = (e) => {
//     e.stopPropagation()
//     onChange('')
//     toast.success('Imagem removida')
//   }

//   return (
//     <div className="space-y-2">
//       <div className="inline-block relative">
//         <div 
//           onClick={() => !uploading && fileInputRef.current?.click()}
//           className="relative w-36 h-36 rounded-2xl bg-gradient-to-b from-white to-gray-50/80 border border-gray-200/90 shadow-sm flex flex-col items-center justify-center overflow-hidden transition-all duration-300 hover:shadow-md hover:border-[#173d7a]/50 cursor-pointer group"
//         >
//           {value ? (
//             <>
//               <img src={value} alt="Preview da Logo" className="w-full h-full object-cover" />
//               <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center text-white gap-1.5">
//                 <FiUpload className="w-5 h-5 animate-bounce" />
//                 <span className="text-[11px] font-bold tracking-wider uppercase">Alterar Logo</span>
//               </div>
//             </>
//           ) : (
//             <div className="flex flex-col items-center justify-center text-gray-400 gap-2 p-3 text-center">
//               <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#0052cc] flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
//                 <FiUpload className="w-5 h-5" />
//               </div>
//               <div className="space-y-0.5">
//                 <span className="text-[11px] font-bold text-gray-700 block tracking-tight">Fazer Upload</span>
//                 <span className="text-[9px] text-gray-400 block font-medium">PNG, JPG ou SVG</span>
//               </div>
//             </div>
//           )}

//           {uploading && (
//             <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex items-center justify-center z-30">
//               <FiRefreshCw className="w-6 h-6 text-[#0052cc] animate-spin" />
//             </div>
//           )}
//         </div>

//         {/* Inputs de arquivo e câmera */}
//         <input
//           type="file"
//           ref={fileInputRef}
//           onChange={handleFileChange}
//           accept="image/*"
//           className="hidden"
//         />
//         <input
//           type="file"
//           ref={cameraInputRef}
//           onChange={handleFileChange}
//           accept="image/*"
//           capture="environment"
//           className="hidden"
//         />

//         {/* Botão Câmera */}
//         <button
//           type="button"
//           onClick={(e) => {
//             e.stopPropagation()
//             if (!uploading) cameraInputRef.current?.click()
//           }}
//           disabled={uploading}
//           title="Tirar foto com a câmera"
//           className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-[#e87731] hover:bg-[#d06725] text-white flex items-center justify-center shadow-lg transition-all transform hover:scale-110 cursor-pointer border-2 border-white z-20 disabled:opacity-50"
//         >
//           <FiCamera className="w-4 h-4" />
//         </button>

//         {/* Botão Remover */}
//         {value && !uploading && (
//           <button
//             type="button"
//             onClick={handleRemoveImage}
//             title="Remover imagem"
//             className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-md transition-all transform hover:scale-110 cursor-pointer border-2 border-white z-20"
//           >
//             <FiTrash2 className="w-3.5 h-3.5" />
//           </button>
//         )}
//       </div>
//     </div>
//   )
// }



'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/libs/supabase/client'
import { FiCamera, FiUpload, FiTrash2, FiRefreshCw } from 'react-icons/fi'
import { toast } from 'react-hot-toast'

export function ImageUpload({ 
  value, 
  onChange, 
  bucketName = 'public-bucket', 
  folder = 'logos',
  deletePreviousFile = true,
  deleteOnRemove = true,
  accept = 'image/*',
  allowedMimeTypes,
  maxFileSizeMB = 5,
  previewAlt = 'Prévia da imagem',
  replaceLabel = 'Alterar imagem',
  formatsLabel = 'PNG, JPG ou SVG',
  invalidTypeMessage = 'Selecione um arquivo de imagem válido (PNG, JPG, WEBP, SVG).',
  onUploadStateChange,
}) {
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)
  const supabase = createClient()

  /**
   * Extrai o caminho relativo do arquivo no bucket a partir da URL pública.
   * Exemplo: de "https://.../public-bucket/logos/123.jpg" obtém "logos/123.jpg"
   */
  const getFilePathFromUrl = (url) => {
    if (!url || typeof url !== 'string') return null
    const marker = `${bucketName}/`
    const index = url.indexOf(marker)
    if (index !== -1) {
      return url.substring(index + marker.length)
    }
    return null
  }

  /**
   * Remove fisicamente um arquivo do Supabase Storage
   */
  const deleteFileFromStorage = async (fileUrl) => {
    const filePath = getFilePathFromUrl(fileUrl)
    if (!filePath) return

    const { error } = await supabase.storage
      .from(bucketName)
      .remove([filePath])

    if (error) {
      console.error('Erro ao remover arquivo do Storage:', error.message)
    }
  }

  const handleFileUpload = async (file) => {
    if (!file) return

    const isAllowedType = allowedMimeTypes
      ? allowedMimeTypes.includes(file.type)
      : file.type.startsWith('image/')

    if (!isAllowedType) {
      toast.error(invalidTypeMessage)
      return
    }

    if (file.size > maxFileSizeMB * 1024 * 1024) {
      toast.error(`A imagem excede o tamanho máximo de ${maxFileSizeMB}MB.`)
      return
    }

    setUploading(true)
    onUploadStateChange?.(true)

    let uploadedFilePath = null
    try {
      // Formulários transacionais podem adiar a exclusão até salvar o registro.
      if (value && deletePreviousFile) {
        await deleteFileFromStorage(value)
      }

      // 2. Prepara o caminho do novo arquivo
      const extensionByMimeType = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
      }
      const fileExt =
        extensionByMimeType[file.type] || file.name.split('.').pop() || 'png'
      const cleanFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`
      const filePath = `${folder}/${cleanFileName}`

      // 3. Envia o novo arquivo
      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
        })

      if (uploadError) throw uploadError
      uploadedFilePath = filePath

      // 4. Obtém e atualiza a URL pública
      const { data } = supabase.storage
        .from(bucketName)
        .getPublicUrl(filePath)

      if (!data?.publicUrl) throw new Error('Não foi possível gerar a URL pública da imagem.')

      await onChange(data.publicUrl, filePath)
      uploadedFilePath = null
      toast.success('Imagem atualizada com sucesso!')
    } catch (error) {
      if (uploadedFilePath) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from(bucketName)
            .remove([uploadedFilePath])
          if (cleanupError) {
            console.error('Não foi possível limpar o upload incompleto da imagem.', cleanupError)
          }
        } catch (cleanupError) {
          console.error('Não foi possível limpar o upload incompleto da imagem.', cleanupError)
        }
      }
      console.error('Erro no upload da imagem:', error.message)
      toast.error(`Erro ao enviar imagem: ${error.message || 'Falha na conexão'}`)
    } finally {
      setUploading(false)
      onUploadStateChange?.(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
      if (cameraInputRef.current) cameraInputRef.current.value = ''
    }
  }

  const handleRemoveImage = async (e) => {
    e.stopPropagation()
    if (!value) return

    setUploading(true)
    onUploadStateChange?.(true)
    try {
      if (deleteOnRemove) {
        await deleteFileFromStorage(value)
      }

      // Limpa a URL no estado do formulário
      await onChange('', null)
      toast.success(deleteOnRemove ? 'Imagem removida do servidor!' : 'Imagem removida.')
    } catch (error) {
      console.error('Erro ao remover imagem:', error)
      toast.error('Erro ao remover imagem do servidor.')
    } finally {
      setUploading(false)
      onUploadStateChange?.(false)
    }
  }

  return (
    <div className="space-y-2">
      <div className="inline-block relative">
        <div 
          onClick={() => !uploading && fileInputRef.current?.click()}
          className="relative w-36 h-36 rounded-2xl bg-gradient-to-b from-white to-gray-50/80 border border-gray-200/90 shadow-sm flex flex-col items-center justify-center overflow-hidden transition-all duration-300 hover:shadow-md hover:border-[#173d7a]/50 cursor-pointer group"
        >
          {value ? (
            <>
              <img src={value} alt={previewAlt} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center text-white gap-1.5">
                <FiUpload className="w-5 h-5 animate-bounce" />
                <span className="text-[11px] font-bold tracking-wider uppercase">{replaceLabel}</span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-gray-400 gap-2 p-3 text-center">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#0052cc] flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
                <FiUpload className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-bold text-gray-700 block tracking-tight">Fazer Upload</span>
                <span className="text-[9px] text-gray-400 block font-medium">{formatsLabel}</span>
              </div>
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex items-center justify-center z-30">
              <FiRefreshCw className="w-6 h-6 text-[#0052cc] animate-spin" />
            </div>
          )}
        </div>

        {/* Inputs Ocultos */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
          accept={accept}
          className="hidden"
        />
        <input
          type="file"
          ref={cameraInputRef}
          onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
          accept={accept}
          capture="environment"
          className="hidden"
        />

        {/* Botão Câmera */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (!uploading) cameraInputRef.current?.click()
          }}
          disabled={uploading}
          title="Tirar foto com a câmera"
          className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-[#e87731] hover:bg-[#d06725] text-white flex items-center justify-center shadow-lg transition-all transform hover:scale-110 cursor-pointer border-2 border-white z-20 disabled:opacity-50"
        >
          <FiCamera className="w-4 h-4" />
        </button>

        {/* Botão Deletar */}
        {value && !uploading && (
          <button
            type="button"
            onClick={handleRemoveImage}
            title="Remover imagem do servidor"
            className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-md transition-all transform hover:scale-110 cursor-pointer border-2 border-white z-20"
          >
            <FiTrash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}

