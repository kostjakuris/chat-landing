import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
   animate,
   type AnimationPlaybackControls,
   type MotionValue,
   type SpringOptions,
   type Transition,
   useMotionValue,
   useMotionValueEvent,
   useReducedMotion,
   useScroll,
   useSpring,
   useTransform,
} from 'motion/react'
import { isAboveViewport, progress as clampProgress } from '@/app/components/journeyUtils'

// Когда переход становится необратимым: на доле пути (по сглаженному прогрессу)
// или когда scrollY дошёл до lockScroll (его записывает провайдер по своим замерам)
type LockRule = { at: 'progress'; value: number } | { at: 'scroll' }

type ScrollCardsOptions = {
   // Веер-источник: если он целиком выше экрана в момент старта, страница открылась ниже него
   originRef: RefObject<Element | null>
   // Пружина, которая сглаживает скролл
   spring: SpringOptions
   lock: LockRule
   // Довод до конца после фиксации
   lockTransition: Transition
   // При «уменьшении движения»: freeze — прогресс всегда 0 (блок-приёмник сам рисует итоговое состояние),
   // step — прогресс переключается 0 → 1 на середине пути, без движения
   reducedMotion: 'freeze' | 'step'
   // Передать карточки блоку-приёмнику сразу, как только прогресс доехал до 1. Иначе провайдер вызывает handOff сам
   handOffOnArrive?: boolean
}

export type ScrollCards = {
   // false, если у пользователя включено «уменьшение движения»
   isEnabled: boolean
   // То же самое в виде MotionValue — для useTransform
   enabled: MotionValue<boolean>
   // Запустить привязку к скроллу — веер-источник вызывает, когда раскрылся. Путь отсчитывается от scrollY на этот момент,
   // поэтому если страница открылась не в самом верху, веер всё равно сначала раскрывается.
   // Возвращает true, если веер в этот момент целиком выше экрана (страница открылась ниже него):
   // тогда путь отсчитывается от верха страницы и проигрывается пружиной, а раскрытие веера можно сделать мгновенным
   start: () => boolean
   // scrollY, на котором прогресс доходит до 1. Записывает провайдер по своим замерам
   end: MotionValue<number | null>
   // scrollY фиксации для lock.at = 'scroll'. Записывает провайдер по своим замерам
   lockScroll: MotionValue<number | null>
   // scrollY, раньше которого путь не начинается, даже если веер уже раскрылся. null — без ограничения.
   // Записывает провайдер по своим замерам
   startFloor: MotionValue<number | null>
   // Прогресс перехода 0..1, который видят карточки. До фиксации повторяет скролл, после — доводится до 1
   progress: MotionValue<number>
   // true с момента фиксации: дальше от скролла ничего не зависит. Необратимо
   locked: MotionValue<boolean>
   // true, когда карточки переданы блоку-приёмнику: он рендерит свои, а веер-источник снова раскрыт. Необратимо
   isHandedOff: boolean
   // То же самое в виде MotionValue — для useTransform
   handedOff: MotionValue<boolean>
   handOff: () => void
   // Мгновенно закончить переход: зафиксировать, поставить прогресс в 1 и (при handOffOnArrive) передать карточки.
   // Прерывает довод, если он уже идёт. Можно вызвать и до start — тогда start уже ничего не изменит
   finish: () => void
}

// Общий механизм для связки «веер-источник → блок-приёмник» (CardsJourney, FanMorph): превращает scrollY в прогресс
// перехода 0..1, сглаженный пружиной; после фиксации доводит его до 1 сам; передаёт карточки блоку-приёмнику.
// Что именно делают карточки при этом прогрессе, решает провайдер
export function useScrollCards({ originRef, spring, lock, lockTransition, reducedMotion, handOffOnArrive = false }: ScrollCardsOptions): ScrollCards {
   const isEnabled = !useReducedMotion()
   const enabled = useMotionValue(isEnabled)
   const { scrollY } = useScroll()
   // scrollY, от которого отсчитывается путь. null — веер ещё не раскрылся, путь заморожен
   const startScroll = useMotionValue<number | null>(null)
   const end = useMotionValue<number | null>(null)
   const lockScroll = useMotionValue<number | null>(null)
   const startFloor = useMotionValue<number | null>(null)
   const progress = useMotionValue(0)
   const locked = useMotionValue(false)
   const [isHandedOff, setIsHandedOff] = useState(false)
   const handedOff = useMotionValue(false)
   const handOff = useCallback(() => setIsHandedOff(true), [])
   // Довод после фиксации — чтобы finish мог его прервать
   const lockAnimationRef = useRef<AnimationPlaybackControls | null>(null)

   useEffect(() => {
      enabled.set(isEnabled)
   }, [enabled, isEnabled])

   const start = useCallback(() => {
      if (startScroll.get() !== null) return false
      const isOffscreen = isAboveViewport(originRef.current)
      startScroll.set(isOffscreen ? 0 : window.scrollY)
      return isOffscreen
   }, [originRef, startScroll])

   // Функциональный useTransform подписывается только на MotionValue, прочитанные при первом вызове,
   // поэтому все .get() вызываются в начале, без условий.
   // «Сырой» прогресс — сколько проскроллено от старта (выше точки старта веер стоит на месте и раскрыт).
   // Конец остаётся на абсолютном end (его задаёт положение блока-приёмника в экране), сдвигается только начало.
   // Если старт уже за концом, путь целиком проигрывается пружиной
   const rawProgress = useTransform(() => {
      const scroll = scrollY.get()
      const started = startScroll.get()
      const floor = startFloor.get()
      const to = end.get()
      const isFrozen = reducedMotion === 'freeze' && !enabled.get()
      const from = started !== null && floor !== null ? Math.max(started, floor) : started
      return from !== null && to !== null && !isFrozen ? clampProgress(scroll, Math.min(from, to), to) : 0
   })
   // Сглаженный прогресс: пружина догоняет скролл. При медленном скролле почти не отстаёт,
   // при быстром — проигрывает движение целиком за своё время
   const smoothProgress = useSpring(rawProgress, spring)
   // Без анимаций в режиме step — ступенька на середине пути
   const steppedProgress = useTransform(() => Math.round(rawProgress.get()))

   const lockNow = () => {
      locked.set(true)
      const onArrive = handOffOnArrive ? handOff : undefined
      if (enabled.get()) {
         lockAnimationRef.current = animate(progress, 1, { ...lockTransition, onComplete: onArrive })
      } else {
         progress.set(1)
         onArrive?.()
      }
   }

   const finish = useCallback(() => {
      locked.set(true)
      lockAnimationRef.current?.stop()
      progress.set(1)
      if (handOffOnArrive) handOff()
   }, [handOff, handOffOnArrive, locked, progress])

   const checkLock = () => {
      const isLocked = locked.get()
      const from = startScroll.get()
      const scroll = scrollY.get()
      const lockAt = lockScroll.get()
      if (isLocked || from === null) return
      const isReached = lock.at === 'progress' ? progress.get() >= lock.value : lockAt !== null && scroll >= lockAt
      if (isReached) lockNow()
   }

   const follow = (latest: number) => {
      if (locked.get()) return
      progress.set(latest)
      checkLock()
   }

   useMotionValueEvent(smoothProgress, 'change', (latest) => {
      if (enabled.get()) follow(latest)
   })
   useMotionValueEvent(steppedProgress, 'change', (latest) => {
      if (!enabled.get() && reducedMotion === 'step') follow(latest)
   })
   // Фиксацию по scrollY проверяем и при скролле, и когда веер только раскрылся или пересчитались замеры:
   // страница может уже стоять ниже точки фиксации (быстрый скролл, восстановление скролла)
   useMotionValueEvent(scrollY, 'change', checkLock)
   useMotionValueEvent(startScroll, 'change', checkLock)
   useMotionValueEvent(lockScroll, 'change', checkLock)

   // Синхронизируем в layout-эффекте: в том же коммите, где блок-приёмник отрисовал свои карточки.
   // Карточки источника уедут только в следующем кадре, поэтому в приёмнике не бывает пустоты
   useLayoutEffect(() => {
      handedOff.set(isHandedOff)
   }, [handedOff, isHandedOff])

   return { isEnabled, enabled, start, end, lockScroll, startFloor, progress, locked, isHandedOff, handedOff, handOff, finish }
}
