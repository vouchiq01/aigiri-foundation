'use client'
import { Bold, ChevronDown, ChevronUp, FileText, GripVertical, Heading2, ImagePlus, Link2, List, Plus, Trash2 } from 'lucide-react'
import NextImage from 'next/image'
import { useId, useRef, useState } from 'react'
import { Rich } from '@/components/site/ui'
import { video } from '@/lib/video'
import { btn, emptyFor, iconBtn, type Field } from './kit'
import { MediaPicker } from './Media'

type Errors = Record<string, string>
interface P { f: Field; value: any; onChange: (v: any) => void; errors: Errors; path: string }

const PAGES: [string, string][] = [['/', 'Home'], ['/missions', 'Missions'], ['/missions#active', 'Active missions'], ['/missions#successful', 'Successful missions'], ['/missions#past', 'Past missions'], ['/programmes', 'Our Seva'], ['/celebrate', 'Birthdays and special days'], ['/about', 'About'], ['/media', 'Photos and videos'], ['/stories', 'Stories'], ['/get-involved', 'Get involved'], ['/donate', 'Donate'], ['/blood-donors', 'Blood donors'], ['/ask-for-help', 'Ask for help'], ['/reviews', 'Reviews'], ['/transparency', 'Transparency'], ['/contact', 'Contact'], ['/privacy', 'Privacy'], ['/refunds', 'Refunds']]

export function Input({ f, value, onChange, errors, path }: P) {
  const id = useId()
  const error = errors[path]
  const described = error || f.help ? id + 'd' : undefined
  const common = { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': described, className: 'field' }
  const note = (error || f.help) && <p id={id + 'd'} className={`mt-1 leading-snug ${error ? 'font-medium text-[#b3261e]' : 'text-base text-soft'}`}>{error || f.help}</p>
  if (f.type === 'list') return <ListInput f={f} value={value ?? []} onChange={onChange} errors={errors} path={path} />
  if (f.type === 'boolean') return <div><label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" role="switch" checked={!!value} onChange={(e) => onChange(e.target.checked)} aria-describedby={described} className="peer sr-only" /><span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-[#aab5ad] transition-colors peer-checked:bg-leaf peer-focus-visible:outline-3 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" /><span className="pt-0.5 font-semibold">{f.label}</span></label>{note}</div>
  let control: React.ReactNode
  switch (f.type) {
    case 'textarea': control = <textarea rows={3} {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />; break
    case 'lines': control = <textarea rows={Math.max(4, (value?.length ?? 0) + 1)} {...common} value={(value ?? []).join('\n')} onChange={(e) => onChange(e.target.value.split('\n'))} />; break
    case 'richtext': control = <RichInput {...common} value={value ?? ''} onChange={onChange} />; break
    case 'number': control = <><input inputMode="numeric" {...common} value={value ?? ''} onChange={(e) => { const d = e.target.value.replace(/[^\d.]/g, ''); onChange(d === '' ? null : d) }} />{Number(value) >= 1000 && <p className="mt-1 text-base text-soft">{Number(value).toLocaleString('en-IN')}</p>}</>; break
    case 'select': control = <select {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>; break
    case 'date': control = <input type="date" {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />; break
    case 'color': control = <div className="flex gap-3"><input type="color" value={value || '#000000'} onChange={(e) => onChange(e.target.value)} aria-label={`${f.label}: choose`} className="h-[3.1rem] w-20 rounded-lg" /><input {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></div>; break
    case 'link': control = <><input {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)} list={id + 'l'} placeholder={f.video ? 'https://www.instagram.com/reel/…' : 'Choose a page or paste a link'} /><datalist id={id + 'l'}>{!f.video && PAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</datalist>{f.video && value && <VideoFound url={value} />}</>; break
    case 'image': case 'file': control = <FileInput f={f} value={value} onChange={onChange} id={id} described={described} />; break
    default: control = <input type={f.type === 'email' ? 'email' : 'text'} {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
  }
  return <div><label htmlFor={id} className="mb-1 block font-semibold">{f.label}{f.required && <span className="font-normal text-soft"> (needed)</span>}</label>{control}{note}</div>
}

/** Says at once whether the website can play the pasted link. */
function VideoFound({ url }: { url: string }) {
  const v = video(url)
  if (!v) return <p className="mt-1 text-base text-[#9b2c1f]">This is not the link of one video yet. Open the reel or video, press Share, then Copy link.</p>
  return <p className="mt-2 flex items-center gap-3 text-base">{v.thumb && <NextImage src={v.thumb} alt="" width={96} height={72} className="rounded-md" />}<span>{v.provider === 'youtube' ? 'YouTube video found.' : 'Instagram post found.'} <a className="link" href={v.href} target="_blank" rel="noreferrer">Open it</a></span></p>
}

function FileInput({ f, value, onChange, id, described }: { f: Field; value: string; onChange: (v: string) => void; id: string; described?: string }) {
  const [open, setOpen] = useState(false)
  const image = f.type === 'image'
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button id={id} type="button" aria-describedby={described} onClick={() => setOpen(true)} className={`relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-mist text-soft ring-1 ring-line ring-inset hover:ring-2 hover:ring-leaf ${image ? 'h-32 w-44' : 'h-20 w-44'}`}>
        {value ? image ? <NextImage src={value} alt="" fill sizes="176px" className="object-contain" /> : <FileText aria-hidden /> : <span className="flex flex-col items-center gap-1"><ImagePlus aria-hidden />Choose</span>}
        <span className="sr-only">{value ? 'Change' : 'Choose'} {f.label}</span>
      </button>
      {value && <div className="flex gap-1"><button type="button" className={btn.plain} onClick={() => setOpen(true)}>Change</button>{!image && <a href={value} target="_blank" rel="noreferrer" className={btn.quiet}>Open</a>}<button type="button" className={btn.danger} onClick={() => onChange('')}>Remove</button></div>}
      {open && <MediaPicker kind={image ? 'image' : 'file'} onClose={() => setOpen(false)} onPick={(u) => { onChange(u); setOpen(false) }} />}
    </div>
  )
}

function RichInput({ value, onChange, className, ...rest }: { value: string; onChange: (v: string) => void } & Record<string, any>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [preview, setPreview] = useState(false)
  const wrap = (before: string, after = '', line = false) => {
    const el = ref.current!, { selectionStart: a, selectionEnd: b } = el
    const from = line ? value.lastIndexOf('\n', a - 1) + 1 : a
    const picked = value.slice(from, b) || (line ? '' : 'text')
    const mid = line ? picked.split('\n').map((l: string) => before + l).join('\n') : before + picked + after
    onChange(value.slice(0, from) + mid + value.slice(b)); requestAnimationFrame(() => { el.focus(); el.setSelectionRange(from + mid.length, from + mid.length) })
  }
  const tools: [string, any, () => void][] = [['Bold', Bold, () => wrap('**', '**')], ['Heading', Heading2, () => wrap('## ', '', true)], ['List', List, () => wrap('- ', '', true)], ['Link', Link2, () => { const u = prompt('Paste the link'); if (u) wrap('[', `](${u})`) }]]
  return (
    <div className="overflow-hidden rounded-[.55rem] ring-[1.5px] ring-leaf/35 focus-within:ring-leaf">
      <div className="flex items-center border-b border-line bg-[#f6f8f5] px-1">{tools.map(([l, I, go]) => <button key={l} type="button" title={l} aria-label={l} disabled={preview} onClick={go} className={iconBtn}><I className="size-5" aria-hidden /></button>)}<button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)} className={`${btn.quiet} ml-auto`}>{preview ? 'Write' : 'Preview'}</button></div>
      {preview ? <div className="min-h-60 bg-white p-4"><Rich>{value}</Rich></div> : <textarea ref={ref} rows={Math.min(20, Math.max(9, value.split('\n').length + 2))} {...rest} value={value} onChange={(e) => onChange(e.target.value)} className="block w-full bg-white p-4 outline-none" />}
    </div>
  )
}

function ListInput({ f, value, onChange, errors, path }: { f: Field; value: any[]; onChange: (v: any[]) => void; errors: Errors; path: string }) {
  const [drag, setDrag] = useState<number | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const move = (a: number, b: number) => { if (b < 0 || b >= value.length) return; const v = [...value]; v.splice(b, 0, ...v.splice(a, 1)); onChange(v); if (open !== null) setOpen(open === a ? b : open === b ? a : open) }
  const set = (i: number, k: string, v: unknown) => onChange(value.map((x, n) => (n === i ? { ...x, [k]: v } : x)))
  const isSections = f.fields!.length === 2 && f.fields![0].type === 'select' && f.fields![1].type === 'boolean'
  const title = (x: any) => { for (const s of f.fields!) { const v = x[s.key]; if (!v) continue; if (s.type === 'select') return s.options?.find((o) => o.value === v)?.label; if (s.type === 'image' || s.type === 'file') continue; if (typeof v !== 'object') return String(v) } return `New ${f.itemLabel}` }
  const image = f.fields!.find((s) => s.type === 'image')
  const name = f.itemLabel ?? 'item'
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{f.label}</legend>{f.help && <p className="mb-2 text-base text-soft">{f.help}</p>}{errors[path] && <p className="mb-2 font-medium text-[#b3261e]">{errors[path]}</p>}
      <ul className="space-y-2">
        {value.map((x, i) => {
          const bad = Object.keys(errors).some((e) => e.startsWith(`${path}.${i}.`))
          const shown = !isSections && (open === i || bad)
          return (
            <li key={i} onDragOver={(e) => { if (drag !== null) e.preventDefault() }} onDrop={() => { if (drag !== null) move(drag, i); setDrag(null) }} className={`rounded-xl bg-white ring-1 ring-inset ${bad ? 'ring-[#b3261e]' : 'ring-leaf/20'} ${drag === i ? 'opacity-40' : ''}`}>
              <div className="flex items-center gap-1 p-1">
                <span draggable onDragStart={(e) => { setDrag(i); e.dataTransfer.effectAllowed = 'move' }} onDragEnd={() => setDrag(null)} className="grid h-11 w-8 cursor-grab place-items-center text-soft max-sm:hidden" title="Drag to move"><GripVertical className="size-5" aria-hidden /></span>
                {image && x[image.key] && <span className="relative size-10 shrink-0 overflow-hidden rounded-md bg-mist"><NextImage src={x[image.key]} alt="" fill sizes="40px" className="object-cover" /></span>}
                {isSections ? <span className={`flex-1 px-2 pt-0.5 font-medium ${x[f.fields![1].key] ? '' : 'text-soft'}`}>{title(x)}</span>
                  : <button type="button" aria-expanded={shown} onClick={() => setOpen(shown ? null : i)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-2 pt-0.5 text-left font-medium"><span className="truncate">{title(x)}</span><ChevronDown className={`ml-auto size-5 shrink-0 text-soft transition-transform ${shown ? 'rotate-180' : ''}`} aria-hidden /></button>}
                {isSections && <label className="flex min-h-11 cursor-pointer items-center gap-2 px-2"><input type="checkbox" checked={!!x[f.fields![1].key]} onChange={(e) => set(i, f.fields![1].key, e.target.checked)} className="size-5 accent-leaf" /><span className="pt-0.5">Show<span className="sr-only"> {title(x)}</span></span></label>}
                <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move ${title(x)} up`}><ChevronUp className="size-5" aria-hidden /></button>
                <button type="button" className={iconBtn} disabled={i === value.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move ${title(x)} down`}><ChevronDown className="size-5" aria-hidden /></button>
                {!isSections && <button type="button" className={`${iconBtn} text-[#a3211a]`} onClick={() => { onChange(value.filter((_, n) => n !== i)); setOpen(null) }} aria-label={`Remove ${title(x)}`}><Trash2 className="size-5" aria-hidden /></button>}
              </div>
              {shown && <div className="space-y-5 border-t border-line p-4">{f.fields!.map((s) => <Input key={s.key} f={s} value={x[s.key]} onChange={(v) => set(i, s.key, v)} errors={errors} path={`${path}.${i}.${s.key}`} />)}</div>}
            </li>
          )
        })}
      </ul>
      {!isSections && <button type="button" className={`${btn.plain} mt-2`} onClick={() => { onChange([...value, emptyFor(f.fields!)]); setOpen(value.length) }}><Plus className="size-5" aria-hidden />Add {/^[aeiou]/i.test(name) ? 'an' : 'a'} {name}</button>}
    </fieldset>
  )
}
