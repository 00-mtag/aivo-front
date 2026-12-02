import { useEffect, useState } from 'react'
import { BookmarkPlus, Dumbbell, History, Maximize2, Minimize2, Plus, Sparkles, UtensilsCrossed, X, Zap } from 'lucide-react'
import { Avatar, BotBubble, BotRow, ChatStyles, Composer, CopyButton, MessageList, Suggestion, Typing, UserBubble } from './ChatUi'
import useAivoChat from '../lib/useAivoChat'
import { parseNutritionSuggestion } from '../lib/nutritionSuggestion'
import WorkoutChatSuggestion, { parseWorkoutSuggestion } from './workouts/WorkoutChatSuggestion'
import NutritionChatSuggestion from './nutrition/NutritionChatSuggestion'

const ICONS = [Dumbbell, UtensilsCrossed, Zap]
export default function AskAivoPanel({ suggestions = [], context, onClose, wide, onToggleWide, onSaveRecommendation }) {
  const {
    messages,
    busy,
    error,
    send,
    newChat,
    page,
    persistConversations,
    historyLoading,
    conversations,
    activeConversationId,
    historyError,
    selectConversation,
  } = useAivoChat(context)
  const [text, setText] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [savingSuggestion, setSavingSuggestion] = useState(false)
  const [savedReplies, setSavedReplies] = useState(() => new Set())
  const [saveFeedback, setSaveFeedback] = useState('')
  const [saveFeedbackError, setSaveFeedbackError] = useState(false)
  const [closestSuggestion, setClosestSuggestion] = useState(null)
  const savedPlanLabel = page === 'Workout plans' ? 'workout plan' : page === 'Nutrition' ? 'meal plan' : 'plan'
  useEffect(() => {
    if (!saveFeedback || savingSuggestion) return undefined
    const timeout = window.setTimeout(() => {
      setSaveFeedback('')
      setSaveFeedbackError(false)
      setClosestSuggestion(null)
    }, 15000)
    return () => window.clearTimeout(timeout)
  }, [saveFeedback, savingSuggestion])
  const saveReply = async (reply, index) => {
    if (!onSaveRecommendation || savingSuggestion || savedReplies.has(index)) return
    setSavingSuggestion(true)
    setSaveFeedback('Saving this suggestion to your plan...')
    setSaveFeedbackError(false)
    setClosestSuggestion(null)
    try {
      const feedback = await onSaveRecommendation(reply)
      setSavedReplies((current) => new Set(current).add(index))
      setSaveFeedback(feedback || 'Saved to your plan.')
    } catch (saveError) {
      setSaveFeedback(saveError.message || 'This suggestion could not be saved.')
      setSaveFeedbackError(true)
      setClosestSuggestion(saveError.closestSuggestion ?? null)
    } finally {
      setSavingSuggestion(false)
    }
  }
  const startNewChat = () => {
    newChat()
    setSavedReplies(new Set())
    setSaveFeedback('')
    setSaveFeedbackError(false)
    setClosestSuggestion(null)
  }
  const submit = (value) => {
    if (!value.trim() || busy || historyLoading) return
    setSaveFeedback('')
    setSaveFeedbackError(false)
    setClosestSuggestion(null)
    const saveCommand = /^\s*(please\s+)?(save|add)\s+(it|this|that)\s+to\s+(my|the)\s+(workout\s+|meal\s+)?plan[.! ]*$/i.test(value)
    if (saveCommand && onSaveRecommendation) {
      let assistantIndex = -1
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i].role === 'assistant') {
          assistantIndex = i
          break
        }
      }
      if (assistantIndex < 0) {
        setSaveFeedback('Ask AIVO for a suggestion before saving it to your plan.')
        setSaveFeedbackError(true)
      } else {
        const suggestion = messages[assistantIndex].content
        if (page === 'Nutrition' && !parseNutritionSuggestion(suggestion)) {
          setSaveFeedback('Ask AIVO for a single meal or a complete dated weekly plan before saving.')
          setSaveFeedbackError(true)
        } else {
          let questionIndex = assistantIndex - 1
          while (questionIndex >= 0 && messages[questionIndex].role !== 'user') questionIndex--
          void saveReply({
            question: questionIndex >= 0 ? messages[questionIndex].content : '',
            suggestion,
          }, assistantIndex)
        }
      }
      setText('')
      return
    }
    send(value)
    setText('')
  }

  const iconButton = 'grid h-9 w-9 shrink-0 place-items-center rounded-lg text-mute transition hover:bg-white/10 hover:text-ink disabled:opacity-40'

  return (
    <div className="flex h-full flex-col">
      <ChatStyles />
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <Avatar size="h-10 w-10" active={busy} />
        <div className="min-w-0 flex-1"><p className="text-base font-bold leading-tight">Ask AIVO</p><p className="truncate text-xs text-mute">{busy ? 'Typing...' : `Helping with ${page.toLowerCase()}`}</p></div>
        {persistConversations && (
          <button type="button" onClick={() => setHistoryOpen((open) => !open)} aria-expanded={historyOpen} aria-label="Chat history" title={`History${conversations.length ? ` (${conversations.length})` : ''}`} className={`${iconButton} ${historyOpen ? 'bg-gold/15 text-gold' : ''}`}>
            <History size={18} />
          </button>
        )}
        {persistConversations && <button type="button" onClick={startNewChat} disabled={busy} aria-label="New chat" title="New chat" className={iconButton}><Plus size={19} /></button>}
        {onToggleWide && (
          <button type="button" aria-label={wide ? 'Shrink panel' : 'Expand panel'} title={wide ? 'Shrink' : 'Expand'} onClick={onToggleWide} className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg text-mute transition hover:bg-white/10 hover:text-ink xl:grid">
            {wide ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        )}
        <button type="button" aria-label="Close" title="Close" onClick={onClose} className={iconButton}><X size={20} /></button>
      </div>

      {persistConversations && historyOpen && (
        <div className="chat-in max-h-40 shrink-0 space-y-1 overflow-y-auto border-b border-white/10 px-4 py-2">
          {historyError && <p role="alert" className="px-2 py-1 text-xs text-red-300">{historyError}</p>}
          {historyLoading && <p role="status" className="px-2 py-1 text-xs text-mute">Loading saved conversations...</p>}
          {conversations.map((conversation) => (
            <button
              key={conversation.conversation_id}
              type="button"
              onClick={() => {
                void selectConversation(conversation.conversation_id)
                setSavedReplies(new Set())
                setSaveFeedback('')
                setSaveFeedbackError(false)
                setClosestSuggestion(null)
                setHistoryOpen(false)
              }}
              disabled={busy || historyLoading}
              title={conversation.title || 'New chat'}
              className={`block w-full truncate rounded-lg px-3 py-2 text-left text-xs transition hover:bg-white/5 disabled:opacity-50 ${
                String(activeConversationId) === String(conversation.conversation_id) ? 'bg-gold/15 text-ink' : 'text-mute'
              }`}
            >
              {conversation.title || 'New chat'}
            </button>
          ))}
          {conversations.length === 0 && !historyError && !historyLoading && <p className="px-2 py-1 text-xs text-mute">No saved conversations yet.</p>}
        </div>
      )}

      <MessageList messages={messages} watch={[busy, error, saveFeedback, closestSuggestion]} className="space-y-4 px-4 py-5">
        {historyError && !historyOpen && <p role="alert" className="text-sm text-red-300">{historyError}</p>}
        {historyLoading && <p role="status" className="text-sm text-mute">Loading saved conversations...</p>}
        {messages.length === 0 && <BotRow><BotBubble>Hi! I'm AIVO. I can help with your {page.toLowerCase()}. What would you like to know?</BotBubble></BotRow>}
        {messages.length === 0 && suggestions.length > 0 && (
          <div className="space-y-2 pl-[46px]">
            {suggestions.map((s, i) => (
              <Suggestion key={s} icon={ICONS[i % ICONS.length]} delay={150 + i * 90} disabled={busy || historyLoading} onClick={() => submit(s)}>{s}</Suggestion>
            ))}
          </div>
        )}
        {messages.map((m, i) => m.role === 'assistant' ? (
          <BotRow key={i}>
            {page === 'Workout plans'
              ? <WorkoutChatSuggestion content={m.content} />
              : page === 'Nutrition'
                ? <NutritionChatSuggestion content={m.content} />
                : <><BotBubble>{m.content}</BotBubble><CopyButton text={m.content} /></>}
            {onSaveRecommendation
              && messages[i - 1]?.role === 'user'
              && (page !== 'Workout plans' || parseWorkoutSuggestion(m.content))
              && (page !== 'Nutrition' || parseNutritionSuggestion(m.content))
              && (
              <button type="button" disabled={savingSuggestion || savedReplies.has(i)} onClick={() => saveReply({
                question: messages[i - 1].content,
                suggestion: m.content,
              }, i)} className="mt-2 mr-2 inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-3 py-1.5 text-xs font-semibold text-gold transition hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-50">
                <BookmarkPlus size={14} /> {savedReplies.has(i) ? `Saved to my ${savedPlanLabel}` : `Save to my ${savedPlanLabel}`}
              </button>
            )}
          </BotRow>
        ) : (
          <UserBubble key={i}>{m.content}</UserBubble>
        ))}
        {busy && <Typing />}
        {error && <p role="alert" className="chat-in text-sm text-red-300">{error}</p>}
        {saveFeedback && <p role={savingSuggestion || !saveFeedbackError ? 'status' : 'alert'} className={`text-sm ${savingSuggestion || !saveFeedbackError ? 'text-emerald-300' : 'text-red-300'}`}>{saveFeedback}</p>}
        {closestSuggestion?.days?.map((day) => (
          <section key={day.date} className="ml-[52px] space-y-3 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-xs">
            <h4 className="font-semibold text-amber-200">Closest option for {day.date} — not saved</h4>
            {day.meals.map((meal) => (
              <div key={meal.meal_type} className="space-y-1">
                <p className="font-semibold text-ink">{meal.meal_type}</p>
                <ul className="list-inside list-disc text-mute">
                  {meal.items.map((item) => <li key={item.name}>{item.quantity} serving{item.quantity === 1 ? '' : 's'} {item.name}</li>)}
                </ul>
                <p className="text-mute">
                  {Math.round(meal.totals.calories)} kcal · P {meal.totals.protein.toFixed(1)}g · C {meal.totals.carbohydrates.toFixed(1)}g · F {meal.totals.fat.toFixed(1)}g
                </p>
              </div>
            ))}
          </section>
        ))}
      </MessageList>

      <div className="px-4 pb-2">
        <Composer value={text} onChange={setText} onSubmit={submit} busy={busy} disabled={historyLoading} placeholder={`Ask about ${page.toLowerCase()}...`} />
      </div>
      <p className="flex items-center justify-center gap-1.5 pb-3 pt-1 text-[11px] text-mute"><Sparkles size={12} className="text-gold" /> Train smarter. Live stronger.</p>
    </div>
  )
}
