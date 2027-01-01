import { useEffect, useRef, useState } from 'react'
import { Ellipsis, type LucideIcon } from 'lucide-react'

type Action = { label: string; icon: LucideIcon; run: () => void; danger?: boolean; selected?: boolean }

function positionMenu(menu: HTMLDivElement | null) {
  if (!menu) return
  const rect = menu.getBoundingClientRect()
  if (rect.bottom > window.innerHeight - 8 && menu.parentElement!.getBoundingClientRect().top > rect.height + 8) {
    menu.classList.add('above')
  }
}

export function MoreOptions({ className, label, actions, icon: IconButton = Ellipsis }: {
  className: string; label: string; actions: Action[]; icon?: LucideIcon
}) {
  const [open, setOpen] = useState(false)
  const options = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function closeOutside(event: Event) {
      if (!options.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [open])

  function close() {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }

  return <div className={className} ref={options} onKeyDown={event => {
    if (open && event.key === 'Escape') {
      event.stopPropagation()
      close()
    }
  }}>
    <button className="icon-btn" ref={trigger} aria-label={label} aria-expanded={open}
      onClick={() => setOpen(value => !value)}><IconButton/></button>
    {open && <div className="more-menu" ref={positionMenu}>
      {actions.map(({ label, icon: Icon, run, danger, selected }) =>
        <button key={label} className={danger ? 'danger' : undefined}
          aria-pressed={selected} aria-haspopup={selected === undefined ? 'dialog' : undefined}
          onClick={() => { close(); run() }}><Icon/>{label}</button>)}
    </div>}
  </div>
}
