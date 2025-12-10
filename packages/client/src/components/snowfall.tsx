'use client'

import { useEffect, useState } from 'react'

export function Snowfall() {
  const [flakes, setFlakes] = useState<Array<{ id: number; left: string; animationDuration: string; animationDelay: string; size: string }>>([])

  useEffect(() => {
    // Reduce count for better performance but keep it visible
    const count = 30
    const newFlakes = Array.from({ length: count }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      animationDuration: `${Math.random() * 10 + 15}s`, // 15-25s for slower, more peaceful fall
      animationDelay: `-${Math.random() * 20}s`, // Start at random positions
      size: `${Math.random() * 1.5 + 0.5}rem`,
    }))
    setFlakes(newFlakes)
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {flakes.map((flake) => (
        <div
          key={flake.id}
          className="absolute -top-8 text-white/30"
          style={{
            left: flake.left,
            fontSize: flake.size,
            animation: `snowfall ${flake.animationDuration} linear infinite`,
            animationDelay: flake.animationDelay,
          }}
        >
          ❄
        </div>
      ))}
      <style jsx global>{`
        @keyframes snowfall {
          0% {
            transform: translateY(-10vh) translateX(0) rotate(0deg);
          }
          25% {
            transform: translateY(25vh) translateX(20px) rotate(45deg);
          }
          50% {
            transform: translateY(50vh) translateX(-20px) rotate(90deg);
          }
          75% {
            transform: translateY(75vh) translateX(10px) rotate(135deg);
          }
          100% {
            transform: translateY(110vh) translateX(0) rotate(180deg);
          }
        }
      `}</style>
    </div>
  )
}
