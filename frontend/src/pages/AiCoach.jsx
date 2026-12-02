import { useEffect, useState } from 'react'
import { BookmarkPlus, Dumbbell, Flame, History, MessageCircle, Plus, Search, Trash2, UtensilsCrossed, X, Zap } from 'lucide-react'
import Sidebar from '../components/dashboard/Sidebar'
import useAivoChat from '../lib/useAivoChat'
import WorkoutChatSuggestion, { parseWorkoutSuggestion } from '../components/workouts/WorkoutChatSuggestion'
import { parseNutritionSuggestion } from '../lib/nutritionSuggestion'
import { api } from '../lib/api'
import { toYmd } from '../lib/nutrition'
import NutritionChatSuggestion from '../components/nutrition/NutritionChatSuggestion'
import { Avatar, BotBubble, BotRow, ChatStyles, Composer, CopyButton, MessageList, Suggestion, Typing, UserBubble } from '../components/ChatUi'

const QUICK = [
  { icon: Dumbbell, text: 'Adjust my workout plan' },
  { icon: UtensilsCrossed, text: 'What should I eat for dinner?' },
  { icon: Zap, text: 'Quick workout (no equipment)' },
  { icon: Flame, text: 'How many calories do I need?' },
]

const TABS = [
  { id: 'workout', label: 'Workout', page: 'Workout plans', icon: Dumbbell, hint: 'your training and workout plans' },
  { id: 'nutrition', label: 'Nutrition', page: 'Nutrition', icon: UtensilsCrossed, hint: 'meals and nutrition' },
  { id: 'general', label: 'General', page: 'AIVO Coach', icon: MessageCircle, hint: 'your workouts, meals or progress' },
]

export default function AiCoach() {
  const [category, setCategory] = useState('general')
  const activeTab = TABS.find((tab) => tab.id === category) ?? TABS[2]
  const todayYmd = toYmd(new Date())
  const {
    messages,
    busy,
    error,
    send,
    newChat,
    conversations,
    activeConversationId,
    historyError,
    historyLoading,
    deletingConversationId,
    selectConversation,
    deleteConversation,
  } = useAivoChat({
    page: activeTab.page,
    category,
    persistConversations: true,
    ...(category === 'nutrition' ? { data: { today: todayYmd } } : {}),
  })
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [savedReplies, setSavedReplies] = useState(() => new Set())
  const [savingSuggestion, setSavingSuggestion] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState('')
  const [saveFeedbackError, setSaveFeedbackError] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const locked = busy || historyLoading

  // Saved markers are tracked by message position, so clear them when the chat changes.
  const resetSaveState = () => {
    setSavedReplies(new Set())
    setSaveFeedback('')
    setSaveFeedbackError(false)
  }
  const startNewChat = () => { newChat(); resetSaveState(); setHistoryOpen(false) }
  const openConversation = (id) => { selectConversation(id); resetSaveState(); setHistoryOpen(false) }
  const changeCategory = (id) => { if (id !== category) { setCategory(id); resetSaveState() } }

  useEffect(() => {
    if (!historyOpen) return undefined
    const onKey = (e) => e.key === 'Escape' && setHistoryOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [historyOpen])

  const submit = (value) => {
    if (!value.trim() || busy || historyLoading) return
    send(value)
    setText('')
  }

  const saveWorkoutSuggestion = async (question, suggestion, index) => {
    if (savingSuggestion || savedReplies.has(index)) return
    setSavingSuggestion(true)
    setSaveFeedback('Saving the suggested workout...')
    setSaveFeedbackError(false)
    try {
      await api.post('/ai/suggestions/workout/save', { question, suggestion })
      setSavedReplies((current) => new Set(current).add(index))
      setSaveFeedback('Saved to your workout plans.')
    } catch (requestError) {
      setSaveFeedback(requestError.response?.data?.message || 'This suggested workout could not be saved.')
      setSaveFeedbackError(true)
    } finally {
      setSavingSuggestion(false)
    }
  }
  const saveNutritionSuggestion = async (question, suggestion, index) => {
    const plan = parseNutritionSuggestion(suggestion)
    if (!plan || savingSuggestion || savedReplies.has(index)) return
    setSavingSuggestion(true)
    setSaveFeedback('Saving the suggested meal plan...')
    setSaveFeedbackError(false)
    try {
      if (plan.type === 'week') {
        const payload = {
          question,
          suggestion,
          start_date: plan.dates[0],
          end_date: plan.dates[plan.dates.length - 1],
          replace_existing: false,
        }
        let response
        try {
          response = await api.post('/ai/suggestions/nutrition/save-week', payload)
        } catch (requestError) {
          if (requestError.response?.status !== 409) throw requestError
          if (!window.confirm('Meals already exist in these dates. Replace them with this weekly plan?')) {
            throw new Error('The weekly plan was not saved; existing meals were left unchanged.', { cause: requestError })
          }
          response = await api.post('/ai/suggestions/nutrition/save-week', { ...payload, replace_existing: true })
        }
        setSaveFeedback(`Saved ${response.data.meals.length} meals to your meal plan.`)
      } else {
        const { data } = await api.post('/ai/suggestions/nutrition/save', {
          question,
          suggestion,
          meal_date: toYmd(new Date()),
        })
        setSaveFeedback(`${data.meal.meal_type} was saved to your meal plan for ${data.meal.meal_date}.`)
      }
      setSavedReplies((current) => new Set(current).add(index))
    } catch (requestError) {
      setSaveFeedback(requestError.response?.data?.message || requestError.message || 'This meal plan could not be saved.')
      setSaveFeedbackError(true)
    } finally {
      setSavingSuggestion(false)
    }
  }
  const filteredConversations = conversations.filter((conversation) =>
    (conversation.title || 'New chat').toLowerCase().includes(search.trim().toLowerCase()),
  )

  const tabIndex = TABS.findIndex((tab) => tab.id === activeTab.id)
  const quick = QUICK.filter(({ icon }) => category === 'general'
    || (category === 'workout' ? icon === Dumbbell || icon === Zap : icon === UtensilsCrossed || icon === Flame))
  const saveButton = (onClick, index, label) => (
    <button type="button" disabled={savingSuggestion || savedReplies.has(index)} onClick={onClick}
      className="mt-2 mr-2 inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-3 py-1.5 text-xs font-semibold text-gold transition hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-50">
      <BookmarkPlus size={14} />{savedReplies.has(index) ? `Saved to my ${label}` : `Save to my ${label}`}
    </button>
  )

  const history = (
    <>
      <button type="button" onClick={startNewChat} disabled={locked} className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-black transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"><Plus size={16} /> New chat</button>
      <label className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-card px-3 py-2.5 text-mute focus-within:border-gold">
        <Search size={16} />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search chats" aria-label="Search chats" className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-mute" />
      </label>
      <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
        <h2 className="mb-2 px-2 text-[11px] font-semibold tracking-wide text-mute">{activeTab.label.toUpperCase()} CONVERSATIONS</h2>
        <div className="space-y-1">
          {filteredConversations.map((conversation) => (
            <div key={conversation.conversation_id} className="chat-fade flex items-center gap-1">
              <button type="button" onClick={() => openConversation(conversation.conversation_id)} disabled={locked}
                title={conversation.title || 'New chat'}
                className={`min-w-0 flex-1 truncate rounded-xl border-l-2 px-3 py-2.5 text-left text-sm transition hover:bg-white/5 disabled:opacity-50 ${
                  String(activeConversationId) === String(conversation.conversation_id) ? 'border-gold bg-gold/15 text-ink' : 'border-transparent text-mute'}`}>
                {conversation.title || 'New chat'}
              </button>
              <button type="button"
                onClick={() => { if (String(activeConversationId) === String(conversation.conversation_id)) resetSaveState(); deleteConversation(conversation.conversation_id) }}
                disabled={locked || deletingConversationId !== null}
                aria-label={`Delete ${conversation.title || 'conversation'}`} title="Delete conversation"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-mute transition hover:bg-red-400/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {filteredConversations.length === 0 && (
            <p className="px-2 py-2 text-xs text-mute">{historyLoading ? 'Loading...' : search ? 'No matching conversations.' : 'No saved conversations yet.'}</p>
          )}
        </div>
      </div>
    </>
  )

  return (
    <div className="min-h-screen bg-[#0d0d0d]">
      <ChatStyles />
      <Sidebar />
      <main className="flex h-[100dvh] flex-col overflow-hidden bg-[#161616] pb-16 lg:ml-20 lg:rounded-tl-[2.5rem] lg:pb-0">
        <div className="flex min-h-0 flex-1">
          <aside className="hidden w-72 shrink-0 flex-col border-r border-white/10 p-4 lg:flex">{history}</aside>

          {historyOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <div className="chat-fade absolute inset-0 bg-black/60" onClick={() => setHistoryOpen(false)} />
              <div role="dialog" aria-modal="true" aria-label="Chat history" className="chat-in absolute inset-x-0 bottom-0 flex h-[75dvh] flex-col rounded-t-3xl border border-white/10 bg-[#161616] p-4">
                <button type="button" onClick={() => setHistoryOpen(false)} aria-label="Close history" className="mb-2 ml-auto grid h-8 w-8 place-items-center rounded-full bg-white/5 text-mute"><X size={16} /></button>
                {history}
              </div>
            </div>
          )}

          <section className="flex min-w-0 flex-1 flex-col">
            <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3 sm:px-8">
              <Avatar size="h-11 w-11" active={busy} />
              <div className="min-w-0 flex-1">
                <h1 className="text-lg font-bold leading-tight">AIVO Coach</h1>
                <p className="flex items-center gap-1.5 text-xs text-mute"><span className={`h-1.5 w-1.5 rounded-full ${busy ? 'bg-gold' : 'bg-green-400'}`} /> {busy ? 'Typing...' : `${activeTab.label} coaching`}</p>
              </div>
              <button type="button" onClick={() => setHistoryOpen(true)} className="flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-2 text-xs font-semibold transition hover:bg-white/5 lg:hidden"><History size={14} /> History</button>
              <button type="button" onClick={startNewChat} disabled={locked} className="flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-2 text-xs font-semibold transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50 lg:hidden"><Plus size={14} /> New</button>
            </header>

            <div className="border-b border-white/10 px-4 py-2 sm:px-8">
              <nav aria-label="Conversation categories" role="tablist" className="relative mx-auto grid max-w-md grid-cols-3 rounded-full bg-white/5 p-1">
                <span aria-hidden="true" className="absolute bottom-1 left-1 top-1 rounded-full bg-gold transition-transform duration-300 ease-out motion-reduce:transition-none"
                  style={{ width: 'calc((100% - 0.5rem) / 3)', transform: `translateX(${tabIndex * 100}%)` }} />
                {TABS.map((tab) => (
                  <button key={tab.id} type="button" role="tab" aria-selected={category === tab.id} onClick={() => changeCategory(tab.id)} disabled={locked}
                    className={`relative flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed ${category === tab.id ? 'text-black' : 'text-mute hover:text-ink'}`}>
                    <tab.icon size={14} />{tab.label}
                  </button>
                ))}
              </nav>
            </div>

            <MessageList messages={messages} watch={[busy, error, saveFeedback]} className="px-4 py-6 sm:px-8">
              <div className="mx-auto max-w-3xl space-y-5">
                {historyError && <p role="alert" className="text-sm text-red-300">{historyError}</p>}
                {historyLoading && <p role="status" className="text-center text-sm text-mute">Loading conversation...</p>}
                {messages.length === 0 && !historyLoading && (
                  <div key={category} className="flex flex-col items-center pt-2 text-center sm:pt-8">
                    <div className="chat-float"><Avatar size="h-20 w-20" /></div>
                    <h2 className="chat-in mt-4 text-xl font-bold sm:text-2xl">Hi! I'm AIVO.</h2>
                    <p className="chat-in mt-1 max-w-sm text-sm text-mute">Ask me about {activeTab.hint}, or tap a question below to start.</p>
                    <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                      {quick.map(({ icon, text: suggestion }, i) => (
                        <Suggestion key={suggestion} icon={icon} delay={150 + i * 90} disabled={locked} onClick={() => submit(suggestion)}>{suggestion}</Suggestion>
                      ))}
                    </div>
                  </div>
                )}
                {messages.map((item, index) => item.role === 'assistant' ? (
                  <BotRow key={index}>
                    {category === 'workout'
                      ? <WorkoutChatSuggestion content={item.content} />
                      : category === 'nutrition'
                        ? <NutritionChatSuggestion content={item.content} />
                        : <><BotBubble>{item.content}</BotBubble><CopyButton text={item.content} /></>}
                    {category === 'workout' && parseWorkoutSuggestion(item.content) && messages[index - 1]?.role === 'user'
                      && saveButton(() => saveWorkoutSuggestion(messages[index - 1].content, item.content, index), index, 'workout plans')}
                    {category === 'nutrition' && parseNutritionSuggestion(item.content) && messages[index - 1]?.role === 'user'
                      && saveButton(() => saveNutritionSuggestion(messages[index - 1].content, item.content, index), index, 'meal plan')}
                  </BotRow>
                ) : (
                  <UserBubble key={index}>{item.content}</UserBubble>
                ))}
                {busy && <Typing />}
                {error && <p role="alert" className="chat-in rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-300">{error}</p>}
                {saveFeedback && <p role={saveFeedbackError ? 'alert' : 'status'} className={`chat-in rounded-xl border p-3 text-sm ${saveFeedbackError ? 'border-red-400/30 bg-red-400/10 text-red-300' : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'}`}>{saveFeedback}</p>}
              </div>
            </MessageList>

            <footer className="border-t border-white/10 px-4 pb-3 pt-3 sm:px-8">
              <div className="mx-auto max-w-3xl">
                <Composer value={text} onChange={setText} onSubmit={submit} busy={busy} disabled={historyLoading} placeholder={`Ask AIVO about ${activeTab.label.toLowerCase()}...`} />
                <p className="mt-2 text-center text-[11px] text-mute">AIVO can make mistakes. Check important health advice with a professional.</p>
              </div>
            </footer>
          </section>
        </div>
      </main>
    </div>
  )
}
