import React from 'react'

export function Title({ H = 2, text, className = '' }) {
  // Garante um nível HTML seguro entre 1 e 6
  const safeH = Math.min(Math.max(H, 1), 6)
  const Tag = `h${safeH}`

  return (
    <Tag className={className}>
      {text}
    </Tag>
  )
}

