'use client'
import { FileText, Trash2, Upload } from 'lucide-react'
import NextImage from 'next/image'
import { useRef, useState } from 'react'
import { ApiError, api } from '@/lib/client'
import { Dialog, Loading, Title, btn, card, iconBtn, useAdmin, useApi } from './kit'

interface M { id: string; url: string; alt: string; width: number; height: number; bytes: number; mime: string; removable: boolean }
const isPdf = (m: M) => m.mime === 'application/pdf'

/** Phone photos are 5 to 12 MB. Shrinking them here makes uploads quick on mobile data; the server still re-checks every file. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.size < 1_500_000) return file
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.9))
    return blob && blob.size < file.size ? new File([blob], file.name, { type: blob.type }) : file
  } catch { return file }
}
function Uploader({ onDone, accept }: { onDone: (m: M[]) => void; accept: string }) {
  const { toast } = useAdmin()
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  async function send(files: FileList | null) {
    if (!files?.length) return
    const list = [...files]
    if (list.length > 20) return toast('Please add up to 20 files at a time', true)
    setBusy(true); const done: M[] = []
    try {
      for (const x of list) { const small = await shrink(x); if (small.size > 15 * 1024 * 1024) throw new ApiError(`${x.name} is over 15 MB`, 400); const f = new FormData(); f.append('files', small); done.push(...await api<M[]>('POST', '/api/admin/media', f)) }
      onDone(done)
    } catch (e) { toast((e as ApiError).message, true); if (done.length) onDone(done) } finally { setBusy(false); if (ref.current) ref.current.value = '' }
  }
  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files) }} className={`mb-5 flex flex-wrap items-center justify-center gap-4 rounded-xl border-2 border-dashed p-6 ${over ? 'border-leaf bg-mist' : 'border-leaf/30'}`}>
      <input ref={ref} type="file" multiple accept={accept} className="sr-only" id="upload" onChange={(e) => send(e.target.files)} /><button type="button" className={btn.main} disabled={busy} onClick={() => ref.current?.click()}><Upload className="size-5" aria-hidden />{busy ? 'Uploading…' : 'Upload from this device'}</button><p className="text-soft max-sm:hidden">or drop files here</p>
    </div>
  )
}
export function MediaPicker({ kind, onPick, onClose }: { kind: 'image' | 'file'; onPick: (url: string) => void; onClose: () => void }) {
  const { data, error, reload } = useApi<M[]>('/api/admin/media')
  const items = data?.filter((m) => (kind === 'image' ? !isPdf(m) : true))
  return (
    <Dialog title={kind === 'image' ? 'Choose a photo' : 'Choose a file'} onClose={onClose} wide>
      <Uploader accept={kind === 'image' ? 'image/*' : 'image/*,application/pdf'} onDone={(m) => onPick(m[0].url)} />
      {!items ? <Loading error={error} retry={reload} /> : <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">{items.map((m) => <li key={m.id}><button type="button" onClick={() => onPick(m.url)} className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-lg bg-mist hover:ring-3 hover:ring-leaf">{isPdf(m) ? <span className="p-2 text-center text-base"><FileText className="mx-auto" aria-hidden />{m.alt || 'PDF'}</span> : <NextImage src={m.url} alt={m.alt || 'Photo'} fill sizes="200px" className="object-cover" />}</button></li>)}</ul>}
    </Dialog>
  )
}
export function MediaPage() {
  const { toast } = useAdmin()
  const { data, error, reload } = useApi<M[]>('/api/admin/media')
  return (
    <>
      <Title help="Every photo and PDF the website can use. To put a photo on the website, open the page or gallery item and choose it there.">All files</Title>
      <Uploader accept="image/*,application/pdf" onDone={(m) => { toast(`${m.length} added`); reload() }} />
      {!data ? <Loading error={error} retry={reload} /> : <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">{data.map((m) => (
        <li key={m.id} className={`${card} overflow-hidden`}><a href={m.url} target="_blank" rel="noreferrer" className="relative grid aspect-[4/3] place-items-center bg-mist">{isPdf(m) ? <FileText className="size-10" aria-hidden /> : <NextImage src={m.url} alt={m.alt || 'Photo'} fill sizes="300px" className="object-cover" />}</a>
          <div className="flex min-h-12 items-center justify-between pl-3 text-base text-soft"><span className="truncate">{isPdf(m) ? m.alt || 'PDF' : m.width ? `${m.width} × ${m.height}` : 'Photo'}</span>{m.removable && <button className={`${iconBtn} text-[#a3211a]`} aria-label="Delete" onClick={async () => { if (!confirm('Delete this file for good?')) return; try { await api('DELETE', `/api/admin/media/${m.id}`); reload() } catch (e) { toast((e as ApiError).message, true) } }}><Trash2 className="size-5" aria-hidden /></button>}</div></li>
      ))}</ul>}
    </>
  )
}
