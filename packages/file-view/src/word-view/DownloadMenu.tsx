import { useEffect, useRef, useState } from 'react'
import { IconButton } from '../components/Controls'

interface DownloadMenuProps {
  onWord: () => void
  onPdf: () => void
}

export function DownloadMenu({ onWord, onPdf }: DownloadMenuProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const word = useRef<HTMLButtonElement>(null)
  const pdf = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', handleOutside, true)
    return () => document.removeEventListener('pointerdown', handleOutside, true)
  }, [open])

  function dismiss() {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div className="fv-download" ref={root}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={event => {
        if (open && event.key === 'Escape') {
          // Keep the parent preview dialog open.
          event.preventDefault()
          event.stopPropagation()
          dismiss()
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          setOpen(true)
          const [first, last] = event.key === 'ArrowDown' ? [word, pdf] : [pdf, word]
          const next = event.target === first.current ? last : first
          requestAnimationFrame(() => next.current?.focus())
        }
      }}>
      <IconButton icon="download" label="下载" buttonRef={trigger} aria-expanded={open} onClick={() => setOpen(!open)} />
      {open && (
        <div className="fv-download-options" role="group" aria-label="下载格式">
          <button className="fv-button" type="button" ref={word} onClick={() => { dismiss(); onWord() }}>下载 Word 原文件</button>
          <button className="fv-button" type="button" ref={pdf} onClick={() => { dismiss(); onPdf() }}>下载 PDF</button>
        </div>
      )}
    </div>
  )
}
