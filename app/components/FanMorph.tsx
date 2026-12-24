'use client'

import { createContext, type ReactNode, type RefObject, useCallback, useContext, useEffect, useRef, useState } from 'react'
import {
   animate,
   easeInOut,
   type MotionValue,
   type SpringOptions,
   type Transition,
   useMotionValue,
   useMotionValueEvent,
   useTransform,
} from 'motion/react'
import { type Offset, progress, useRelayout } from '@/app/components/journeyUtils'
import { useScrollCards } from '@/app/components/useScrollCards'

// Положение карточки в веере-источнике относительно его блока (x/y в px, rotate в градусах)
export type CardPose = { x: number; y: number; rotate: number }

// Место карточки в «лесенке»: левый верхний угол в px. isRaised — карточка лежит поверх обеих соседок
export type Slot = Offset & { isRaised?: boolean }

type FanMorphValue = {
   // Блок передней карточки стопки в ArtistsAndBuyers: от него отсчитываются положения карточек в веере-источнике
   originRef: RefObject<HTMLUListElement | null>
   // Блок карточек в ArtMeetsMarket: от него отсчитываются места карточек в «лесенке»
   targetRef: RefObject<HTMLDivElement | null>
   // ArtMeetsMarket сообщает места карточек (левый верхний угол в px от левого верхнего угла targetRef), слева направо
   setSlots: (slots: Slot[]) => void
   // Запустить привязку к скроллу — ArtistsAndBuyers вызывает, когда стопка начала раскрываться веером.
   // Перестроение отсчитывается от scrollY на этот момент. Возвращает true, если стопка в этот момент
   // целиком выше экрана (страница открылась ниже неё)
   startMorph: () => boolean
   // Мгновенно поставить карточки в «лесенку» и передать её ArtMeetsMarket — когда страница открылась ещё ниже,
   // на OurVision (VisionMorph): перестроение веер → «лесенка» там никто не видит
   finishMorph: () => void
   // Прогресс перестроения 0..1: 0 — карточки в веере ArtistsAndBuyers, 1 — в «лесенке» ArtMeetsMarket
   morph: MotionValue<number>
   // Смещение каждого места «лесенки» от блока передней карточки в источнике (в px), слева направо
   slotShifts: MotionValue<Slot[]>
   cardHeight: MotionValue<number>
   // true, когда «лесенка» передана в ArtMeetsMarket: с этого момента там рендерятся свои карточки,
   // а карточки ArtistsAndBuyers возвращаются в раскрытый веер. Необратимо
   isHandedOff: boolean
   // То же самое в виде MotionValue — для useTransform
   handedOff: MotionValue<boolean>
   // Проявление карточек, вернувшихся в веер ArtistsAndBuyers после передачи, 0..1
   fanReturn: MotionValue<number>
}

// Перестроение заканчивается, когда центр блока карточек ArtMeetsMarket в центре экрана
const MORPH_END_VIEWPORT_POSITION = 0.5
// Пружина сглаживает скролл: карточки отстают от него и едут плавно (~1.6 с на рывок скролла),
// даже если скролл прыгнул мгновенно.
// damping ≈ 2·√stiffness — почти критическое затухание: без перелёта и без долгого «доползания» в конце
const MORPH_SPRING: SpringOptions = { stiffness: 28, damping: 10.5, restDelta: 0.0005 }
// Прогресс, после которого карточки считаются вставшими в «лесенку» (показываем баббл)
const MORPHED_THRESHOLD = 0.98
// Как только верх «лесенки» поднялся до этой доли высоты экрана (блок показался снизу), перестроение необратимо
// (как посадка в Marketplace): карточки без остановки доезжают до мест сами, уже не дожидаясь скролла.
// «Лесенка» остаётся в ArtMeetsMarket, а веер в ArtistsAndBuyers снова раскрыт, куда бы ни скроллили
const LOCK_VIEWPORT_POSITION = 0.7
// Довод после фиксации — пружина без перелёта. Она подхватывает текущую скорость карточек, поэтому рывка нет
const LOCK_TRANSITION: Transition = { type: 'spring', visualDuration: 1.7, bounce: 0 }
// Проявление карточек, вернувшихся в веер ArtistsAndBuyers. Обычно он в этот момент выше экрана,
// но если виден, карточки не появляются в нём рывком
const FAN_RETURN_TRANSITION: Transition = { duration: 0.5, ease: 'easeOut' }
// Доля пути карточки, после которой приподнятая карточка (Slot.isRaised) ложится поверх соседок —
// почти сразу после начала полёта. Если проскроллить обратно, до старта, порядок снова как в веере ArtistsAndBuyers:
// передняя сверху
const RAISE_AT = 0.02

const FanMorphContext = createContext<FanMorphValue | null>(null)

export function useFanMorph() {
   const context = useContext(FanMorphContext)
   if (!context) throw new Error('useFanMorph must be used inside FanMorphProvider')
   return context
}

// Слои карточки веера-источника, которые ведёт перестроение: x/y и zIndex — на внешний слой, rotate — на внутренний,
// вокруг самой карточки (компенсирует поворот из веера). Смещения и повороты разнесены по разным слоям,
// потому что поворот внешнего слоя повернул бы и смещение внутреннего.
// slot — место карточки в «лесенке», toPose — её положение в веере-источнике по высоте карточки в px,
// [start, end] — на каком участке общего прогресса едет именно эта карточка
export function useMorphCard(slot: number, toPose: (cardHeight: number) => CardPose, start: number, end: number) {
   const { morph, slotShifts, cardHeight, handedOff, fanReturn } = useFanMorph()
   // Пересчитывается только при изменении размера карточки, а не каждый кадр
   const pose = useTransform(() => toPose(cardHeight.get()))
   const t = useTransform(() => easeInOut(progress(morph.get(), start, end)))

   // Функциональный useTransform подписывается только на MotionValue, прочитанные при первом вызове,
   // поэтому все .get() вызываются в начале, без условий.
   // Путь — прямая от места в веере до места в «лесенке». После передачи карточка возвращается в веер
   const x = useTransform(() => {
      const p = t.get()
      const shift = slotShifts.get()[slot]
      const from = pose.get().x
      return shift && !handedOff.get() ? p * (shift.x - from) : 0
   })
   const y = useTransform(() => {
      const p = t.get()
      const shift = slotShifts.get()[slot]
      const from = pose.get().y
      return shift && !handedOff.get() ? p * (shift.y - from) : 0
   })
   const rotate = useTransform(() => {
      const p = t.get()
      const angle = pose.get().rotate
      return handedOff.get() ? 0 : -angle * p
   })
   const opacity = useTransform(() => {
      const appear = fanReturn.get()
      return handedOff.get() ? appear : 1
   })
   const zIndex = useTransform(() => {
      const p = t.get()
      const isRaised = slotShifts.get()[slot]?.isRaised ?? false
      return isRaised && p >= RAISE_AT && !handedOff.get() ? 1 : 0
   })

   return { x, y, rotate, opacity, zIndex }
}

// true, когда карточки встали в «лесенку»
export function useIsMorphed() {
   const { morph } = useFanMorph()
   const [isMorphed, setIsMorphed] = useState(false)
   // morph меняется каждый кадр, но setState с тем же значением React пропускает — ре-рендер только на пороге
   useMotionValueEvent(morph, 'change', (latest) => setIsMorphed(latest > MORPHED_THRESHOLD))
   return isMorphed
}

// Провайдер связывает веер ArtistsAndBuyers и «лесенку» ArtMeetsMarket: при скролле вниз каждая карточка веера
// плавно едет из своего места в веере прямо на своё место в «лесенке», при скролле вверх (пока «лесенка»
// не показалась снизу, см. LOCK_VIEWPORT_POSITION) — обратно. Пока карточки едут, они живут в ArtistsAndBuyers. Когда доехали, «лесенку» рисует
// ArtMeetsMarket своими карточками, а карточки ArtistsAndBuyers возвращаются в раскрытый веер — как веер в Showcase
export default function FanMorphProvider({ children }: { children: ReactNode }) {
   const originRef = useRef<HTMLUListElement>(null)
   const targetRef = useRef<HTMLDivElement>(null)
   // Прогресс перестроения по скроллу, фиксация на LOCK_VIEWPORT_POSITION и передача «лесенки» — общий механизм.
   // Без анимаций карточки не едут, а переставляются в «лесенку» на середине пути (step)
   const {
      start: startMorph,
      finish: finishMorph,
      end: morphEnd,
      lockScroll,
      progress: morph,
      isHandedOff,
      handedOff,
   } = useScrollCards({
      originRef,
      spring: MORPH_SPRING,
      lock: { at: 'scroll' },
      lockTransition: LOCK_TRANSITION,
      reducedMotion: 'step',
      handOffOnArrive: true,
   })
   const slotsRef = useRef<Slot[]>([])
   const slotShifts = useMotionValue<Slot[]>([])
   const cardHeight = useMotionValue(0)
   const fanReturn = useMotionValue(0)

   const measure = useCallback(() => {
      const origin = originRef.current
      const target = targetRef.current
      if (!origin || !target || slotsRef.current.length === 0) return

      // Меряем элементы без transform от перестроения (блок стопки и блок «лесенки»), поэтому значения не зависят от анимации
      const originRect = origin.getBoundingClientRect()
      const targetRect = target.getBoundingClientRect()
      slotShifts.set(
         slotsRef.current.map((slot) => ({
            x: targetRect.left + slot.x - originRect.left,
            y: targetRect.top + slot.y - originRect.top,
            isRaised: slot.isRaised,
         }))
      )
      cardHeight.set(originRect.height)

      const viewportHeight = window.innerHeight
      const maxScroll = document.documentElement.scrollHeight - viewportHeight
      const targetTop = targetRect.top + window.scrollY
      const targetCenter = targetTop + targetRect.height / 2
      // Не дальше максимально возможного скролла — иначе на короткой странице перестроение никогда бы не закончилось
      const toScroll = (scroll: number) => Math.max(1, Math.min(scroll, maxScroll))
      morphEnd.set(toScroll(targetCenter - viewportHeight * MORPH_END_VIEWPORT_POSITION))
      lockScroll.set(toScroll(targetTop - viewportHeight * LOCK_VIEWPORT_POSITION))
   }, [cardHeight, lockScroll, morphEnd, slotShifts])

   useRelayout(measure)

   const setSlots = useCallback(
      (slots: Slot[]) => {
         slotsRef.current = slots
         measure()
      },
      [measure]
   )

   useEffect(() => {
      if (!isHandedOff) return
      const animation = animate(fanReturn, 1, FAN_RETURN_TRANSITION)
      return () => animation.stop()
   }, [fanReturn, isHandedOff])

   return (
      <FanMorphContext
         value={{ originRef, targetRef, setSlots, startMorph, finishMorph, morph, slotShifts, cardHeight, isHandedOff, handedOff, fanReturn }}
      >
         {children}
      </FanMorphContext>
   )
}
