 

// // Analisa a senha e retorna quais requisitos foram atendidos
export const validatePasswordStrength = (password) => {
  return {
    hasLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password), // Qualquer coisa que não seja letra ou número
  }
}

 


// Remove qualquer caractere não numérico
export const unformat = (value) => {
  if (!value) return ''
  return value.replace(/\D/g, '')
}

// Formata o telefone: (00) 00000-0000
export const formatPhone = (value) => {
  if (!value) return ''
  let v = unformat(value).slice(0, 11)

  if (v.length <= 2) return v.replace(/^(\d{0,2})/, '($1')
  if (v.length <= 6) return v.replace(/^(\d{2})(\d{0,4})/, '($1) $2')
  if (v.length <= 10) return v.replace(/^(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3')
  return v.replace(/^(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3')
}

// Formata CPF: 000.000.000-00
export const formatCPF = (value) => {
  if (!value) return ''
  let v = unformat(value).slice(0, 11)

  return v
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

// Formata CNPJ: 00.000.000/0001-00
export const formatCNPJ = (value) => {
  if (!value) return ''
  let v = unformat(value).slice(0, 14)

  return v
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

// Formata CEP: 00000-000
export const formatCEP = (value) => {
  if (!value) return ''
  let v = unformat(value).slice(0, 8)

  return v.replace(/^(\d{5})(\d{1,3})$/, '$1-$2')
}


//Formata RG antigo (ex: 00.000.000-X) ou a Nova CIN (formato CPF)
export const formatRG = (value) => {
  if (!value) return ''

  // Limpa tudo exceto números e a letra X
  let v = value.replace(/[^0-9xX]/g, '').toUpperCase()

  // Se o usuário digitou 11 dígitos puros, formata no padrão da Nova CIN (CPF)
  if (/^\d{11}$/.test(v)) {
    return v.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
  }

  // Limita o RG antigo a no máximo 9 caracteres (ex: 12.345.678-X)
  v = v.slice(0, 9)

  if (v.length <= 2) return v
  if (v.length <= 5) return v.replace(/^(\d{2})(\d{1,3})/, '$1.$2')
  if (v.length <= 8) return v.replace(/^(\d{2})(\d{3})(\d{1,3})/, '$1.$2.$3')
  
  return v.replace(/^(\d{2})(\d{3})(\d{3})([0-9X]{1})$/, '$1.$2.$3-$4')
}
