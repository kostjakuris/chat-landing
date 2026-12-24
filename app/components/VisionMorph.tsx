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
import { useFanMorph } from '@/app/components/FanMorph'
import { FAN_CARD_HEIGHT_EM, isMobileHiddenSlot } from '@/app/components/FanningCardStack'
import { type Offset, progress, useAfterScrollRestore, useRelayout } from '@/app/components/journeyUtils'
import { useScrollCards } from '@/app/components/useScrollCards'

// Ячейка сетки панели OurVision для каждого места «лесенки» ArtMeetsMarket (слева направо).
// Сетка 3×2, ячейки по строкам: 0 1 2 / 3 4 5
const LADDER_TO_CELL = [0, 1, 1, 2, 3, 4, 5]
export const GRID_CELLS_COUNT = 6
const LADDER_SLOTS_COUNT = LADDER_TO_CELL.length
// На планшете и мобилке (max-tablet) в «лесенке» 4 карточки (isMobileHiddenSlot) — в эти ячейки никто не приезжает,
// и OurVision их скрывает: оставшиеся 4 ячейки (0, 1, 3, 5) складываются в сетку 2×2
export const MOBILE_EMPTY_CELLS = Array.from({ length: GRID_CELLS_COUNT }, (_, cell) => cell).filter(
   (cell) => !LADDER_TO_CELL.some((target, slot) => target === cell && !isMobileHiddenSlot(slot))
)
// Вторая слева карточка «лесенки» лишняя: летит вместе с соседкой справа в ту же ячейку и тает в самом конце пути.
// Карточки одинаковые, поэтому растворение поверх соседки не видно как отдельная карточка
const VANISHING_SLOT = 1
// Участок пути (после easeInOut), на котором лишняя карточка исчезает — «практически на месте»
const VANISH_START = 0.7
const VANISH_END = 0.95

// Первой трогается самая правая карточка «лесенки» (она ближе всех к панели), каждая следующая влево — с этой задержкой
const MORPH_STAGGER = 0.03
const MORPH_SPAN = 1 - (LADDER_SLOTS_COUNT - 1) * MORPH_STAGGER
// Тот же характер, что у перестроения веер → «лесенка» (FanMorph)
const MORPH_SPRING: SpringOptions = { stiffness: 28, damping: 10.5, restDelta: 0.0005 }
const LOCK_TRANSITION: Transition = { type: 'spring', visualDuration: 1.7, bounce: 0 }
const LADDER_RETURN_TRANSITION: Transition = { duration: 0.5, ease: 'easeOut' }
// Когда верх окна карточек панели поднимется до этой доли высоты экрана, карточки трогаются из «лесенки»
// и сразу летят до конца сами (фиксация в точке старта), не дожидаясь дальнейшего скролла
const MORPH_START_VIEWPORT_POSITION = 0.6
// Перестроение заканчивается, когда центр окна карточек панели в центре экрана
const MORPH_END_VIEWPORT_POSITION = 0.5
// Прогресс, после которого карточки считаются уехавшими из «лесенки» (прячем баббл)
const LEAVE_THRESHOLD = 0.01
// Летящие карточки лежат над панелью OurVision (она позже в DOM), но под бабблами (z-20)
const FLYING_Z_INDEX = 10
// Запас clip-path за краями карточки (px), чтобы не обрезать её тень, пока карточка не долетела до окна панели
const SHADOW_ROOM = 80

// Сколько обрезать с каждой стороны карточки, стоящей в ячейке: окно карточек панели обрезает крайние ряды и колонки (px).
// Отрицательное значение — край ячейки внутри окна
type Inset = { top: number; right: number; bottom: number; left: number }
// Путь карточки «лесенки» до её ячейки (px), обрезка в ячейке и масштаб: на ноутбуке и планшете панель растянута
// на всё место рядом с текстом, и карточки в ней крупнее карточек «лесенки»
type CellShift = Offset & { clip: Inset; scale: number }

type VisionMorphValue = {
   // Окно карточек в панели OurVision (обрезает сетку)
   windowRef: RefObject<HTMLDivElement | null>
   // Ячейки сетки панели, по строкам
   cellRefs: RefObject<(HTMLLIElement | null)[]>
   // ArtMeetsMarket сообщает места карточек «лесенки» (левый верхний угол в px от блока «лесенки»), слева направо
   setLadderSlots: (slots: Offset[]) => void
   // Прогресс перестроения 0..1: 0 — карточки в «лесенке», 1 — в сетке панели
   morph: MotionValue<number>
   shifts: MotionValue<CellShift[]>
   // true, когда сетка передана в OurVision: там рендерятся свои карточки, а «лесенка» снова собрана. Необратимо
   isHandedOff: boolean
   handedOff: MotionValue<boolean>
   // Проявление карточек, вернувшихся в «лесенку» после передачи, 0..1
   ladderReturn: MotionValue<number>
}

const VisionMorphContext = createContext<VisionMorphValue | null>(null)

export function useVisionMorph() {
   const context = useContext(VisionMorphContext)
   if (!context) throw new Error('useVisionMorph must be used inside VisionMorphProvider')
   return context
}

const lerp = (from: number, to: number, t: number) => from + (to - from) * t

// Стиль карточки «лесенки» на месте slot: путь до ячейки панели, обрезка окном панели к концу пути,
// исчезновение лишней карточки и возврат в «лесенку» после передачи
export function useLadderCard(slot: number, isRaised: boolean) {
   const { morph, shifts, handedOff, ladderReturn } = useVisionMorph()
   const start = (LADDER_SLOTS_COUNT - 1 - slot) * MORPH_STAGGER
   const t = useTransform(() => easeInOut(progress(morph.get(), start, start + MORPH_SPAN)))

   // Функциональный useTransform подписывается только на MotionValue, прочитанные при первом вызове,
   // поэтому все .get() вызываются в начале, без условий
   const x = useTransform(() => {
      const p = t.get()
      const shift = shifts.get()[slot]
      return shift && !handedOff.get() ? p * shift.x : 0
   })
   const y = useTransform(() => {
      const p = t.get()
      const shift = shifts.get()[slot]
      return shift && !handedOff.get() ? p * shift.y : 0
   })
   // Масштаб от левого верхнего угла (originX/originY = 0), поэтому x/y — путь именно этого угла до угла ячейки
   const scale = useTransform(() => {
      const p = t.get()
      const shift = shifts.get()[slot]
      return shift && !handedOff.get() ? lerp(1, shift.scale, p) : 1
   })
   // Обрезка нарастает вместе с путём: в ячейке карточка обрезана ровно как карточки панели, поэтому передача незаметна.
   // clip-path задаётся до масштабирования, поэтому обрезка ячейки (px экрана) делится на масштаб
   const clipPath = useTransform(() => {
      const p = t.get()
      const shift = shifts.get()[slot]
      const isHandedOff = handedOff.get()
      if (!shift || isHandedOff || p === 0) return 'none'
      const side = (value: number) => `${lerp(-SHADOW_ROOM, Math.max(-SHADOW_ROOM, value / shift.scale), p)}px`
      const { top, right, bottom, left } = shift.clip
      return `inset(${side(top)} ${side(right)} ${side(bottom)} ${side(left)})`
   })
   const opacity = useTransform(() => {
      const p = t.get()
      const appear = ladderReturn.get()
      if (handedOff.get()) return appear
      return slot === VANISHING_SLOT ? 1 - progress(p, VANISH_START, VANISH_END) : 1
   })
   const zIndex = useTransform(() => {
      const p = t.get()
      const isFlying = p > 0 && !handedOff.get()
      return (isFlying ? FLYING_Z_INDEX : 0) + (isRaised ? 1 : 0)
   })

   return { x, y, scale, originX: 0, originY: 0, clipPath, opacity, zIndex }
}

// true, пока карточки уехали из «лесенки» в панель (до передачи)
export function useIsLadderLeaving() {
   const { morph, isHandedOff } = useVisionMorph()
   const [isMoving, setIsMoving] = useState(false)
   // morph меняется каждый кадр, но setState с тем же значением React пропускает — ре-рендер только на пороге
   useMotionValueEvent(morph, 'change', (latest) => setIsMoving(latest > LEAVE_THRESHOLD))
   return isMoving && !isHandedOff
}

// Связывает «лесенку» ArtMeetsMarket и сетку панели OurVision: при скролле вниз карточки «лесенки» едут в сетку 3×2,
// вторая слева тает у самой цели. Привязка к скроллу начинается, когда «лесенка» собрана (передача в FanMorph).
// Дальше — как в FanMorph: фиксация, довод, передача и возврат карточек в «лесенку»
export default function VisionMorphProvider({ children }: { children: ReactNode }) {
   const { targetRef: ladderRef, isHandedOff: isLadderReady, finishMorph } = useFanMorph()
   const windowRef = useRef<HTMLDivElement>(null)
   const cellRefs = useRef<(HTMLLIElement | null)[]>([])
   const {
      start,
      end: morphEnd,
      lockScroll,
      startFloor,
      progress: morph,
      isHandedOff,
      handedOff,
   } = useScrollCards({
      originRef: ladderRef,
      spring: MORPH_SPRING,
      lock: { at: 'scroll' },
      lockTransition: LOCK_TRANSITION,
      reducedMotion: 'step',
      handOffOnArrive: true,
   })
   const slotsRef = useRef<Offset[]>([])
   const shifts = useMotionValue<CellShift[]>([])
   const ladderReturn = useMotionValue(0)

   const measure = useCallback(() => {
      const ladder = ladderRef.current
      const cardsWindow = windowRef.current
      const slots = slotsRef.current
      if (!ladder || !cardsWindow || slots.length !== LADDER_SLOTS_COUNT) return

      // Блок «лесенки» и ячейки сетки не двигаются перестроением, поэтому замеры не зависят от анимации
      const ladderRect = ladder.getBoundingClientRect()
      const windowRect = cardsWindow.getBoundingClientRect()
      // Высота карточки «лесенки»: блок «лесенки» задаёт шрифт, от которого в em считается карточка
      const ladderCardHeight = parseFloat(getComputedStyle(ladder).fontSize) * FAN_CARD_HEIGHT_EM
      const next: CellShift[] = []
      for (const [slot, place] of slots.entries()) {
         const cell = cellRefs.current[LADDER_TO_CELL[slot]]
         if (!cell) return
         const cellRect = cell.getBoundingClientRect()
         next.push({
            x: cellRect.left - (ladderRect.left + place.x),
            y: cellRect.top - (ladderRect.top + place.y),
            scale: ladderCardHeight > 0 ? cellRect.height / ladderCardHeight : 1,
            clip: {
               top: windowRect.top - cellRect.top,
               right: cellRect.right - windowRect.right,
               bottom: cellRect.bottom - windowRect.bottom,
               left: windowRect.left - cellRect.left,
            },
         })
      }
      shifts.set(next)

      const viewportHeight = window.innerHeight
      const maxScroll = document.documentElement.scrollHeight - viewportHeight
      const windowTop = windowRect.top + window.scrollY
      const windowCenter = windowTop + windowRect.height / 2
      // Не дальше максимально возможного скролла — иначе на короткой странице перестроение никогда бы не закончилось
      const toScroll = (scroll: number) => Math.max(1, Math.min(scroll, maxScroll))
      const endScroll = toScroll(windowCenter - viewportHeight * MORPH_END_VIEWPORT_POSITION)
      const floorScroll = Math.min(toScroll(windowTop - viewportHeight * MORPH_START_VIEWPORT_POSITION), endScroll)
      startFloor.set(floorScroll)
      morphEnd.set(endScroll)
      lockScroll.set(floorScroll)
   }, [ladderRef, lockScroll, morphEnd, shifts, startFloor])

   useRelayout(measure)

   const setLadderSlots = useCallback(
      (slots: Offset[]) => {
         slotsRef.current = slots
         measure()
      },
      [measure]
   )

   // Страница открылась на OurVision: перестроение в сетку уже за точкой фиксации. Перестроение веер → «лесенка» выше экрана никто не увидит, поэтому оно заканчивается
   // мгновенно, и карточки сразу едут из «лесенки» в сетку (start ниже сразу фиксирует и доводит перестроение)
   useAfterScrollRestore(() => {
      const lockAt = lockScroll.get()
      if (lockAt !== null && window.scrollY >= lockAt) finishMorph()
   })

   // «Лесенка» собрана своими карточками — с этого scrollY отсчитывается путь в панель
   useEffect(() => {
      if (isLadderReady) start()
   }, [isLadderReady, start])

   useEffect(() => {
      if (!isHandedOff) return
      const animation = animate(ladderReturn, 1, LADDER_RETURN_TRANSITION)
      return () => animation.stop()
   }, [ladderReturn, isHandedOff])

   return (
      <VisionMorphContext value={{ windowRef, cellRefs, setLadderSlots, morph, shifts, isHandedOff, handedOff, ladderReturn }}>
         {children}
      </VisionMorphContext>
   )
}
