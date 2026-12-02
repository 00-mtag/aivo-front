import { useState } from 'react'
import { Dumbbell, Flame, UtensilsCrossed, X, Zap } from 'lucide-react'
import { Card } from './Cards'
import useAivoChat from '../../lib/useAivoChat'
import { Avatar, BotBubble, BotRow, ChatStyles, Composer, MessageList, Suggestion, Typing, UserBubble } from '../ChatUi'

const SUGGESTIONS = [
  'Can you adjust my workout plan?',
  'What should I eat for dinner?',
  'How many calories do I need?',
  'Give me a quick workout (no equipment)',
]

const ICONS = [Dumbbell, UtensilsCrossed, Flame, Zap]

export default function AskAivo({ suggestions = SUGGESTIONS, context, onClose, bare = false }) {
  const Wrapper = bare ? 'div' : Card
  const { messages, busy, error, send, page } = useAivoChat(context)
  const [text, setText] = useState('')
  const submit = (value) => {
    if (!value.trim() || busy) return
    send(value)
    setText('')
  }

  return (
    <Wrapper className={bare ? 'flex h-full flex-col p-5' : 'flex h-[34rem] flex-col p-5'}>
      <ChatStyles />
      <div className="flex items-center gap-3">
        <Avatar size="h-10 w-10" active={busy} />
        <div><p className="text-sm font-bold">Ask AIVO</p><p className="text-[11px] text-mute">{busy ? 'Typing...' : `Helping with ${page.toLowerCase()}`}</p></div>
        {onClose && <button type="button" aria-label="Close" onClick={onClose} className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-mute transition hover:bg-white/10 hover:text-ink"><X size={20} /></button>}
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col">
        <MessageList messages={messages} watch={[busy, error]} className="space-y-3 pr-1">
          {messages.length === 0 && <BotRow><BotBubble>Hi! I'm AIVO. I can help with your {page.toLowerCase()}. What would you like to know?</BotBubble></BotRow>}
          {messages.map((m, i) => m.role === 'user'
            ? <UserBubble key={i}>{m.content}</UserBubble>
            : <BotRow key={i}><BotBubble>{m.content}</BotBubble></BotRow>)}
          {busy && <Typing />}
          {error && <p role="alert" className="chat-in text-sm text-red-300">{error}</p>}
          {messages.length === 0 && (
            <div className="space-y-2 pt-1">
              {suggestions.map((s, i) => (
                <Suggestion key={s} icon={ICONS[i % ICONS.length]} delay={150 + i * 90} disabled={busy} onClick={() => submit(s)}>{s}</Suggestion>
              ))}
            </div>
          )}
        </MessageList>
      </div>

      <div className="mt-3">
        <Composer value={text} onChange={setText} onSubmit={submit} busy={busy} placeholder={`Ask about ${page.toLowerCase()}...`} />
      </div>
    </Wrapper>
  )
}
