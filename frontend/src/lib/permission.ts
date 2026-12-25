/** Whether this visitor lets the website remember things in their browser. Until they say yes, nothing but their answer is kept. */
export type Answer = 'yes' | 'no' | ''
const KEY = 'may-we-remember', ASK = 'ask-permission', NEWS = 'permission-changed'
const waiting = new Map<string, [Storage, string]>() // kept only in this open page, written down after a yes
let needed = true

/** Switched off in the admin: the website then behaves as if everyone had said yes. */
export const setNeeded = (on: boolean) => { if (needed !== on) { needed = on; dispatchEvent(new Event(NEWS)) } }
export function answer(): Answer {
  try { const a = localStorage.getItem(KEY); return a === 'yes' || a === 'no' ? a : '' } catch { return 'no' }
}
export const allowed = () => !needed || answer() === 'yes'
export function decide(a: 'yes' | 'no') {
  try {
    localStorage.setItem(KEY, a)
    if (a === 'yes') for (const [k, [store, v]] of waiting) store.setItem(k, v)
    else { localStorage.removeItem('mission-popup'); sessionStorage.removeItem('mission-card') }
  } catch {}
  waiting.clear(); dispatchEvent(new Event(NEWS))
}
export function remember(store: Storage, key: string, value: string) { if (allowed()) store.setItem(key, value); else waiting.set(key, [store, value]) }
export const recall = (store: Storage, key: string) => waiting.get(key)?.[1] ?? store.getItem(key)
export function forget(store: Storage, key: string) { waiting.delete(key); store.removeItem(key) }

export const askAgain = () => dispatchEvent(new Event(ASK))
export function listen(fn: () => void) { addEventListener(NEWS, fn); return () => removeEventListener(NEWS, fn) }
export function onAsk(fn: () => void) { addEventListener(ASK, fn); return () => removeEventListener(ASK, fn) }
