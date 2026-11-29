'use client'

import { MarmixLoaderText } from './TrinxLoaderText'

export function PageLoader() {
  return (
    <div className="fixed inset-0 z-50 bg-[#f8fafc]  flex flex-col items-center justify-center transition-opacity duration-300">
      <div className="flex flex-col items-center text-center">
        <MarmixLoaderText />
      </div>
    </div>
  )
}
