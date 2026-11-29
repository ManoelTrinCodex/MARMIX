'use client'

import { useState, useCallback } from 'react'
import { FiSave, FiBriefcase, FiMail, FiPhone, FiGlobe, FiMapPin, FiHash, FiInstagram, FiFacebook, FiUser, FiCreditCard, FiHome } from 'react-icons/fi'
import { Button } from '@/components/ui/Button'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { Input } from '@/components/ui/Input'
import { formatPhone, formatCEP, formatCNPJ, unformat } from '@/utils/formatters'

const COMPANY_BUCKET = 'trin-agent-catalog'

// Validação de CNPJ
const validateCNPJ = (cnpj) => {
  const clean = unformat(cnpj)
  if (clean.length !== 14) return false
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1+$/.test(clean)) return false
  
  // Validação dos dígitos verificadores
  let sum = 0
  let weight = 2
  for (let i = 11; i >= 0; i--) {
    sum += parseInt(clean[i]) * weight
    weight = weight === 9 ? 2 : weight + 1
  }
  let digit1 = sum % 11 < 2 ? 0 : 11 - (sum % 11)
  
  sum = 0
  weight = 2
  for (let i = 12; i >= 0; i--) {
    sum += parseInt(clean[i]) * weight
    weight = weight === 9 ? 2 : weight + 1
  }
  let digit2 = sum % 11 < 2 ? 0 : 11 - (sum % 11)
  
  return parseInt(clean[12]) === digit1 && parseInt(clean[13]) === digit2
}

// Validação de CEP
const validateCEP = (cep) => {
  const clean = unformat(cep)
  return clean.length === 8
}

// Validação de telefone
const validatePhone = (phone) => {
  const clean = unformat(phone)
  return clean.length >= 10 && clean.length <= 11
}

export function CompanyForm({
  company,
  adminId,
  onChange,
  onLogoChange,
  onSubmit,
  onCancel,
  saving,
}) {
  const [isUploadingLogo, setIsUploadingLogo] = useState(false)
  const [errors, setErrors] = useState({})

  // Handler para telefone com formatação
  const handlePhoneChange = useCallback((e) => {
    const formatted = formatPhone(e.target.value)
    onChange({ ...e, target: { ...e.target, value: formatted } })
  }, [onChange])

  // Handler para CEP com formatação
  const handleCEPChange = useCallback((e) => {
    const formatted = formatCEP(e.target.value)
    onChange({ ...e, target: { ...e.target, value: formatted } })
  }, [onChange])

  // Handler para CNPJ com formatação
  const handleCNPJChange = useCallback((e) => {
    const formatted = formatCNPJ(e.target.value)
    onChange({ ...e, target: { ...e.target, value: formatted } })
  }, [onChange])

  // Validação em tempo real
  const validateField = useCallback((name, value) => {
    const newErrors = { ...errors }
    
    switch (name) {
      case 'cnpj':
        if (value && !validateCNPJ(value)) {
          newErrors.cnpj = 'CNPJ inválido'
        } else {
          delete newErrors.cnpj
        }
        break
      case 'zip_code':
        if (value && !validateCEP(value)) {
          newErrors.zip_code = 'CEP inválido (use 00000-000)'
        } else {
          delete newErrors.zip_code
        }
        break
      case 'phone':
        if (value && !validatePhone(value)) {
          newErrors.phone = 'Telefone inválido'
        } else {
          delete newErrors.phone
        }
        break
      default:
        delete newErrors[name]
    }
    
    setErrors(newErrors)
  }, [errors])

  // Wrapper do onChange que também valida
  const handleChangeWithValidation = useCallback((e) => {
    onChange(e)
    validateField(e.target.name, e.target.value)
  }, [onChange, validateField])

  // Campos que ficam ao lado do logo (4-6 campos principais)
  const headerFields = [
    { name: 'name', label: 'Nome da empresa', icon: FiBriefcase, required: true, maxLength: 160 },
    { name: 'trade_name', label: 'Razão social', icon: FiUser, maxLength: 160 },
    { name: 'cnpj', label: 'CNPJ', icon: FiHash, maxLength: 18, placeholder: '00.000.000/0000-00', handler: handleCNPJChange, error: errors.cnpj },
    { name: 'email', label: 'E-mail', icon: FiMail, type: 'email', maxLength: 254 },
    { name: 'phone', label: 'Telefone', icon: FiPhone, type: 'tel', maxLength: 15, placeholder: '(00) 00000-0000', handler: handlePhoneChange, error: errors.phone },
    { name: 'website', label: 'Site', icon: FiGlobe, type: 'url', maxLength: 2048, placeholder: 'https://' },
  ]

  // Campos restantes no grid
  const gridFields = [
    { name: 'address', label: 'Endereço', icon: FiMapPin, maxLength: 240 },
    { name: 'zip_code', label: 'CEP', icon: FiHash, maxLength: 9, placeholder: '00000-000', handler: handleCEPChange, error: errors.zip_code },
    { name: 'city', label: 'Cidade', icon: FiHome, maxLength: 120 },
    { name: 'state', label: 'Estado', icon: FiMapPin, maxLength: 2, placeholder: 'SP' },
    { name: 'instagram', label: 'Instagram', icon: FiInstagram, type: 'url', maxLength: 2048, placeholder: 'https://instagram.com/' },
    { name: 'facebook', label: 'Facebook', icon: FiFacebook, type: 'url', maxLength: 2048, placeholder: 'https://facebook.com/' },
  ]

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Seção do Logo + Campos Principais (4-6 campos) */}
      <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-start sm:p-5">
        <ImageUpload
          value={company.logo_url}
          onChange={onLogoChange}
          bucketName={COMPANY_BUCKET}
          folder={`${adminId}/company`}
          deletePreviousFile={false}
          deleteOnRemove={false}
          accept="image/jpeg,image/png,image/webp"
          allowedMimeTypes={['image/jpeg', 'image/png', 'image/webp']}
          maxFileSizeMB={5}
          previewAlt={`Prévia do logo de ${company.name || 'empresa'}`}
          replaceLabel="Alterar logo"
          formatsLabel="PNG, JPG ou WEBP"
          onUploadStateChange={setIsUploadingLogo}
        />
        <div className="flex-1 min-w-0 grid gap-2 sm:grid-cols-2">
          {headerFields.map((field) => (
            <Input
              key={field.name}
              label={field.label}
              name={field.name}
              type={field.type || 'text'}
              value={company[field.name] || ''}
              onChange={field.handler || handleChangeWithValidation}
              maxLength={field.maxLength}
              placeholder={field.placeholder}
              required={field.required}
              disabled={saving || isUploadingLogo}
              leftIcon={field.icon}
              error={field.error}
            />
          ))}
        </div>
      </div>

      {/* Campos restantes em grid */}
      <div className="grid gap-2 sm:grid-cols-3">
        {gridFields.map((field) => (
          <Input
            key={field.name}
            label={field.label}
            name={field.name}
            type={field.type || 'text'}
            value={company[field.name] || ''}
            onChange={field.handler || handleChangeWithValidation}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
            disabled={saving || isUploadingLogo}
            leftIcon={field.icon}
            error={field.error}
          />
        ))}
      </div>

      <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-4 sm:flex-row">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={saving || isUploadingLogo}
            className="w-full sm:w-auto"
          >
            Cancelar
          </Button>
        )}
        <Button
          type="submit"
          leftIcon={FiSave}
          isLoading={saving}
          disabled={isUploadingLogo}
          className="w-full sm:w-auto"
        >
          Salvar dados
        </Button>
      </div>
    </form>
  )
}
