import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, FileText, Film, Image as ImageIcon, Minus, Plus } from 'lucide-react'
import type { Attachment, AttachmentKind } from './types'

/**
 * Inline preview for homework attachments. Nothing here offers a download:
 * - PDF: in production render pages with pdf.js onto <canvas> from the API's inline stream (no browser toolbar).
 *   The preview below draws a representative page.
 * - Image: no drag, no context menu.
 * - Video: controlsList="nodownload", no picture-in-picture, no context menu.
 */
export function AttachmentViewer({ attachment, docTitle, docBody }: { attachment: Attachment; docTitle: string; docBody: string }) {
  const block = (e: React.SyntheticEvent) => e.preventDefault()

  if (attachment.kind === 'image') {
    return (
      <div className="grid place-items-center overflow-hidden rounded-lg bg-ink/[0.04]" onContextMenu={block}>
        <img src={attachment.url} alt={attachment.name} draggable={false} className="max-h-[60vh] w-full select-none object-contain" />
      </div>
    )
  }

  if (attachment.kind === 'video') {
    return (
      <div className="overflow-hidden rounded-lg bg-ink" onContextMenu={block}>
        <video
          src={attachment.url}
          controls
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          playsInline
          className="aspect-video w-full"
        />
      </div>
    )
  }

  return <PdfPreview title={docTitle} body={docBody} name={attachment.name} />
}

function PdfPreview({ title, body, name }: { title: string; body: string; name: string }) {
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(100)
  const pages = 2
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-line-2" onContextMenu={(e) => e.preventDefault()}>
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2 text-xs text-ink-2">
        <span className="flex min-w-0 items-center gap-1.5">
          <FileText className="size-3.5 shrink-0 text-danger" />
          <span className="truncate">{name}</span>
        </span>
        <div className="flex shrink-0 items-center gap-1">
          <ToolBtn label="Previous page" disabled={page === 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="size-3.5" /></ToolBtn>
          <span className="w-12 text-center tabular-nums">{page} / {pages}</span>
          <ToolBtn label="Next page" disabled={page === pages} onClick={() => setPage((p) => p + 1)}><ChevronRight className="size-3.5" /></ToolBtn>
          <span className="mx-1 h-4 w-px bg-line" />
          <ToolBtn label="Zoom out" disabled={zoom <= 80} onClick={() => setZoom((z) => z - 10)}><Minus className="size-3.5" /></ToolBtn>
          <span className="w-10 text-center tabular-nums">{zoom}%</span>
          <ToolBtn label="Zoom in" disabled={zoom >= 130} onClick={() => setZoom((z) => z + 10)}><Plus className="size-3.5" /></ToolBtn>
        </div>
      </div>
      <div className="max-h-[60vh] overflow-auto p-4 sm:p-6">
        <article
          className="mx-auto aspect-[1/1.3] w-full max-w-[520px] select-none bg-white p-[8%] shadow-[0_2px_12px_rgba(15,23,42,0.12)]"
          style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
        >
          <p className="text-[10px] text-muted">Greenfield Public School</p>
          {page === 1 ? (
            <>
              <h3 className="mt-3 text-base font-semibold leading-snug text-ink">{title}</h3>
              <div className="mt-2 h-px bg-line" />
              <p className="mt-4 text-[12px] leading-relaxed text-ink-2">{body}</p>
              <ol className="mt-5 space-y-2.5 text-[12px] text-ink-2">
                {['Read the instructions carefully before starting.', 'Write neatly and number each answer.', 'Submit on or before the due date.'].map((l, i) => (
                  <li key={l} className="flex gap-2"><span className="text-muted">{i + 1}.</span>{l}</li>
                ))}
              </ol>
              <div className="mt-6 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-2 rounded bg-line-2" style={{ width: `${92 - i * 9}%` }} />)}
              </div>
            </>
          ) : (
            <div className="mt-4 space-y-2">
              <p className="text-[12px] font-semibold text-ink">Answer space</p>
              {Array.from({ length: 14 }).map((_, i) => <div key={i} className="h-5 border-b border-line" />)}
            </div>
          )}
        </article>
      </div>
    </div>
  )
}

function ToolBtn({ label, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} className="grid size-6 place-items-center rounded text-ink-2 hover:bg-canvas disabled:opacity-40" {...rest}>
      {children}
    </button>
  )
}

export function AttachmentIcon({ kind, className = 'size-4' }: { kind: AttachmentKind; className?: string }) {
  if (kind === 'pdf') return <FileText className={`${className} text-danger`} />
  if (kind === 'video') return <Film className={`${className} text-[#6d4bd1]`} />
  return <ImageIcon className={`${className} text-ok`} />
}

export const KIND_LABEL: Record<AttachmentKind, string> = { pdf: 'PDF', image: 'Image', video: 'Video' }
