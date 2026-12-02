'use client'

import { FiShoppingBag, FiCheckCircle, FiAlertCircle } from 'react-icons/fi'

/**
 * SummaryCard - Card de resumo moderno e elegante para métricas
 * 
 * @param {string} label - Rótulo do card (ex: "Produtos cadastrados")
 * @param {number|string} value - Valor principal exibido
 * @param {React.ComponentType} icon - Ícone do react-icons (ex: FiShoppingBag)
 * @param {string} variant - Variante visual: 'primary' | 'success' | 'warning' | 'danger' | 'info'
 * @param {string} trend - Tendência opcional (ex: "+12%", "-5%")
 * @param {string} trendLabel - Label da tendência (ex: "vs mês anterior")
 */
export function SummaryCard({ 
  label, 
  value, 
  icon: Icon, 
  variant = 'primary',
  trend,
  trendLabel,
  className = ''
}) {
  const variantStyles = {
    primary: {
      bg: 'bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800',
      border: 'border-blue-700/30',
      iconBg: 'bg-white/20',
      iconColor: 'text-white',
      valueColor: 'text-white',
      labelColor: 'text-blue-100',
      trendPositive: 'text-emerald-300',
      trendNegative: 'text-rose-300',
      trendBgPositive: 'bg-emerald-500/20',
      trendBgNegative: 'bg-rose-500/20',
      shadow: 'shadow-blue-500/25',
      shadowHover: 'shadow-blue-500/40',
    },
    success: {
      bg: 'bg-gradient-to-br from-emerald-600 via-emerald-700 to-emerald-800',
      border: 'border-emerald-700/30',
      iconBg: 'bg-white/20',
      iconColor: 'text-white',
      valueColor: 'text-white',
      labelColor: 'text-emerald-100',
      trendPositive: 'text-emerald-300',
      trendNegative: 'text-rose-300',
      trendBgPositive: 'bg-emerald-500/20',
      trendBgNegative: 'bg-rose-500/20',
      shadow: 'shadow-emerald-500/25',
      shadowHover: 'shadow-emerald-500/40',
    },
    warning: {
      bg: 'bg-gradient-to-br from-amber-600 via-amber-700 to-amber-800',
      border: 'border-amber-700/30',
      iconBg: 'bg-white/20',
      iconColor: 'text-white',
      valueColor: 'text-white',
      labelColor: 'text-amber-100',
      trendPositive: 'text-emerald-300',
      trendNegative: 'text-rose-300',
      trendBgPositive: 'bg-emerald-500/20',
      trendBgNegative: 'bg-rose-500/20',
      shadow: 'shadow-amber-500/25',
      shadowHover: 'shadow-amber-500/40',
    },
    danger: {
      bg: 'bg-gradient-to-br from-rose-600 via-rose-700 to-rose-800',
      border: 'border-rose-700/30',
      iconBg: 'bg-white/20',
      iconColor: 'text-white',
      valueColor: 'text-white',
      labelColor: 'text-rose-100',
      trendPositive: 'text-emerald-300',
      trendNegative: 'text-rose-300',
      trendBgPositive: 'bg-emerald-500/20',
      trendBgNegative: 'bg-rose-500/20',
      shadow: 'shadow-rose-500/25',
      shadowHover: 'shadow-rose-500/40',
    },
    info: {
      bg: 'bg-gradient-to-br from-slate-600 via-slate-700 to-slate-800',
      border: 'border-slate-700/30',
      iconBg: 'bg-white/20',
      iconColor: 'text-white',
      valueColor: 'text-white',
      labelColor: 'text-slate-100',
      trendPositive: 'text-emerald-300',
      trendNegative: 'text-rose-300',
      trendBgPositive: 'bg-emerald-500/20',
      trendBgNegative: 'bg-rose-500/20',
      shadow: 'shadow-slate-500/25',
      shadowHover: 'shadow-slate-500/40',
    },
  }

  const styles = variantStyles[variant] || variantStyles.primary

  const getTrendIcon = () => {
    if (!trend) return null
    const isPositive = trend.startsWith('+') || trend.startsWith('↑')
    return isPositive ? (
      <span className="flex items-center gap-0.5" aria-label="Tendência positiva">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </span>
    ) : (
      <span className="flex items-center gap-0.5" aria-label="Tendência negativa">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      </span>
    )
  }

  return (
    <div className={`group relative overflow-hidden rounded-2xl border transition-all duration-300 w-full max-w-xs mx-auto sm:mx-0 ${styles.bg} ${styles.border} ${styles.shadow} hover:${styles.shadowHover} ${className}`}>
      {/* Subtle shine overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-transparent" />
      {/* Bottom glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-1/2 w-3/4 bg-gradient-to-t from-current to-transparent opacity-30 rounded-full blur-xl" />
      
      {/* Top accent line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-white/30 via-white/10 to-transparent" />
      
      <div className="relative flex items-start gap-4 p-5">
        {/* Icon container */}
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${styles.iconBg} ${styles.iconColor} shadow-lg shadow-black/10 group-hover:scale-105 transition-transform duration-300`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        
        {/* Content */}
        <div className="flex-1 min-w-0 pt-0.5">
          <p className={`text-[10px] font-semibold uppercase tracking-widest ${styles.labelColor}`}>
            {label}
          </p>
          <div className="mt-1.5 flex items-baseline gap-2.5 flex-wrap">
            <p className={`text-2xl font-bold tabular-nums ${styles.valueColor}`}>
              {value}
            </p>
            {trend && (
              <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                trend.startsWith('+') || trend.startsWith('↑') 
                  ? `${styles.trendPositive} ${styles.trendBgPositive}`
                  : `${styles.trendNegative} ${styles.trendBgNegative}`
              }`}>
                {getTrendIcon()}
                <span>{trend.replace(/^[+↑-]/, '')}</span>
              </span>
            )}
          </div>
          {trendLabel && (
            <p className="mt-1.5 text-[10px] text-white/60">{trendLabel}</p>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Variantes pré-definidas para uso rápido
 */
export const SummaryCardVariants = {
  TOTAL: 'primary',
  AVAILABLE: 'success',
  OUT_OF_STOCK: 'warning',
  ARCHIVED: 'info',
  LOW_STOCK: 'danger',
}
