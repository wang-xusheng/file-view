import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react'
import { Icon, type IconName } from './Icon'
import './index.scss'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  label: string
  buttonRef?: Ref<HTMLButtonElement>
}

export function IconButton({ icon, label, buttonRef, ...props }: IconButtonProps) {
  return (
    <button {...props} ref={buttonRef} type="button" className="fv-icon-button" title={label} aria-label={label}>
      <Icon name={icon} />
    </button>
  )
}

export function Spinner({ label = '加载中' }: { label?: string }) {
  return <span className="fv-spinner" role="status" aria-label={label} />
}

export function Toolbar({ left, children }: { left: ReactNode; children: ReactNode }) {
  return (
    <div className="fv-toolbar">
      <div className="fv-toolbar-left">{left}</div>
      <div className="fv-toolbar-actions">{children}</div>
    </div>
  )
}

export function usePreviewDialog() {
  const [fullscreen, setFullscreen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)

  // Image and Blob PDF viewers remount their toolbar when leaving the dialog.
  useEffect(() => {
    if (wasOpen.current && !fullscreen) trigger.current?.focus({ preventScroll: true })
    wasOpen.current = fullscreen
  }, [fullscreen])

  return { fullscreen, trigger, open: () => setFullscreen(true), close: () => setFullscreen(false) }
}

interface ViewControlsProps {
  percent: number
  disabled?: boolean
  preview: ReturnType<typeof usePreviewDialog>
  onZoom: (direction: 1 | -1) => void
  onRotate: (angle: 90 | -90) => void
}

export function ViewControls({ percent, disabled, preview, onZoom, onRotate }: ViewControlsProps) {
  return (
    <>
      <div className="fv-button-group">
        <IconButton icon="zoomOut" label="缩小" disabled={disabled} onClick={() => onZoom(-1)} />
        <span className="fv-zoom">{percent}%</span>
        <IconButton icon="zoomIn" label="放大" disabled={disabled} onClick={() => onZoom(1)} />
      </div>
      <div className="fv-button-group">
        <IconButton icon="rotateLeft" label="向左旋转" disabled={disabled} onClick={() => onRotate(-90)} />
        <IconButton icon="rotateRight" label="向右旋转" disabled={disabled} onClick={() => onRotate(90)} />
      </div>
      <div className="fv-button-group">
        <IconButton icon={preview.fullscreen ? 'exitFullscreen' : 'fullscreen'}
          label={preview.fullscreen ? '退出全屏' : '全屏预览'} disabled={disabled}
          buttonRef={preview.trigger} onClick={preview.fullscreen ? preview.close : preview.open} />
      </div>
    </>
  )
}
