import React, { useEffect, useRef, useState } from 'react'
import { fabric } from 'fabric'
import { useEventListener, useSize } from 'ahooks'
import { IconButton, Spinner, Toolbar, usePreviewDialog, ViewControls } from '../components/Controls'
import { Dialog } from '../components/Dialog'
import { downloadFile } from '../utils'
import { loadHEIC } from './loadImage'
import './index.scss'

export interface ImageViewProps {
  /** 图片的 URL 地址。 */
  url: string
  /** 渲染在工具栏左侧的自定义内容，可用于展示文件名、标题或操作按钮等。 */
  leftDom?: React.ReactNode
  /** 文件名称，用于下载时的默认文件名。 */
  fileName?: string
}

interface Transform {
  percent: number
  rotation: number
  flipX: boolean
  flipY: boolean
}

const initialTransform: Transform = { percent: 100, rotation: 0, flipX: false, flipY: false }
const clampZoom = (percent: number) => Math.min(500, Math.max(10, Math.round(percent)))

function touchDistance(touches: React.TouchList) {
  return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY)
}

function ImageCanvas({ source, transform }: { source: HTMLImageElement; transform: Transform }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const scene = useRef<{ canvas: fabric.Canvas; image: fabric.Image } | null>(null)
  const container = useRef<HTMLDivElement>(null)
  const size = useSize(container)

  useEffect(() => {
    const canvas = new fabric.Canvas(canvasRef.current!, { selection: false })
    const image = new fabric.Image(source, {
      originX: 'center',
      originY: 'center',
      hasControls: false,
      hasBorders: false,
      hoverCursor: 'grab',
      moveCursor: 'grabbing',
    })
    canvas.add(image)
    scene.current = { canvas, image }
    return () => {
      scene.current = null
      canvas.dispose()
    }
  }, [source])

  useEffect(() => {
    if (!scene.current || !size?.width || !size.height) return
    const { canvas, image } = scene.current
    const { width, height } = size
    const { rotation, percent, flipX, flipY } = transform
    const sideways = rotation % 180 !== 0
    const fit = Math.min(
      width / (sideways ? source.naturalHeight : source.naturalWidth),
      height / (sideways ? source.naturalWidth : source.naturalHeight),
    )
    const resized = canvas.width !== width || canvas.height !== height
    if (resized) canvas.setDimensions({ width, height })
    if (resized || image.angle !== rotation || percent === 100) {
      image.set({ left: width / 2, top: height / 2 })
    }
    image.set({ angle: rotation, flipX, flipY })
    image.scale(fit * percent / 100)
    image.setCoords()
    canvas.requestRenderAll()
  }, [size, source, transform])

  return <div ref={container} className="fv-image-canvas"><canvas ref={canvasRef} /></div>
}

function ImagePreview({ url, leftDom, fileName }: ImageViewProps) {
  const [source, setSource] = useState<HTMLImageElement>()
  const [failed, setFailed] = useState(false)
  const preview = usePreviewDialog()
  const [transform, setTransform] = useState(initialTransform)
  const container = useRef<HTMLDivElement>(null)
  const pinch = useRef(0)

  // Decode once per URL. Opening a dialog or resizing only changes the canvas.
  useEffect(() => {
    const image = new Image()
    let disposed = false
    let converted: string | undefined
    image.onload = () => setSource(image)
    image.onerror = () => setFailed(true)
    async function load() {
      if (/\.hei[cf](?:$|[?#])/i.test(url)) {
        // Fall back to native decoding in browsers with HEIC support.
        const blob = await loadHEIC(url).catch(() => undefined)
        if (disposed) return
        if (blob) converted = URL.createObjectURL(blob)
      }
      image.src = converted || url
    }
    load()
    return () => {
      disposed = true
      image.onload = image.onerror = null
      if (converted) URL.revokeObjectURL(converted)
    }
  }, [url])

  function zoom(direction: number) {
    setTransform(prev => ({ ...prev, percent: clampZoom(prev.percent + direction * 10) }))
  }

  useEventListener('wheel', (event: WheelEvent) => {
    if (!source || !event.deltaY) return
    event.preventDefault()
    zoom(event.deltaY < 0 ? 1 : -1)
  }, { target: container, passive: false })

  const viewer = (
    <div className="fv-image-view">
      <Toolbar left={preview.fullscreen ? null : leftDom}>
        {preview.fullscreen && (
          <>
            <div className="fv-button-group">
              <IconButton label="下载图片" icon="download" onClick={() => downloadFile(url, fileName)} />
            </div>
            <div className="fv-button-group">
              <IconButton label="水平翻转" icon="flipX" aria-pressed={transform.flipX}
                onClick={() => setTransform(prev => ({ ...prev, flipX: !prev.flipX }))} />
              <IconButton label="垂直翻转" icon="flipY" aria-pressed={transform.flipY}
                onClick={() => setTransform(prev => ({ ...prev, flipY: !prev.flipY }))} />
            </div>
          </>
        )}
        <ViewControls percent={transform.percent} preview={preview} disabled={!source}
          onZoom={zoom} onRotate={angle => setTransform(prev => ({ ...prev, rotation: (prev.rotation + angle) % 360 }))} />
      </Toolbar>
      <div ref={container} className="fv-image-stage"
        onDoubleClick={() => setTransform({ ...initialTransform })}
        onTouchStart={event => {
          if (event.touches.length !== 2) return
          pinch.current = touchDistance(event.touches) / transform.percent
        }}
        onTouchMove={event => {
          if (event.touches.length !== 2 || !pinch.current) return
          const percent = clampZoom(touchDistance(event.touches) / pinch.current)
          setTransform(prev => ({ ...prev, percent }))
        }}>
        {source ? <ImageCanvas source={source} transform={transform} />
          : failed ? <span role="alert">图片加载失败</span> : <Spinner label="图片加载中" />}
      </div>
    </div>
  )

  return preview.fullscreen
    ? <Dialog title={fileName || '图片预览'} onDismiss={preview.close}>{viewer}</Dialog>
    : viewer
}

const ImageView: React.FC<ImageViewProps> = props => {
  return <ImagePreview key={props.url} {...props} />
}

export default ImageView
