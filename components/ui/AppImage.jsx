import Image from 'next/image'

export function AppImage({ 
  src, 
  alt = '', 
  className = '', 
  priority = false,
  sizes = '(max-width: 768px) 100vw, 50vw',
  ...props 
}) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Image 
        src={src || '/placeholder.png'} 
        alt={alt} 
        fill 
        priority={priority}
        sizes={sizes}
        className="object-cover w-full h-full"
        {...props}
      />
    </div>
  )
}

