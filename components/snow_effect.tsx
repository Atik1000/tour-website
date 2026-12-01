"use client"

import { useEffect, useRef } from "react"

type Flake = { x: number; y: number; r: number; speed: number; drift: number; phase: number; opacity: number }

export default function SnowEffect({ density = 0.00012 }: { density?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let flakes: Flake[] = []
    let width = 0
    let height = 0
    let frame = 0

    const makeFlake = (randomY: boolean): Flake => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -5,
      r: Math.random() * 2.5 + 1,
      speed: Math.random() * 0.8 + 0.4,
      drift: Math.random() * 0.6 + 0.2,
      phase: Math.random() * Math.PI * 2,
      opacity: Math.random() * 0.5 + 0.5,
    })

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      width = canvas.offsetWidth
      height = canvas.offsetHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.round(width * height * density)
      flakes = Array.from({ length: count }, () => makeFlake(true))
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      for (const f of flakes) {
        f.phase += 0.01
        f.y += f.speed
        f.x += Math.sin(f.phase) * f.drift
        if (f.y > height + 5) Object.assign(f, makeFlake(false))
        if (f.x > width + 5) f.x = -5
        else if (f.x < -5) f.x = width + 5

        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`
        ctx.fill()
      }
      frame = requestAnimationFrame(draw)
    }

    resize()
    draw()
    window.addEventListener("resize", resize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", resize)
    }
  }, [density])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
