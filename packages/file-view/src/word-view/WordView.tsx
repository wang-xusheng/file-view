import React, { useEffect, useState } from 'react'
import { Button, Dropdown, Spin } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import PdfView from '../pdf-view/PdfView'
import { downloadFile } from '../utils'
import './index.scss'

export interface WordViewProps {
  /** DOCX 或二进制 DOC 文件的 URL，也可以是本地文件的 Blob URL。 */
  url: string
  /** 原文件名，用于显示及下载。 */
  fileName?: string
  /** 工具栏左侧内容。 */
  leftDom?: React.ReactNode
  /** 可选的自托管 Worker 地址；默认使用组件包内的转换器。 */
  workerUrl?: string
}

type Conversion = { pdf: string } | { error: string }

// Each document owns its worker and PDF URL, including while another file is loading.
function WordDocument({ url, fileName, leftDom, workerUrl }: WordViewProps) {
  const [result, setResult] = useState<Conversion>()
  const pdfUrl = result && 'pdf' in result ? result.pdf : undefined

  useEffect(() => {
    const request = new AbortController()
    let worker: Worker | undefined
    let pdf: string | undefined

    async function load() {
      if (!url) throw new Error('未提供 Word 文件地址')
      const response = await fetch(url, { signal: request.signal })
      if (!response.ok) throw new Error(`无法读取 Word 文件（HTTP ${response.status}）`)
      const bytes = await response.arrayBuffer()
      if (request.signal.aborted) return
      worker = workerUrl
        ? new Worker(workerUrl, { type: 'module' })
        : new Worker(new URL('./word-pdf/worker.js', import.meta.url), { type: 'module' })
      worker.onerror = event => {
        if (!request.signal.aborted) setResult({ error: event.message || '无法加载 Word 转换器' })
        worker?.terminate()
      }
      worker.onmessage = ({ data }) => {
        if (request.signal.aborted) return
        if (data.ok) {
          pdf = URL.createObjectURL(new Blob([data.pdf], { type: 'application/pdf' }))
          setResult({ pdf })
        } else {
          setResult({ error: data.error })
        }
        worker?.terminate()
      }
      worker.postMessage({ id: 1, type: 'convert', bytes }, [bytes])
    }

    load().catch(error => {
      if (!request.signal.aborted) setResult({ error: String(error) })
      worker?.terminate()
    })
    return () => {
      request.abort()
      worker?.terminate()
      if (pdf) URL.revokeObjectURL(pdf)
    }
  }, [url, workerUrl])

  if (pdfUrl) {
    const pdfName = `${(fileName || 'document').replace(/\.docx?$/i, '')}.pdf`
    const downloadMenu = (
      <Dropdown trigger={['click']} menu={{
        items: [
          { key: 'word', label: '下载 Word 原文件', onClick: () => downloadFile(url, fileName) },
          { key: 'pdf', label: '下载 PDF', onClick: () => downloadFile(pdfUrl, pdfName) },
        ],
      }}>
        <Button type="text" size="small" icon={<DownloadOutlined />} aria-label="下载" aria-haspopup="menu" title="下载" />
      </Dropdown>
    )
    return <PdfView url={pdfUrl} fileName={pdfName} leftDom={leftDom} downloadAction={downloadMenu} />
  }

  return (
    <div className="word-view">
      <div className="word-view-tools">
        <div className="word-view-tools-left">{leftDom}</div>
        <Button type="text" size="small" icon={<DownloadOutlined />} disabled={!url}
          aria-label="下载 Word 原文件" title="下载 Word 原文件" onClick={() => downloadFile(url, fileName)} />
      </div>
      {!result && <div className="word-view-status" role="status"><Spin /> 正在转换 Word 文档…</div>}
      {result && 'error' in result && <div className="word-view-status" role="alert">无法预览 Word 文件：{result.error}</div>}
    </div>
  )
}

export default function WordView(props: WordViewProps) {
  return <WordDocument key={JSON.stringify([props.url, props.workerUrl])} {...props} />
}
