import { useId } from 'react'

type Common = { label: string; name: string; error?: string; hint?: string; optional?: boolean; className?: string }
type P = Common & (({ as?: 'input' } & React.InputHTMLAttributes<HTMLInputElement>) | ({ as: 'textarea' } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) | ({ as: 'select' } & React.SelectHTMLAttributes<HTMLSelectElement>))

export function Field({ label, error, hint, optional, className = '', as = 'input', ...rest }: P) {
  const id = useId()
  const Tag = as as any
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-semibold">{label}{optional && <span className="font-normal text-soft"> (optional)</span>}</label>
      <Tag id={id} className="field" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? id + 'd' : undefined} {...rest} />
      {(error || hint) && <p id={id + 'd'} className={`mt-1 text-base leading-snug ${error ? 'font-medium text-[#b3261e]' : 'text-soft'}`}>{error || hint}</p>}
    </div>
  )
}
