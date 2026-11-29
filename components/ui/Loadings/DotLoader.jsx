'use client'

export function DotLoader() {
  return (
    <>
      <style jsx>{`
        @keyframes spinGradient {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
        .colorful-spinner {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          background: conic-gradient(
            #0052cc 0deg 72deg,
            #10b981 72deg 144deg,
            #f59e0b 144deg 216deg,
            #8b5cf6 216deg 288deg,
            #f43f5e 288deg 360deg
          );
          animation: spinGradient 0.8s linear infinite;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 16px rgba(0, 82, 204, 0.2);
        }
        .spinner-inner {
          width: 30px;
          height: 30px;
          background-color: #ffffff;
          border-radius: 50%;
        }
      `}</style>

      <div className="flex items-center justify-center py-2">
        <div className="colorful-spinner">
          <div className="spinner-inner" />
        </div>
      </div>
    </>
  )
}

