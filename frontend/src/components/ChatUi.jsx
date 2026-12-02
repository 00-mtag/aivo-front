import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, Check, Copy, Send } from 'lucide-react'
import logo from '../assets/logo.png'

// Keyframes live here so no Tailwind config changes are needed.
export function ChatStyles() {
  return (
    <style>{`
      @keyframes chat-in { from { opacity: 0; transform: translateY(10px) scale(.97) } to { opacity: 1; transform: none } }
      @keyframes chat-fade { from { opacity: 0 } to { opacity: 1 } }
      @keyframes chat-dot { 0%, 60%, 100% { transform: none; opacity: .4 } 30% { transform: translateY(-5px); opacity: 1 } }
      @keyframes chat-float { 50% { transform: translateY(-6px) } }
      @keyframes chat-ring { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(1.5); opacity: 0 } }
      .chat-in { animation: chat-in .35s cubic-bezier(.22,1,.36,1) both }
      .chat-fade { animation: chat-fade .25s ease both }
      .chat-dot { animation: chat-dot 1.2s ease-in-out infinite }
      .chat-float { animation: chat-float 3.5s ease-in-out infinite }
      .chat-ring { animation: chat-ring 1.8s ease-out infinite }
      @media (prefers-reduced-motion: reduce) {
        .chat-in, .chat-fade, .chat-dot, .chat-float, .chat-ring { animation: none }
        .chat-ring { display: none }
      }
    `}</style>
  )
}

export function Avatar({ size = 'h-9 w-9', active = false }) {
  return (
    <span className={`relative grid ${size} shrink-0 place-items-center rounded-full border border-gold/50 bg-[#101010]`}>
      {active && <span aria-hidden="true" className="chat-ring absolute inset-0 rounded-full border-2 border-gold" />}
      <img src={logo} alt="" className="h-[60%] w-auto" />
    </span>
  )
}

export function BotRow({ children, active }) {
  return (
    <div className="chat-in flex items-start gap-2.5">
      <Avatar active={active} />
      <div className="min-w-0 max-w-[85%]">{children}</div>
    </div>
  )
}

export const BotBubble = ({ children }) => (
  <p className="whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm bg-white/10 px-4 py-3 text-sm leading-relaxed text-ink">{children}</p>
)

export const UserBubble = ({ children }) => (
  <div className="chat-in flex justify-end">
    <p className="max-w-[80%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-gold px-4 py-3 text-sm font-medium leading-relaxed text-black">{children}</p>
  </div>
)

export function Typing() {
  return (
    <BotRow active>
      <div role="status" className="flex items-center gap-3 rounded-2xl rounded-tl-sm bg-white/10 px-4 py-3.5">
        <span className="flex gap-1" aria-hidden="true">
          {[0, 1, 2].map((i) => <span key={i} className="chat-dot h-2 w-2 rounded-full bg-gold" style={{ animationDelay: `${i * 160}ms` }} />)}
        </span>
        <span className="text-xs text-mute">AIVO is thinking...</span>
      </div>
    </BotRow>
  )
}

export function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return undefined
    const id = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(id)
  }, [copied])
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true) } catch { /* clipboard not available */ }
  }
  return (
    <button type="button" onClick={copy} className="mt-1 inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-mute transition hover:bg-white/5 hover:text-ink">
      {copied ? <Check size={12} className="text-emerald-300" /> : <Copy size={12} />}{copied ? 'Copied' : 'Copy'}
    </button>
  )
}

// Message list that follows new messages, but leaves you alone if you scrolled up to read.
// It scrolls only its own box, never the whole page.
export function MessageList({ messages, watch = [], className = '', children }) {
  const box = useRef(null)
  const atBottom = useRef(true)
  const [showJump, setShowJump] = useState(false)
  const toBottom = useCallback((behavior = 'smooth') => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior })
  }, [])
  const onScroll = () => {
    const el = box.current
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
    setShowJump(!atBottom.current)
  }
  useEffect(() => {
    if (atBottom.current || messages[messages.length - 1]?.role === 'user') {
      if (messages.length) toBottom()
    } else setShowJump(true)
  }, [messages, toBottom, ...watch]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="relative min-h-0 flex-1">
      <div ref={box} onScroll={onScroll} role="log" aria-live="polite" className={`h-full overflow-y-auto ${className}`}>{children}</div>
      {showJump && (
        <button type="button" onClick={() => toBottom()} className="chat-in absolute bottom-3 left-1/2 -ml-16 flex w-32 items-center justify-center gap-1.5 rounded-full border border-gold/50 bg-[#101010] py-2 text-xs font-semibold text-gold shadow-lg">
          <ArrowDown size={13} /> Latest
        </button>
      )}
    </div>
  )
}

// Grows with the text. Enter sends, Shift+Enter adds a line.
export function Composer({ value, onChange, onSubmit, placeholder, disabled, busy }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    el.style.height = 'auto'
    if (value) el.style.height = `${Math.min(el.scrollHeight, 128)}px`
  }, [value])
  const canSend = value.trim() && !busy && !disabled
  const send = () => { if (canSend) onSubmit(value) }
  return (
    <form onSubmit={(e) => { e.preventDefault(); send() }} className="flex items-end gap-2 rounded-2xl border border-white/15 bg-black/30 p-2 pl-4 transition focus-within:border-gold focus-within:shadow-lg focus-within:shadow-gold/10">
      <textarea ref={ref} rows={1} value={value} disabled={disabled} placeholder={placeholder} aria-label="Message"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() } }}
        className="max-h-32 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-sm leading-5 text-ink outline-none placeholder:text-mute disabled:opacity-60" />
      <button type="submit" disabled={!canSend} aria-label="Send" className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold text-black transition duration-200 ${canSend ? 'hover:scale-105 active:scale-95' : 'scale-90 opacity-40'}`}>
        <Send size={16} />
      </button>
    </form>
  )
}

export function Suggestion({ icon: Icon, children, onClick, disabled, delay = 0 }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} style={{ animationDelay: `${delay}ms` }}
      className="chat-in group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-left text-xs text-ink transition hover:border-gold/60 hover:bg-gold/10 disabled:opacity-50 sm:text-sm">
      {Icon && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold transition group-hover:scale-110"><Icon size={15} /></span>}
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  )
}
