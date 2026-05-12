import { useCallback, useEffect, useRef, type PointerEvent, type ReactNode } from 'react'

type Easing = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out'

type Spark = {
  x: number
  y: number
  angle: number
  startTime: number
}

type ClickSparkProps = {
  sparkColor?: string
  sparkSize?: number
  sparkRadius?: number
  sparkCount?: number
  duration?: number
  easing?: Easing
  extraScale?: number
  className?: string
  children?: ReactNode
}

export default function ClickSpark({
  sparkColor = '#f8fafc',
  sparkSize = 10,
  sparkRadius = 18,
  sparkCount = 10,
  duration = 430,
  easing = 'ease-out',
  extraScale = 1,
  className = '',
  children,
}: ClickSparkProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const sparksRef = useRef<Spark[]>([])

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement

    if (!canvas || !parent) {
      return
    }

    let resizeTimer = 0

    const resizeCanvas = () => {
      const { width, height } = parent.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1

      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      const ctx = canvas.getContext('2d')
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const observer = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(resizeCanvas, 80)
    })

    observer.observe(parent)
    resizeCanvas()

    return () => {
      observer.disconnect()
      window.clearTimeout(resizeTimer)
    }
  }, [])

  const ease = useCallback(
    (t: number) => {
      if (easing === 'linear') {
        return t
      }

      if (easing === 'ease-in') {
        return t * t
      }

      if (easing === 'ease-in-out') {
        return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t
      }

      return t * (2 - t)
    },
    [easing],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')

    if (!canvas || !ctx) {
      return
    }

    let animationFrame = 0

    const draw = (timestamp: number) => {
      const dpr = window.devicePixelRatio || 1
      const width = canvas.width / dpr
      const height = canvas.height / dpr

      ctx.clearRect(0, 0, width, height)

      sparksRef.current = sparksRef.current.filter((spark) => {
        const elapsed = timestamp - spark.startTime

        if (elapsed >= duration) {
          return false
        }

        const progress = elapsed / duration
        const eased = ease(progress)
        const distance = eased * sparkRadius * extraScale
        const lineLength = sparkSize * (1 - eased)
        const x1 = spark.x + distance * Math.cos(spark.angle)
        const y1 = spark.y + distance * Math.sin(spark.angle)
        const x2 = spark.x + (distance + lineLength) * Math.cos(spark.angle)
        const y2 = spark.y + (distance + lineLength) * Math.sin(spark.angle)

        ctx.globalAlpha = 1 - eased
        ctx.strokeStyle = sparkColor
        ctx.lineWidth = 2
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.stroke()
        ctx.globalAlpha = 1

        return true
      })

      animationFrame = requestAnimationFrame(draw)
    }

    animationFrame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(animationFrame)
    }
  }, [duration, ease, extraScale, sparkColor, sparkRadius, sparkSize])

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current

    if (!canvas) {
      return
    }

    const rect = canvas.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const now = performance.now()
    const burst = Array.from({ length: sparkCount }, (_, index) => ({
      x,
      y,
      angle: (2 * Math.PI * index) / sparkCount,
      startTime: now,
    }))

    sparksRef.current.push(...burst)
  }

  return (
    <div className={`relative ${className}`} onPointerDownCapture={handlePointerDown}>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[80]" />
      <div className="relative z-10 min-h-full">{children}</div>
    </div>
  )
}
