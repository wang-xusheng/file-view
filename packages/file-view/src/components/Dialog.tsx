import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { IconButton } from './Controls'

interface DialogProps {
  title: string
  children: ReactNode
  onDismiss: () => void
  footer?: ReactNode
}

export function Dialog({ title, children, onDismiss, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog className="fv-dialog" ref={ref} aria-label={title}
      onCancel={event => {
        event.preventDefault()
        onDismiss()
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onDismiss()
      }}>
      <div className="fv-dialog-panel">
        <div className="fv-dialog-header">
          <strong>{title}</strong>
          <IconButton label="关闭预览" icon="close" onClick={onDismiss} />
        </div>
        <div className="fv-dialog-body">{children}</div>
        {footer && <div className="fv-dialog-footer">{footer}</div>}
      </div>
    </dialog>
  )
}
