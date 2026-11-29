'use client'

import {
  FiBriefcase,
  FiGlobe,
  FiInstagram,
  FiMail,
  FiMapPin,
  FiPhone,
  FiFacebook,
  FiTwitter,
  FiLinkedin,
  FiYoutube,
  FiClock,
  FiCheckCircle,
  FiExternalLink,
} from 'react-icons/fi'
import { FaWhatsapp } from 'react-icons/fa'

const SOCIAL_BASE_URLS = {
  instagram: 'https://instagram.com/',
  facebook: 'https://facebook.com/',
  twitter: 'https://twitter.com/',
  linkedin: 'https://linkedin.com/in/',
  youtube: 'https://youtube.com/',
}

function isCurrentHostUrl(url, extraHosts = []) {
  if (!url || typeof window === 'undefined') return false

  const blockedHosts = ['localhost:3000', window.location.hostname, ...extraHosts].filter(Boolean)
  return blockedHosts.some((host) => url.includes(host))
}

function buildSocialUrl(value, platform) {
  if (!value) return null

  const trimmedValue = String(value).trim()
  if (!trimmedValue) return null

  if (trimmedValue.startsWith('http://') || trimmedValue.startsWith('https://')) {
    return isCurrentHostUrl(trimmedValue) ? null : trimmedValue
  }

  const handle = trimmedValue.replace(/^@+/, '').trim()
  const baseUrl = SOCIAL_BASE_URLS[platform]

  if (!handle || !baseUrl) return null

  return `${baseUrl}${handle}`
}

function formatZipCode(zipCode) {
  if (!zipCode) return ''

  const cleanZip = String(zipCode).replace(/\D/g, '')
  if (cleanZip.length === 8) {
    return `${cleanZip.slice(0, 5)}-${cleanZip.slice(5)}`
  }

  return String(zipCode).trim()
}

function formatAddress(company) {
  const formattedZip = formatZipCode(company.zip_code)
  const cityState = [company.city, company.state].filter(Boolean).join(' - ')

  return [
    company.address?.trim(),
    formattedZip ? `CEP ${formattedZip}` : '',
    cityState,
  ]
    .filter(Boolean)
    .join(', ')
}

function formatWebsiteUrl(website) {
  if (!website) return undefined

  const trimmed = String(website).trim()
  if (!trimmed || isCurrentHostUrl(trimmed)) return undefined

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }

  return `https://${trimmed}`
}

function buildSocialLinks(company) {
  const cleanWhatsapp = company.whatsapp ? String(company.whatsapp).replace(/\D/g, '') : ''

  return [
    {
      icon: FiInstagram,
      value: company.instagram,
      href: buildSocialUrl(company.instagram, 'instagram'),
      brandColor: '#E4405F',
      label: 'Instagram',
    },
    {
      icon: FiFacebook,
      value: company.facebook,
      href: buildSocialUrl(company.facebook, 'facebook'),
      brandColor: '#1877F2',
      label: 'Facebook',
    },
    {
      icon: FiTwitter,
      value: company.twitter,
      href: buildSocialUrl(company.twitter, 'twitter'),
      brandColor: '#1DA1F2',
      label: 'Twitter/X',
    },
    {
      icon: FiLinkedin,
      value: company.linkedin,
      href: buildSocialUrl(company.linkedin, 'linkedin'),
      brandColor: '#0A66C2',
      label: 'LinkedIn',
    },
    {
      icon: FiYoutube,
      value: company.youtube,
      href: buildSocialUrl(company.youtube, 'youtube'),
      brandColor: '#FF0000',
      label: 'YouTube',
    },
    {
      icon: FaWhatsapp,
      value: company.whatsapp,
      href: cleanWhatsapp ? `https://wa.me/${cleanWhatsapp}` : null,
      brandColor: '#25D366',
      label: 'WhatsApp',
    },
  ].filter((item) => item.value && item.href)
}

function CompanyHeader({ company }) {
  return (
    <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-6 py-7 sm:px-8">
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="flex items-center justify-center sm:justify-start shrink-0">
          {company.logo_url ? (
            <div className="relative">
              <img
                src={company.logo_url}
                alt={`Logo de ${company.name}`}
                loading="lazy"
                className="h-24 w-24 rounded-2xl border-4 border-white/20 bg-white object-cover shadow-xl shadow-black/10"
              />
              <span className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white border-2 border-slate-200 shadow-lg">
                <FiCheckCircle className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              </span>
            </div>
          ) : (
            <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200">
              <FiBriefcase className="h-10 w-10 text-slate-400" aria-hidden="true" />
              <span className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white border-2 border-slate-200 shadow-lg">
                <FiBriefcase className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 text-center sm:text-left text-white">
          <h3 className="text-2xl font-bold tracking-tight truncate">{company.name}</h3>

          {company.trade_name && (
            <p className="mt-1 text-base text-slate-300 font-medium truncate">
              {company.trade_name}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            {company.cnpj && (
              <span className="inline-flex items-center gap-2 text-sm text-slate-300">
                <FiBriefcase className="h-4 w-4 opacity-70" aria-hidden="true" />
                <span className="font-mono">CNPJ: {company.cnpj}</span>
              </span>
            )}

            {company.segment && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-slate-100 border border-white/20">
                {company.segment}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ icon: Icon, value, href, iconColor = 'text-slate-400' }) {
  if (!value) return null

  return (
    <div className="flex items-center gap-3 group">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 group-hover:bg-slate-100 transition-colors duration-200">
        <Icon
          className={`h-5 w-5 shrink-0 transition-colors duration-200 ${iconColor} group-hover:text-slate-600`}
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1">
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 max-w-full text-sm font-medium text-slate-700 hover:text-blue-600 transition-colors duration-200"
          >
            <span className="truncate">{value}</span>
            <FiExternalLink
              className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-slate-500 transition-colors"
              aria-hidden="true"
            />
          </a>
        ) : (
          <p className="break-words text-sm font-medium text-slate-700">{value}</p>
        )}
      </div>
    </div>
  )
}

function SocialIcon({ icon: Icon, href, brandColor, label }) {
  if (!href) return null

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200"
      style={{ color: brandColor, backgroundColor: `${brandColor}15` }}
      aria-label={label}
      title={label}
    >
      <Icon
        className="h-5 w-5 transition-transform duration-200 hover:scale-110 hover:rotate-2"
        aria-hidden="true"
      />
    </a>
  )
}

export function CompanyCard({ company }) {
  if (!company) return null

  const address = formatAddress(company)
  const safeWebsite = formatWebsiteUrl(company.website)
  const socialLinks = buildSocialLinks(company)

  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow duration-300">
      <CompanyHeader company={company} />

      <div className="p-6">
        <div className="space-y-3">
          <InfoRow
            icon={FiMail}
            value={company.email}
            href={company.email ? `mailto:${company.email}` : undefined}
            iconColor="text-blue-500"
          />
          <InfoRow
            icon={FiGlobe}
            value={company.website}
            href={safeWebsite}
            iconColor="text-purple-500"
          />
          <InfoRow
            icon={FiPhone}
            value={company.phone}
            href={company.phone ? `tel:${company.phone}` : undefined}
            iconColor="text-emerald-500"
          />
          <InfoRow
            icon={FiMapPin}
            value={address}
            iconColor="text-amber-500"
          />
          <InfoRow
            icon={FiClock}
            value={company.working_hours}
            iconColor="text-indigo-500"
          />

          {socialLinks.length > 0 && (
            <div
              className="mt-4 pt-4 border-t border-slate-100"
              role="region"
              aria-label="Redes sociais da empresa"
            >
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Redes Sociais
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {socialLinks.map((social) => (
                  <SocialIcon
                    key={social.label}
                    icon={social.icon}
                    href={social.href}
                    brandColor={social.brandColor}
                    label={social.label}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="h-1 bg-gradient-to-r from-blue-500 via-emerald-500 to-amber-500 opacity-60" />
    </section>
  )
}
