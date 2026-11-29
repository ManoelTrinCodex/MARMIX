 

import { unformat } from '../formatters'

// Validação matemática oficial dos dígitos verificadores do CPF
export const isValidCPF = (cpf) => {
  const cleanCPF = unformat(cpf)

  if (cleanCPF.length !== 11) return false
  if (/^(\d)\1{10}$/.test(cleanCPF)) return false

  let sum = 0
  let remainder

  for (let i = 1; i <= 9; i++) {
    sum += parseInt(cleanCPF.substring(i - 1, i)) * (11 - i)
  }
  remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(cleanCPF.substring(9, 10))) return false

  sum = 0
  for (let i = 1; i <= 10; i++) {
    sum += parseInt(cleanCPF.substring(i - 1, i)) * (12 - i)
  }
  remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(cleanCPF.substring(10, 11))) return false

  return true
}

// Validação matemática oficial dos dígitos verificadores do CNPJ
export const isValidCNPJ = (cnpj) => {
  const cleanCNPJ = unformat(cnpj)

  if (cleanCNPJ.length !== 14) return false
  if (/^(\d)\1{13}$/.test(cleanCNPJ)) return false

  let length = cleanCNPJ.length - 2
  let numbers = cleanCNPJ.substring(0, length)
  const digits = cleanCNPJ.substring(length)
  let sum = 0
  let pos = length - 7

  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i)) * pos--
    if (pos < 2) pos = 9
  }

  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11)
  if (result !== parseInt(digits.charAt(0))) return false

  length = length + 1
  numbers = cleanCNPJ.substring(0, length)
  sum = 0
  pos = length - 7

  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i)) * pos--
    if (pos < 2) pos = 9
  }

  result = sum % 11 < 2 ? 0 : 11 - (sum % 11)
  if (result !== parseInt(digits.charAt(1))) return false

  return true
}

// Validação de CEP (verifica se possui 8 dígitos válidos)
export const isValidCEP = (cep) => {
  const cleanCEP = unformat(cep)
  if (cleanCEP.length !== 8) return false
  if (/^(\d)\1{7}$/.test(cleanCEP)) return false // Impede CEPs genéricos inválidos (00000000)
  return true
}

// Validação estrutural de RG / Identidade Civil
export const isValidRG = (rg) => {
  if (!rg) return false

  const cleanRG = rg.replace(/[^0-9xX]/g, '')

  // O RG antigo varia entre 5 e 9 caracteres. A nova CIN tem 11 dígitos (CPF).
  if (cleanRG.length < 5 || cleanRG.length > 14) return false

  return true
}

// Analisa a senha e retorna quais requisitos foram atendidos
export const validatePasswordStrength = (password = '') => {
  return {
    hasLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  }
}

