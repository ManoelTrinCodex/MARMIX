'use client'

export function MarmixLoaderText() {
  const letters = [
    { char: 'M', color: '#0052cc' }, // Azul Profundo
    { char: 'A', color: '#10b981' }, // Verde Esmeralda
    { char: 'R', color: '#f59e0b' }, // Ambar / Laranja
    { char: 'M', color: '#8b5cf6' }, // Roxo / Violeta
    { char: 'I', color: '#f43f5e' }, // Rosa / Coral Vívido
    { char: 'X', color: '#ec4899' }, // Pink
  ]

  return (
    <>
      <style jsx>{`
        @keyframes rainbowCycle {
          0%, 15% {
            color: #cbd5e1; /* Cinza claro inativo */
            transform: scale(1);
          }
          25%, 65% {
            color: var(--target-color); /* Acende com a cor fixa da letra */
            transform: scale(1.08);   /* Leve zoom suave */
          }
          75%, 100% {
            color: #cbd5e1; /* Retorna ao cinza */
            transform: scale(1);
          }
        }

        .rainbow-letter {
          animation: rainbowCycle 1s infinite ease-in-out;
        }
      `}</style>

      <div className="flex items-center tracking-normal">
        {letters.map((item, index) => (
          <span
            key={index}
            className=" text-[1.5rem] font-black px-0.5 rainbow-letter transition-transform"
            style={{
              '--target-color': item.color,
              animationDelay: `${index * 0.13}s`,
            }}
          >
            {item.char}
          </span>
        ))}
      </div>
    </>
  )
}
 