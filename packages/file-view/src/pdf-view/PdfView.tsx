import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import LazyPage from './LazyPage'

import { IconButton, Spinner, Toolbar, usePreviewDialog, ViewControls } from '../components/Controls'
import { Dialog } from '../components/Dialog'
import unknowFile from '../assets/img/unknow-file.svg'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import './index.scss'
import { downloadFile, redirectToUrl } from '../utils'
import { useDebounceEffect, useSize } from 'ahooks'

pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`
export interface PdfViewProps {
  /**
   * PDF 文件的 URL 地址。使用 Blob URL 时须同时传入以 `.pdf` 结尾的 fileName。
   */
  url?: string
  /**
   * 渲染在工具栏左侧的自定义内容，可用于展示文件名、标题或操作按钮等。
   */
  leftDom?: React.ReactNode
  /** 替换工具栏的下载按钮，默认下载当前 PDF。 */
  downloadAction?: React.ReactNode
  /**
   * 文件名称，用于下载时的默认文件名，以及全屏预览弹窗的标题和无法预览时的提示信息。
   */
  fileName?: string
}

const DEFAULT_SCALE = 0.9

const PdfView: React.FC<PdfViewProps> = (props) => {
  const { url, fileName, leftDom, downloadAction } = props

  const pdfOptions = useMemo(
    () => ({
      wasmUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/wasm/`,
      cMapUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/cmaps/`,
      cMapPacked: true,
    }),
    []
  )
  const [numPages, setNumPages] = useState<number | null>(null)
  const [pageDimensions, setPageDimensions] = useState<{
    width: number
    height: number
  } | null>(null)
  const pageRef = useRef<pdfjs.PDFPageProxy | null>(null)
  const documentRef = useRef<pdfjs.PDFDocumentProxy | null>(null)
  const [scale, setScale] = useState(DEFAULT_SCALE)
  const [rotation, setRotation] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const attachViewRef = useRef<HTMLDivElement>(null)
  const preview = usePreviewDialog()
  const attachViewWidth = useSize(attachViewRef)?.width
  const isBlobPdf = !!url?.startsWith('blob:') && !!fileName?.toLowerCase().endsWith('.pdf')
  const ispdf = isBlobPdf || url?.split('.').pop()?.toLowerCase() === 'pdf'

  const onDocumentLoadSuccess = useCallback((pdf: pdfjs.PDFDocumentProxy) => {
    documentRef.current = pdf
    setNumPages(pdf.numPages)
    setError(null)
  }, [])

  const onDocumentLoadError = useCallback((err: Error) => {
    setError('无法加载PDF文件。请检查文件链接或网络连接。')
    console.error(err)
  }, [])

  useDebounceEffect(() => {
    if (attachViewWidth && pageRef.current) {
      const { width: defaultPageWidth } = pageRef.current.getViewport({
        scale: 1.0,
        rotation: pageRef.current.rotate || 0,
      })
      setScale(((attachViewWidth || 595) / defaultPageWidth) * DEFAULT_SCALE)
    }
  }, [attachViewWidth])

  const onPageLoadSuccess = (page: pdfjs.PDFPageProxy) => {
    pageRef.current = page
    if (!pageDimensions) {
      const { width: defaultPageWidth } = page.getViewport({
        scale: 1.0,
        rotation: page.rotate || 0,
      })

      const scaleFactor = (attachViewWidth || 595) / defaultPageWidth

      const { width: pageWidth, height: pageHeight } = page.getViewport({
        scale: scaleFactor * DEFAULT_SCALE,
        rotation: page.rotate || 0,
      })

      setPageDimensions({ width: pageWidth, height: pageHeight })

      setRotation(0)
      setScale(scaleFactor * DEFAULT_SCALE)
    }
  }

  const changeScale = (offset: number) => {
    const newScale = Math.max(0.01, scale + (scale > 0.3 ? offset : offset * 0.1))
    setScale(newScale)
  }

  const changeRotation = (offset: number) => {
    setRotation((prevRotation) => (prevRotation + offset + 360) % 360)
  }

  const cleanup = useCallback(() => {
    if (pageRef.current) {
      pageRef.current.cleanup()
      pageRef.current = null
    }
    documentRef.current = null

    setNumPages(null)
    setPageDimensions(null)
    setScale(DEFAULT_SCALE)
    setRotation(0)
    setError(null)
  }, [])

  useEffect(() => {
    if (pageRef.current) {
      const { width: pageWidth, height: pageHeight } = pageRef.current.getViewport({
        scale,
        rotation,
      })
      setPageDimensions({ width: pageWidth, height: pageHeight })
    }
  }, [scale, rotation])

  useEffect(() => {
    cleanup()
  }, [url])

  useEffect(() => {
    return () => {
      cleanup()
    }
  }, [])

  const viewer = (
    <div className="fv-pdf-view" ref={attachViewRef}>
      <Toolbar left={leftDom}>
        <div className="fv-button-group">
          {downloadAction ?? <IconButton icon="download" label="下载 PDF"
            disabled={!url} onClick={() => url && downloadFile(url, fileName)} />}
        </div>
        <ViewControls percent={Math.round(scale * 100)} disabled={!ispdf} preview={preview}
          onZoom={direction => changeScale(direction * 0.1)} onRotate={changeRotation} />
      </Toolbar>

      {/* --- PDF 显示区 --- */}
      <div className="fv-pdf-container">
        <div
          className="fv-pdf-viewer-area"
          ref={containerRef}
          style={
            pageDimensions?.width
              ? ({ '--fv-page-width': `${pageDimensions.width}px` } as React.CSSProperties)
              : undefined
          }
        >
          {error && <div role="alert">{error}</div>}
          {ispdf ? (
            <Document
              options={pdfOptions}
              className="fv-document-content"
              file={url}
              onLoadSuccess={onDocumentLoadSuccess}
              onLoadError={onDocumentLoadError}
              externalLinkTarget="_blank"
              loading={
                <div className="fv-document-loading">
                  <Spinner />
                </div>
              }
            >
              {!pageDimensions && numPages && (
                <Page
                  pageNumber={1}
                  onLoadSuccess={onPageLoadSuccess}
                  className="fv-hidden-page"
                />
              )}

              {pageDimensions &&
                Array.from(new Array(numPages), (el, index) => {
                  return (
                    <LazyPage
                      key={`page_${index}`}
                      pageNumber={index + 1}
                      scale={scale}
                      rotation={rotation}
                      width={pageDimensions.width}
                      height={pageDimensions.height}
                    />
                  )
                })}
            </Document>
          ) : (
            <div className="fv-unknown-file">
              <img src={unknowFile} alt="" />
              <p className="fv-unknown-file-title">文件无法预览</p>
              {fileName && (
                <p>附件名称：{fileName}</p>
              )}
              <p>点击上方「下载」可本地自行查看</p>
            </div>
          )}
        </div>
      </div>

    </div>
  )

  return (
    <>
      {!(preview.fullscreen && isBlobPdf) && viewer}
      {preview.fullscreen && (
        <Dialog
          onDismiss={preview.close}
          title={fileName || 'PDF 预览'}
          footer={<>
            {!isBlobPdf && <button type="button" className="fv-button" onClick={() => url && redirectToUrl(url, true)}>
              新标签页打开
            </button>}
            <button type="button" className="fv-button fv-button-primary" onClick={preview.close}>
              关闭
            </button>
          </>}
        >
          {isBlobPdf
            ? viewer
            : <iframe className="fv-pdf-frame" title={fileName || 'PDF 预览'} src={url} />}
        </Dialog>
      )}
    </>
  )
}

export default PdfView
