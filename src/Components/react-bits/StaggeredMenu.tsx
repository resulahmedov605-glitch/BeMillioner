import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { gsap } from 'gsap'

export type StaggeredMenuItem = {
  label: string
  meta?: string
  icon?: ReactNode
  active?: boolean
  onClick: () => void
}

type StaggeredMenuProps = {
  items: StaggeredMenuItem[]
  footer?: ReactNode
}

export default function StaggeredMenu({ items, footer }: StaggeredMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const panelRef = useRef<HTMLElement | null>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])

  useLayoutEffect(() => {
    const panel = panelRef.current

    if (!panel) {
      return
    }

    gsap.to(panel, {
      x: isOpen ? 0 : '-105%',
      duration: 0.55,
      ease: 'power3.out',
    })

    if (isOpen) {
      gsap.fromTo(
        itemRefs.current,
        { autoAlpha: 0, x: -22 },
        {
          autoAlpha: 1,
          x: 0,
          delay: 0.1,
          duration: 0.42,
          ease: 'power3.out',
          stagger: 0.055,
        },
      )
    }
  }, [isOpen, items])

  const handleClick = (item: StaggeredMenuItem) => {
    item.onClick()
    setIsOpen(false)
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label="Yan menyunu ac"
        onClick={() => setIsOpen((current) => !current)}
        className="fixed bottom-5 left-5 z-[70] grid h-14 w-14 cursor-pointer place-items-center rounded-full border border-white/15 bg-slate-950/80 text-white shadow-2xl shadow-black/30 backdrop-blur-xl transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-emerald-300"
      >
        {isOpen ? <PanelLeftClose size={22} /> : <PanelLeftOpen size={22} />}
      </button>

      <button
        type="button"
        aria-label="Menyunu bagla"
        onClick={() => setIsOpen(false)}
        className={`fixed inset-0 z-[60] cursor-pointer bg-black/45 backdrop-blur-sm transition duration-300 ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        ref={panelRef}
        className="fixed left-0 top-0 z-[65] flex h-dvh w-[min(88vw,380px)] translate-x-[-105%] flex-col overflow-hidden border-r border-white/10 bg-slate-950/90 px-5 pb-5 pt-24 text-white shadow-2xl shadow-black/40 backdrop-blur-2xl"
      >
        <div className="mb-6 shrink-0">
          <p className="text-xs font-semibold tracking-[0.34em] text-cyan-200 uppercase">Quiz panel</p>
          <h2 className="mt-2 text-2xl font-bold">BeMillioner</h2>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1">
          {items.map((item, index) => (
            <button
              type="button"
              key={item.label}
              ref={(element) => {
                itemRefs.current[index] = element
              }}
              onClick={() => handleClick(item)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-lg border p-3 text-left transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-amber-300 ${
                item.active
                  ? 'border-amber-300/70 bg-amber-300 text-slate-950'
                  : 'border-white/10 bg-white/[0.06] text-white hover:border-cyan-200/60 hover:bg-cyan-200/12'
              }`}
            >
              {item.icon ? <span className="grid h-10 w-10 place-items-center rounded-xl bg-black/20">{item.icon}</span> : null}
              <span>
                <span className="block text-sm font-semibold">{item.label}</span>
                {item.meta ? <span className="block text-xs opacity-65">{item.meta}</span> : null}
              </span>
            </button>
          ))}
        </div>

        {footer ? <div className="shrink-0 pt-6">{footer}</div> : null}
      </aside>
    </>
  )
}
