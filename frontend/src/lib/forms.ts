export type FormField = { name: string; label: string; type?: string; as?: 'textarea' | 'select' | 'checks'; options?: string[]; optional?: boolean; hint?: string; half?: boolean; autoComplete?: string; inputMode?: 'numeric' | 'tel' }

/** Asked on every form. */
export const WHO: FormField[] = [
  { name: 'name', label: 'Your name', autoComplete: 'name' },
  { name: 'phone', label: 'Phone', type: 'tel', half: true, autoComplete: 'tel', inputMode: 'tel' },
  { name: 'email', label: 'Email', type: 'email', half: true, optional: true, autoComplete: 'email' },
]
