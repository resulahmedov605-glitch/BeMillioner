import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Film,
  FlaskConical,
  Gauge,
  Globe2,
  Home,
  Landmark,
  LoaderCircle,
  Medal,
  Music2,
  Palette,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trophy,
  UsersRound,
  Utensils,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import Aurora from './Components/react-bits/Aurora'
import BubbleMenu, { type BubbleMenuItem } from './Components/react-bits/BubbleMenu'
import ClickSpark from './Components/react-bits/ClickSpark'
import StaggeredMenu, { type StaggeredMenuItem } from './Components/react-bits/StaggeredMenu'

type Difficulty = (typeof difficultyOptions)[number]['id']
type CategoryId = (typeof categoryOptions)[number]['id']
type Screen = 'home' | 'quiz' | 'results'

type TriviaQuestion = {
  id: string
  category: string
  correctAnswer: string
  incorrectAnswers: string[]
  question: {
    text: string
  }
  difficulty: string
  tags: string[]
}

type QuizQuestion = TriviaQuestion & {
  answers: string[]
}

type LoadOptions = {
  jumpTo?: Screen
  announce?: boolean
}

type CategoryOption = {
  id:
    | 'history'
    | 'geography'
    | 'science'
    | 'general_knowledge'
    | 'arts_and_literature'
    | 'film_and_tv'
    | 'food_and_drink'
    | 'music'
    | 'society_and_culture'
    | 'sports_and_leisure'
  label: string
  icon: LucideIcon
}

const categoryOptions = [
  { id: 'history', label: 'Tarix', icon: Landmark },
  { id: 'geography', label: 'Coğrafiya', icon: Globe2 },
  { id: 'science', label: 'Elm', icon: FlaskConical },
  { id: 'general_knowledge', label: 'Ümumi bilik', icon: BookOpen },
  { id: 'arts_and_literature', label: 'İncəsənət', icon: Palette },
  { id: 'film_and_tv', label: 'Film və TV', icon: Film },
  { id: 'food_and_drink', label: 'Qida', icon: Utensils },
  { id: 'music', label: 'Musiqi', icon: Music2 },
  { id: 'society_and_culture', label: 'Cəmiyyət', icon: UsersRound },
  { id: 'sports_and_leisure', label: 'İdman', icon: Dumbbell },
] as const satisfies readonly CategoryOption[]

const difficultyOptions = [
  { id: 'easy', label: 'Asan' },
  { id: 'medium', label: 'Orta' },
  { id: 'hard', label: 'Çətin' },
] as const

const auroraStops = ['#11d7b5', '#4f8cff', '#f7c948']
const apiBase = 'https://the-trivia-api.com/v2/questions'

const shuffle = <T,>(items: T[]) => {
  const next = [...items]

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const current = next[index]

    next[index] = next[swapIndex]
    next[swapIndex] = current
  }

  return next
}

const getCategoryLabel = (id: CategoryId) => categoryOptions.find((item) => item.id === id)?.label ?? id
const getDifficultyLabel = (id: Difficulty) => difficultyOptions.find((item) => item.id === id)?.label ?? id

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [category, setCategory] = useState<CategoryId>('history')
  const [difficulty, setDifficulty] = useState<Difficulty>('hard')
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answersById, setAnswersById] = useState<Record<string, string>>({})
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const requestIdRef = useRef(0)

  const activeQuestion = questions[currentIndex]
  const selectedAnswer = activeQuestion ? answersById[activeQuestion.id] : undefined
  const answeredCount = Object.keys(answersById).length
  const progress = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0
  const scorePercent = questions.length ? Math.round((score / questions.length) * 100) : 0

  const loadQuestions = useCallback(async (nextCategory: CategoryId, nextDifficulty: Difficulty, options: LoadOptions = {}) => {
    const currentRequest = requestIdRef.current + 1
    const params = new URLSearchParams({
      categories: nextCategory,
      difficulties: nextDifficulty,
      limit: '10',
    })

    requestIdRef.current = currentRequest
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${apiBase}?${params.toString()}`)

      if (!response.ok) {
        throw new Error('Trivia API cavab vermədi')
      }

      const data = (await response.json()) as TriviaQuestion[]

      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Bu seçim üçün sual tapılmadı')
      }

      const preparedQuestions = data.map((question) => ({
        ...question,
        answers: shuffle([question.correctAnswer, ...question.incorrectAnswers]),
      }))

      if (requestIdRef.current !== currentRequest) {
        return
      }

      setQuestions(preparedQuestions)
      setCurrentIndex(0)
      setAnswersById({})
      setScore(0)
      setStreak(0)

      if (options.jumpTo) {
        setScreen(options.jumpTo)
      }

      if (options.announce) {
        toast.success(`${getCategoryLabel(nextCategory)} / ${getDifficultyLabel(nextDifficulty)} sualları hazırdır`)
      }
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Sual yüklənərkən xəta baş verdi'

      if (requestIdRef.current === currentRequest) {
        setError(message)
        toast.error(message)
      }
    } finally {
      if (requestIdRef.current === currentRequest) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadQuestions('history', 'hard')
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadQuestions])

  const startQuiz = useCallback(() => {
    if (loading) {
      return
    }

    if (questions.length === 0) {
      void loadQuestions(category, difficulty, { jumpTo: 'quiz', announce: true })
      return
    }

    setCurrentIndex(0)
    setAnswersById({})
    setScore(0)
    setStreak(0)
    setScreen('quiz')
    toast.info('Quiz başladı')
  }, [category, difficulty, loadQuestions, loading, questions.length])

  const refreshCurrentSet = useCallback(
    (jumpTo: Screen = 'quiz') => {
      void loadQuestions(category, difficulty, { jumpTo, announce: true })
    },
    [category, difficulty, loadQuestions],
  )

  const applyCategory = useCallback(
    (nextCategory: CategoryId) => {
      setCategory(nextCategory)
      void loadQuestions(nextCategory, difficulty, { jumpTo: 'quiz', announce: true })
    },
    [difficulty, loadQuestions],
  )

  const applyDifficulty = useCallback(
    (nextDifficulty: Difficulty) => {
      setDifficulty(nextDifficulty)
      void loadQuestions(category, nextDifficulty, { jumpTo: 'quiz', announce: true })
    },
    [category, loadQuestions],
  )

  const chooseAnswer = (answer: string) => {
    if (!activeQuestion || selectedAnswer) {
      return
    }

    const isCorrect = answer === activeQuestion.correctAnswer

    setAnswersById((current) => ({ ...current, [activeQuestion.id]: answer }))

    if (isCorrect) {
      setScore((current) => current + 1)
      setStreak((current) => current + 1)
      toast.success('Düz cavab!')
    } else {
      setStreak(0)
      toast.error(`Yanlış cavab. Düzgün: ${activeQuestion.correctAnswer}`)
    }
  }

  const goNext = () => {
    if (!activeQuestion || !selectedAnswer) {
      return
    }

    if (currentIndex >= questions.length - 1) {
      setScreen('results')
      toast.info(`Nəticə: ${score}/${questions.length}`)
      return
    }

    setCurrentIndex((current) => current + 1)
  }

  const bubbleItems = useMemo<BubbleMenuItem[]>(() => {
    const difficultyItems = difficultyOptions.map((item) => ({
      label: item.label,
      detail: 'Çətinlik',
      icon: <Gauge size={17} />,
      active: difficulty === item.id,
      onClick: () => applyDifficulty(item.id),
    }))

    const categoryItems = categoryOptions.slice(0, 5).map((item) => {
      const Icon = item.icon

      return {
        label: item.label,
        detail: 'Kateqoriya',
        icon: <Icon size={17} />,
        active: category === item.id,
        onClick: () => applyCategory(item.id),
      }
    })

    return [
      ...difficultyItems,
      ...categoryItems,
      {
        label: 'Yenilə',
        detail: 'Yeni set',
        icon: <RefreshCw size={17} />,
        active: false,
        onClick: () => refreshCurrentSet(screen === 'home' ? 'home' : 'quiz'),
      },
    ]
  }, [applyCategory, applyDifficulty, category, difficulty, refreshCurrentSet, screen])

  const sidebarItems = useMemo<StaggeredMenuItem[]>(
    () => [
      {
        label: 'Ana səhifə',
        meta: 'Aurora giriş',
        icon: <Home size={18} />,
        active: screen === 'home',
        onClick: () => setScreen('home'),
      },
      {
        label: 'Quiz',
        meta: `${questions.length || 10} sual`,
        icon: <Play size={18} />,
        active: screen === 'quiz',
        onClick: startQuiz,
      },
      {
        label: 'Nəticə',
        meta: `${scorePercent}% tamamlandı`,
        icon: <Trophy size={18} />,
        active: screen === 'results',
        onClick: () => {
          if (answeredCount === 0) {
            toast.info('Əvvəlcə bir neçə suala cavab ver')
            return
          }

          setScreen('results')
        },
      },
      {
        label: 'Yeni suallar',
        meta: 'API-dən yenilə',
        icon: <RefreshCw size={18} />,
        onClick: () => refreshCurrentSet('quiz'),
      },
      ...categoryOptions.map((item) => {
        const Icon = item.icon

        return {
          label: item.label,
          meta: 'Kateqoriya',
          icon: <Icon size={18} />,
          active: category === item.id,
          onClick: () => applyCategory(item.id),
        }
      }),
    ],
    [answeredCount, applyCategory, category, questions.length, refreshCurrentSet, scorePercent, screen, startQuiz],
  )

  const sidebarFooter = (
    <div className="rounded-lg border border-white/10 bg-white/[0.06] p-4 text-sm">
      <p className="text-white/55">Hazırki seçim</p>
      <p className="mt-1 font-semibold text-white">
        {getCategoryLabel(category)} / {getDifficultyLabel(difficulty)}
      </p>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-emerald-300" style={{ width: `${progress}%` }} />
      </div>
    </div>
  )

  const renderHome = () => (
    <section className="relative min-h-dvh overflow-hidden px-4 pb-16 pt-32 text-white sm:px-6 lg:pt-36">
      <div className="absolute inset-0">
        <Aurora colorStops={auroraStops} amplitude={1.25} blend={0.5} speed={0.75} />
      </div>
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 18% 18%, rgba(16, 185, 129, 0.18), transparent 34%), radial-gradient(circle at 82% 24%, rgba(247, 201, 72, 0.16), transparent 30%), linear-gradient(180deg, rgba(5, 7, 13, 0.5), #05070d 78%)',
        }}
      />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-4 py-2 text-sm font-semibold text-cyan-100 backdrop-blur">
            <Sparkles size={17} />
            React Bits animasiyalı quiz
          </div>

          <h1 className="max-w-4xl text-5xl font-black leading-[0.95] tracking-normal text-white sm:text-6xl lg:text-7xl">
            BeMillioner
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-white/72">
            Tarixdən başlayırıq, çətin suallarla xal toplayırıq və hər klikdə kiçik bir qığılcım buraxırıq.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={startQuiz}
              disabled={loading}
              className="inline-flex cursor-pointer min-h-12 items-center gap-2 rounded-full bg-amber-300 px-5 py-3 font-bold text-slate-950 shadow-xl shadow-amber-950/25 transition hover:-translate-y-0.5 hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <LoaderCircle className="animate-spin" size={19} /> : <Play size={19} />}
              Başla
            </button>
            <button
              type="button"
              onClick={() => refreshCurrentSet('home')}
              disabled={loading}
              className="inline-flex cursor-pointer min-h-12 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-5 py-3 font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:border-cyan-200/60 hover:bg-cyan-200 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={loading ? 'animate-spin' : ''} size={19} />
              Yeni suallar
            </button>
          </div>

          <div className="mt-10 grid max-w-2xl grid-cols-3 gap-3">
            {[
              ['Set', `${questions.length || 10}`],
              ['Xal', `${score}`],
              ['Seriya', `${streak}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
                <p className="text-xs font-semibold tracking-[0.22em] text-white/45 uppercase">{label}</p>
                <p className="mt-2 text-2xl font-black">{value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div className="rounded-lg border border-white/10 bg-white/[0.08] p-5 shadow-2xl shadow-black/30 backdrop-blur-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-[0.3em] text-emerald-200 uppercase">Aktiv set</p>
                <h2 className="mt-2 text-2xl font-black">{getCategoryLabel(category)}</h2>
              </div>
              <div className="grid h-24 w-24 place-items-center rounded-lg border border-amber-300/35 bg-amber-300 text-slate-950 shadow-xl shadow-amber-950/25">
                <Trophy size={44} strokeWidth={2.4} />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-white/10 bg-black/20 p-4">
                <p className="text-sm text-white/55">Çətinlik</p>
                <p className="mt-1 text-xl font-bold">{getDifficultyLabel(difficulty)}</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/20 p-4">
                <p className="text-sm text-white/55">Progress</p>
                <p className="mt-1 text-xl font-bold">{progress}%</p>
              </div>
            </div>

            {error ? (
              <div className="mt-4 rounded-lg border border-rose-300/30 bg-rose-500/15 p-3 text-sm text-rose-100">{error}</div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )

  const renderQuiz = () => {
    if (loading && questions.length === 0) {
      return (
        <section className="grid min-h-dvh place-items-center bg-[#05070d] px-4 pt-28 text-white">
          <LoaderCircle className="animate-spin text-amber-300" size={42} />
        </section>
      )
    }

    if (!activeQuestion) {
      return (
        <section className="grid min-h-dvh place-items-center bg-[#05070d] px-4 pt-28 text-white">
          <div className="rounded-lg border border-white/10 bg-white/[0.07] p-6 text-center backdrop-blur">
            <p className="text-lg font-semibold">Sual hazır deyil</p>
            <button
              type="button"
              onClick={() => refreshCurrentSet('quiz')}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-amber-300 px-5 py-3 font-bold text-slate-950"
            >
              <RefreshCw size={18} />
              Yenilə
            </button>
          </div>
        </section>
      )
    }

    return (
      <section
        className="min-h-dvh px-4 pb-16 pt-32 text-white sm:px-6 lg:pt-36"
        style={{
          background:
            'radial-gradient(circle at 14% 20%, rgba(20, 184, 166, 0.16), transparent 32%), radial-gradient(circle at 86% 22%, rgba(244, 63, 94, 0.12), transparent 28%), radial-gradient(circle at 52% 92%, rgba(245, 158, 11, 0.14), transparent 34%), #05070d',
        }}
      >
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold tracking-[0.28em] text-cyan-200 uppercase">
                Sual {currentIndex + 1} / {questions.length}
              </p>
              <h2 className="mt-2 text-3xl font-black sm:text-4xl">{getCategoryLabel(category)}</h2>
            </div>
            <div className="flex gap-2">
              <div className="rounded-lg border border-white/10 bg-white/[0.07] px-4 py-3 text-right backdrop-blur">
                <p className="text-xs text-white/50">Xal</p>
                <p className="font-black">{score}</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.07] px-4 py-3 text-right backdrop-blur">
                <p className="text-xs text-white/50">Seriya</p>
                <p className="font-black">{streak}</p>
              </div>
            </div>
          </div>

          <div className="mb-6 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-emerald-300 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>

          <div className="rounded-lg border border-white/10 bg-white/[0.07] p-5 shadow-2xl shadow-black/25 backdrop-blur-xl sm:p-7">
            <div className="mb-5 flex flex-wrap gap-2">
              {[activeQuestion.difficulty, ...activeQuestion.tags.slice(0, 3)].map((tag) => (
                <span key={tag} className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs font-semibold text-white/65">
                  {tag.replaceAll('_', ' ')}
                </span>
              ))}
            </div>

            <h3 className="text-2xl font-black leading-tight sm:text-3xl">{activeQuestion.question.text}</h3>

            <div className="mt-7 grid gap-3">
              {activeQuestion.answers.map((answer, index) => {
                const isCorrect = selectedAnswer && answer === activeQuestion.correctAnswer
                const isWrongSelection = selectedAnswer && answer === selectedAnswer && answer !== activeQuestion.correctAnswer
                const marker = String.fromCharCode(65 + index)

                return (
                  <button
                    type="button"
                    key={answer}
                    onClick={() => chooseAnswer(answer)}
                    disabled={Boolean(selectedAnswer)}
                    className={`flex min-h-16 cursor-pointer items-center gap-4 rounded-lg border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-amber-300 ${
                      isCorrect
                        ? 'border-emerald-300 bg-emerald-300 text-slate-950'
                        : isWrongSelection
                          ? 'border-rose-300 bg-rose-500 text-white'
                          : 'border-white/10 bg-slate-950/45 text-white hover:-translate-y-0.5 hover:border-cyan-200/60 hover:bg-cyan-200 hover:text-slate-950 disabled:hover:translate-y-0 disabled:hover:border-white/10 disabled:hover:bg-slate-950/45 disabled:hover:text-white'
                    }`}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/20 text-sm font-black">{marker}</span>
                    <span className="font-semibold">{answer}</span>
                    {isCorrect ? <CheckCircle2 className="ml-auto shrink-0" size={22} /> : null}
                    {isWrongSelection ? <XCircle className="ml-auto shrink-0" size={22} /> : null}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => refreshCurrentSet('quiz')}
              className="inline-flex cursor-pointer min-h-12 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-5 py-3 font-bold text-white backdrop-blur transition hover:border-cyan-200/60 hover:bg-cyan-200 hover:text-slate-950"
            >
              <RotateCcw size={18} />
              Yenidən
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={!selectedAnswer}
              className="inline-flex cursor-pointer min-h-12 items-center gap-2 rounded-full bg-amber-300 px-5 py-3 font-bold text-slate-950 shadow-xl shadow-amber-950/25 transition hover:-translate-y-0.5 hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {currentIndex === questions.length - 1 ? 'Nəticəyə bax' : 'Növbəti'}
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>
    )
  }

  const renderResults = () => (
    <section
      className="min-h-dvh px-4 pb-16 pt-32 text-white sm:px-6 lg:pt-36"
      style={{
        background:
          'radial-gradient(circle at 20% 18%, rgba(34, 211, 238, 0.15), transparent 32%), radial-gradient(circle at 80% 20%, rgba(251, 191, 36, 0.15), transparent 30%), radial-gradient(circle at 50% 96%, rgba(16, 185, 129, 0.15), transparent 34%), #05070d',
      }}
    >
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-lg border border-white/10 bg-white/[0.07] p-6 shadow-2xl shadow-black/25 backdrop-blur-xl">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-amber-300 text-slate-950">
            {scorePercent >= 70 ? <Trophy size={30} /> : <Medal size={30} />}
          </div>
          <p className="mt-6 text-sm font-semibold tracking-[0.3em] text-cyan-200 uppercase">Nəticə</p>
          <h2 className="mt-2 text-5xl font-black">{scorePercent}%</h2>
          <p className="mt-3 text-white/65">
            {score} düzgün cavab / {questions.length || 10} sual
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-white/10 bg-black/20 p-4">
              <p className="text-sm text-white/55">Kateqoriya</p>
              <p className="mt-1 font-bold">{getCategoryLabel(category)}</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/20 p-4">
              <p className="text-sm text-white/55">Çətinlik</p>
              <p className="mt-1 font-bold">{getDifficultyLabel(difficulty)}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={startQuiz}
              className="inline-flex cursor-pointer min-h-12 items-center gap-2 rounded-full bg-amber-300 px-5 py-3 font-bold text-slate-950 transition hover:-translate-y-0.5 hover:bg-amber-200"
            >
              <Play size={18} />
              Təkrar oyna
            </button>
            <button
              type="button"
              onClick={() => refreshCurrentSet('quiz')}
              className="inline-flex cursor-pointer min-h-12 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-5 py-3 font-bold text-white backdrop-blur transition hover:border-cyan-200/60 hover:bg-cyan-200 hover:text-slate-950"
            >
              <RefreshCw size={18} />
              Yeni set
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-white/[0.07] p-5 shadow-2xl shadow-black/25 backdrop-blur-xl">
          <p className="mb-4 text-sm font-semibold tracking-[0.28em] text-emerald-200 uppercase">Cavab icmalı</p>
          <div className="grid max-h-[620px] gap-3 overflow-auto pr-1">
            {questions.map((question, index) => {
              const answer = answersById[question.id]
              const isCorrect = answer === question.correctAnswer

              return (
                <div key={question.id} className="rounded-lg border border-white/10 bg-slate-950/45 p-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                        isCorrect ? 'bg-emerald-300 text-slate-950' : 'bg-rose-500 text-white'
                      }`}
                    >
                      {isCorrect ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white/50">#{index + 1}</p>
                      <p className="mt-1 font-semibold">{question.question.text}</p>
                      <p className="mt-2 text-sm text-white/55">Sənin cavabın: {answer ?? 'Cavabsız'}</p>
                      <p className="text-sm text-emerald-200">Düzgün cavab: {question.correctAnswer}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )

  return (
    <ClickSpark className="min-h-screen bg-[#05070d] text-white" sparkColor="#67e8f9" sparkCount={12} sparkRadius={24}>
      <ToastContainer position="top-center" theme="dark" autoClose={1800} newestOnTop closeOnClick pauseOnHover={false} />
      <BubbleMenu title="BeMillioner" subtitle={`${getCategoryLabel(category)} / ${getDifficultyLabel(difficulty)}`} items={bubbleItems} />
      <StaggeredMenu items={sidebarItems} footer={sidebarFooter} />

      <main className="min-h-screen">
        {screen === 'home' ? renderHome() : null}
        {screen === 'quiz' ? renderQuiz() : null}
        {screen === 'results' ? renderResults() : null}
      </main>
    </ClickSpark>
  )
}
