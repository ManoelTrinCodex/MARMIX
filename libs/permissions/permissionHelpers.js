'use client'

/**
 * Helpers de Permissões Client-Side
 * 
 * Compatível com o novo sistema de permissões JSONB:
 * - profiles.permissions (global)
 * - company_connections.permissions_in_company (por empresa)
 * 
 * Estrutura esperada:
 * {
 *   "pages": ["dashboard", "employees", "vehicles", "routes", "reports", "settings"],
 *   "actions": {
 *     "employees": ["create", "read", "update", "delete"],
 *     "vehicles": ["read", "create"],
 *     "reports": ["read", "export"]
 *   }
 * }
 */

/**
 * Verifica se o usuário tem acesso a uma página específica
 * @param {Object} permissions - Objeto de permissões (profile.permissions ou mesclado com company)
 * @param {string} page - Nome da página (ex: 'dashboard', 'employees', 'vehicles')
 * @returns {boolean}
 */
export function hasPageAccess(permissions, page) {
  if (!permissions) return false
  const pages = permissions.pages || []
  return pages.includes(page)
}

/**
 * Verifica se o usuário tem uma ação específica em uma página
 * @param {Object} permissions - Objeto de permissões
 * @param {string} page - Nome da página
 * @param {string} action - Ação desejada ('read', 'create', 'update', 'delete', 'export')
 * @returns {boolean}
 */
export function hasActionPermission(permissions, page, action) {
  if (!permissions) return false
  
  // Primeiro verifica se tem acesso à página
  if (!hasPageAccess(permissions, page)) return false
  
  // Verifica a ação específica
  const actions = permissions.actions || {}
  const pageActions = actions[page] || []
  return pageActions.includes(action)
}

/**
 * Verifica múltiplas páginas (precisa ter acesso a TODAS)
 * @param {Object} permissions - Objeto de permissões
 * @param {string[]} pages - Array de páginas
 * @returns {boolean}
 */
export function hasAllPagesAccess(permissions, pages) {
  if (!permissions || !Array.isArray(pages)) return false
  return pages.every(page => hasPageAccess(permissions, page))
}

/**
 * Verifica se tem acesso a PELO MENOS UMA das páginas
 * @param {Object} permissions - Objeto de permissões
 * @param {string[]} pages - Array de páginas
 * @returns {boolean}
 */
export function hasAnyPageAccess(permissions, pages) {
  if (!permissions || !Array.isArray(pages)) return false
  return pages.some(page => hasPageAccess(permissions, page))
}

/**
 * Verifica role global do usuário
 * @param {Object} profile - Perfil do usuário (do useAuthStore)
 * @param {string|string[]} roles - Role(s) permitida(s) ('admin' | 'user')
 * @returns {boolean}
 */
export function hasGlobalRole(profile, roles) {
  if (!profile || !profile.role) return false
  const rolesArray = Array.isArray(roles) ? roles : [roles]
  return rolesArray.includes(profile.role)
}

/**
 * Verifica role na empresa
 * @param {Object} profile - Perfil do usuário (precisa ter companyRole)
 * @param {string|string[]} roles - Role(s) permitida(s) ('admin' | 'colaborador')
 * @returns {boolean}
 */
export function hasCompanyRole(profile, roles) {
  if (!profile || !profile.companyRole) return false
  const rolesArray = Array.isArray(roles) ? roles : [roles]
  return rolesArray.includes(profile.companyRole)
}

/**
 * Verifica se é admin global
 * @param {Object} profile - Perfil do usuário
 * @returns {boolean}
 */
export function isGlobalAdmin(profile) {
  return hasGlobalRole(profile, 'admin')
}

/**
 * Verifica se é admin da empresa
 * @param {Object} profile - Perfil do usuário
 * @returns {boolean}
 */
export function isCompanyAdmin(profile) {
  return hasCompanyRole(profile, 'admin')
}

/**
 * Verifica se é owner da empresa (criador)
 * @param {Object} profile - Perfil do usuário
 * @returns {boolean}
 */
export function isCompanyOwner(profile) {
  // Owner é identificado por ter companyRole === 'admin' E ser o owner_id na tabela companies
  // Isso precisa ser verificado server-side, mas podemos usar isCompanyAdmin como proxy
  return isCompanyAdmin(profile)
}

/**
 * Mescla permissões globais + permissões da empresa (empresa tem prioridade)
 * @param {Object} globalPermissions - profile.permissions
 * @param {Object} companyPermissions - connection.permissions_in_company
 * @returns {Object} Permissões mescladas
 */
export function mergePermissions(globalPermissions, companyPermissions) {
  const global = globalPermissions || {}
  const company = companyPermissions || {}
  
  // Mescla pages (union)
  const globalPages = global.pages || []
  const companyPages = company.pages || []
  const mergedPages = [...new Set([...globalPages, ...companyPages])]
  
  // Mescla actions (company sobrescreve global para a mesma página)
  const globalActions = global.actions || {}
  const companyActions = company.actions || {}
  const mergedActions = { ...globalActions }
  
  Object.keys(companyActions).forEach(page => {
    mergedActions[page] = companyActions[page]
  })
  
  return {
    pages: mergedPages,
    actions: mergedActions
  }
}

/**
 * Hook para usar permissões facilmente em componentes React
 * @param {Object} profile - Perfil do usuário do useAuthStore
 * @returns {Object} Helpers de permissão
 */
export function usePermissions(profile) {
  const effectivePermissions = mergePermissions(
    profile?.permissions, 
    profile?.companyPermissions
  )
  
  return {
    // Permissões efetivas mescladas
    permissions: effectivePermissions,
    
    // Verificações de página
    canAccess: (page) => hasPageAccess(effectivePermissions, page),
    canAccessAll: (pages) => hasAllPagesAccess(effectivePermissions, pages),
    canAccessAny: (pages) => hasAnyPageAccess(effectivePermissions, pages),
    
    // Verificações de ação
    can: (page, action) => hasActionPermission(effectivePermissions, page, action),
    canRead: (page) => hasActionPermission(effectivePermissions, page, 'read'),
    canCreate: (page) => hasActionPermission(effectivePermissions, page, 'create'),
    canUpdate: (page) => hasActionPermission(effectivePermissions, page, 'update'),
    canDelete: (page) => hasActionPermission(effectivePermissions, page, 'delete'),
    canExport: (page) => hasActionPermission(effectivePermissions, page, 'export'),
    
    // Verificações de role
    isGlobalAdmin: () => isGlobalAdmin(profile),
    isCompanyAdmin: () => isCompanyAdmin(profile),
    hasGlobalRole: (roles) => hasGlobalRole(profile, roles),
    hasCompanyRole: (roles) => hasCompanyRole(profile, roles),
    
    // Helpers de conveniência para páginas comuns
    canAccessDashboard: () => hasPageAccess(effectivePermissions, 'dashboard'),
    canManageEmployees: () => hasActionPermission(effectivePermissions, 'employees', 'create') || hasActionPermission(effectivePermissions, 'employees', 'update'),
    canViewEmployees: () => hasActionPermission(effectivePermissions, 'employees', 'read'),
    canDeleteEmployees: () => hasActionPermission(effectivePermissions, 'employees', 'delete'),
    canManageVehicles: () => hasActionPermission(effectivePermissions, 'vehicles', 'create') || hasActionPermission(effectivePermissions, 'vehicles', 'update'),
    canViewVehicles: () => hasActionPermission(effectivePermissions, 'vehicles', 'read'),
    canManageRoutes: () => hasActionPermission(effectivePermissions, 'routes', 'create') || hasActionPermission(effectivePermissions, 'routes', 'update'),
    canViewRoutes: () => hasActionPermission(effectivePermissions, 'routes', 'read'),
    canViewReports: () => hasActionPermission(effectivePermissions, 'reports', 'read'),
    canExportReports: () => hasActionPermission(effectivePermissions, 'reports', 'export'),
    canManageSettings: () => hasActionPermission(effectivePermissions, 'settings', 'update'),
  }
}

export default {
  hasPageAccess,
  hasActionPermission,
  hasAllPagesAccess,
  hasAnyPageAccess,
  hasGlobalRole,
  hasCompanyRole,
  isGlobalAdmin,
  isCompanyAdmin,
  isCompanyOwner,
  mergePermissions,
  usePermissions
}