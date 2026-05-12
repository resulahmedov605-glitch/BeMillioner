import { useState, type ReactNode } from 'react'
import { Menu, X } from 'lucide-react'

export type BubbleMenuItem = {
  label: string
  detail?: string
  icon?: ReactNode
  active?: boolean
  onClick: () => void
}

type BubbleMenuProps = {
  title: string
  subtitle?: string
  items: BubbleMenuItem[]
}

export default function BubbleMenu({ title, subtitle, items }: BubbleMenuProps) {
  const [isOpen, setIsOpen] = useState(false)

  const handleItemClick = (item: BubbleMenuItem) => {
    item.onClick()
    setIsOpen(false)
  }

  return (
    <div className="fixed inset-x-0 top-4 z-50 px-4 sm:px-6">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="rounded-full border border-white/15 bg-black/35 px-4 py-3 shadow-2xl shadow-black/25 backdrop-blur-xl">
          <p className="text-sm font-semibold tracking-[0.28em] text-emerald-100 uppercase">{title}</p>
          {subtitle ? <p className="mt-0.5 text-xs text-white/55">{subtitle}</p> : null}
        </div>

        <button
          type="button"
          aria-expanded={isOpen}
          aria-label="Bubble menyunu ac"
          onClick={() => setIsOpen((current) => !current)}
          className="grid h-14 w-14 cursor-pointer place-items-center rounded-full border border-white/15 bg-white text-slate-950 shadow-2xl shadow-cyan-950/30 transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-300"
        >
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div
        className={`pointer-events-none mx-auto mt-4 max-w-7xl transition duration-300 ${
          isOpen ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'
        }`}
      >
        <div className="flex flex-wrap justify-end gap-2">
          {items.map((item, index) => (
            <button
              type="button"
              key={item.label}
              onClick={() => handleItemClick(item)}
              style={{ transitionDelay: `${isOpen ? index * 40 : 0}ms` }}
              className={`pointer-events-auto flex min-h-12 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-left text-sm font-semibold shadow-xl shadow-black/20 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-amber-300 ${
                item.active
                  ? 'border-amber-300/80 bg-amber-300 text-slate-950'
                  : 'border-white/15 bg-slate-950/75 text-white hover:border-cyan-200/60 hover:bg-cyan-200 hover:text-slate-950'
              } ${isOpen ? 'scale-100' : 'scale-75'}`}
            >
              {item.icon ? <span className="grid h-6 w-6 place-items-center">{item.icon}</span> : null}
              <span>
                <span className="block leading-tight">{item.label}</span>
                {item.detail ? <span className="block text-[11px] font-medium opacity-65">{item.detail}</span> : null}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
