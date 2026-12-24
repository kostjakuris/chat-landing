'use client'

import { createContext, type ReactNode, type RefObject, useCallback, useContext, useEffect, useRef } from 'react'
import {
   animate,
   cubicBezier,
   type MotionValue,
   type SpringOptions,
   type Transition,
   useMotionValue,
   useMotionValueEvent,
   useTransform,
} from 'motion/react'
import { type Offset, progress } from '@/app/components/journeyUtils'
import { useScrollCards } from '@/app/components/useScrollCards'

// Замеры, от которых зависит весь «полёт» карточки
type Metrics = {
   // Расстояние от центра карточки в Showcase до центра якоря в Marketplace (без учёта transform)
   dx: number
   dy: number
   // Размер карточки в px — нужен, чтобы перевести смещения веера из % в px
   cardSize: number
}

type CardsJourneyValue = {
   // false, если у пользователя включено «уменьшение движения» — тогда полёта нет
   isEnabled: boolean
   // Контейнер веера в Showcase (откуда летим)
   originRef: RefObject<HTMLUListElement | null>
   // Пустая квадратная заглушка в Marketplace (куда летим)
   targetRef: RefObject<HTMLUListElement | null>
   // Пересчитать замеры — Marketplace вызывает после того, как сдвинул якорь
   remeasure: () => void
   // Запустить привязку к скроллу — Showcase вызывает, когда веер начал раскрываться.
   // Сворачивание и полёт отсчитываются от scrollY на этот момент, поэтому если страница открылась
   // не в самом верху (восстановление скролла), веер всё равно раскрывается, а не сворачивается сразу.
   // Возвращает true, если веер в Showcase в этот момент целиком выше экрана (страница открылась ниже него):
   // тогда раскрытие в Showcase никто не видит, и его нужно проиграть мгновенно
   startJourney: () => boolean
   // Прогресс сворачивания веера 0..1. Привязан к полёту: веер летит вниз целиком и сворачивается по пути
   collapse: MotionValue<number>
   // true с момента приземления ведущей карточки в Marketplace. Необратимо: после этого сворачивание
   // по скроллу больше не проигрывается, и веер в Showcase стоит раскрытым
   landed: MotionValue<boolean>
   // Текущее смещение веера в полёте (у ведущей карточки — и после приземления, пока раскрывается веер в Marketplace) в px
   travelX: MotionValue<number>
   travelY: MotionValue<number>
   // true, когда веер в Marketplace раскрылся до конца: с этого момента ведущая карточка рендерится
   // в Marketplace, а в Showcase остаётся её копия, которая появляется вместе с остальными при скролле вверх
   isLeadHandedOff: boolean
   // То же самое в виде MotionValue — для useTransform
   leadHandedOff: MotionValue<boolean>
   // Прогресс раскрытия веера в Marketplace 0..1 (линейный по времени, фазы и easing — у потребителей)
   fan: MotionValue<number>
   // На сколько ведущая карточка съезжает от точки приземления, пока раскрывается веер (выставляет Marketplace)
   leadShift: MotionValue<Offset>
   // Сколько ведущей ещё осталось долететь до точки приземления (в px, со знаком «минус»: она ещё выше/левее).
   // Веер стартует до того, как ведущая доехала, и задние карточки сдвигаются на эту же величину —
   // так они всё время спрятаны за ней, а не стоят в точке приземления, откуда выглядывали бы
   landingGap: MotionValue<Offset>
   cardSize: MotionValue<number>
}

// Веер полностью сворачивается, когда пройдено 85% полёта: до посадки (LANDED_THRESHOLD) задние карточки
// уже спрятаны за ведущей и погасли, и в Marketplace прилетает одна карточка
const COLLAPSE_TRAVEL_END = 0.85
// Карточка приземляется, когда верх якоря (первая строка абзаца Marketplace) на 80% высоты экрана —
// то есть как только абзац показался снизу, а не когда блок доскроллен до середины экрана
const LANDING_VIEWPORT_POSITION = 0.8
// Пружина полёта: веер отстаёт от скролла и летит плавно (~1.4 с на рывок скролла), даже если скролл прыгнул мгновенно.
// damping ≈ 2·√stiffness — почти критическое затухание: без перелёта и без долгого «доползания» в конце
const TRAVEL_SPRING: SpringOptions = { stiffness: 35, damping: 12, restDelta: 0.0005 }
// Карточка считается приземлившейся на 90% полёта. Посадка необратима:
// дальше полёт доезжает до конца сам, а веер раскрывается полностью и больше не закрывается, куда бы ни скроллили
const LANDED_THRESHOLD = 0.9
// Веер стартует, когда полёт пройден на 98%: дальше пружина долго «доползает» последние px,
// и ждать её до конца — заметная пауза. Ведущая доезжает остаток уже вместе с раскрытием веера,
// а задние карточки следуют за ней (см. landingGap)
const ARRIVED_THRESHOLD = 0.98
// Довод полёта после посадки — та же пружина, что и у скролла, поэтому скорость не меняется
const LANDING_TRANSITION: Transition = { type: 'spring', ...TRAVEL_SPRING }
// Раскрытие веера — по времени, а не по скроллу, поэтому его видно при любой скорости скролла.
// Прогресс линейный: у каждой фазы раскрытия своё замедление (см. FAN_STACK_END и fanSpreadEase)
// Длительность подобрана так, чтобы вторая фаза (раскрытие) длилась ~1.55 с
const FAN_OPEN_TRANSITION: Transition = { duration: 1.53, ease: 'linear' }

// z-index ведущей карточки (той, что летит из Showcase в Marketplace). Она выше всех карточек
// и в Showcase, и в веере Marketplace (там у остальных z-index от 1 до 6, на 1 больше у каждой следующей вправо)
export const LEAD_Z_INDEX = 7

// Веер раскрывается в две фазы. До FAN_STACK_END за ведущей карточкой проявляется плотная стопка,
// после — стопка разъезжается в «лесенку», а ведущая карточка съезжает на своё финальное место.
// Стопка спрятана за ведущей, поэтому первая фаза — просто короткая пауза после посадки (~0.08 с)
export const FAN_STACK_END = 0.04
// Замедление второй фазы: короткий разгон (движение видно сразу) и долгое плавное торможение
export const fanSpreadEase = cubicBezier(0.3, 0, 0.15, 1)

const CardsJourneyContext = createContext<CardsJourneyValue | null>(null)

export function useCardsJourney() {
   const context = useContext(CardsJourneyContext)
   if (!context) throw new Error('useCardsJourney must be used inside CardsJourneyProvider')
   return context
}

// Провайдер связывает два независимых блока (Showcase и Marketplace): меряет их положение
// и превращает scrollY в набор MotionValue, которые блоки применяют к своим карточкам.
export default function CardsJourneyProvider({ children }: { children: ReactNode }) {
   const originRef = useRef<HTMLUListElement>(null)
   const targetRef = useRef<HTMLUListElement>(null)
   // Прогресс полёта по скроллу, посадка (фиксация на LANDED_THRESHOLD) и передача ведущей карточки — общий механизм.
   // travel — прогресс полёта, который видят карточки: до посадки повторяет скролл, после — доводится до 1.
   // Без анимаций полёта нет (freeze): веер в Marketplace сразу раскрыт, и ведущая карточка рендерится там
   const {
      isEnabled,
      enabled,
      start: startJourney,
      end: travelEnd,
      progress: travel,
      locked: landed,
      isHandedOff: isLeadHandedOff,
      handedOff: leadHandedOff,
      handOff: handOffLead,
   } = useScrollCards({
      originRef,
      spring: TRAVEL_SPRING,
      lock: { at: 'progress', value: LANDED_THRESHOLD },
      lockTransition: LANDING_TRANSITION,
      reducedMotion: 'freeze',
   })
   const metrics = useMotionValue<Metrics | null>(null)
   // Текущая функция замера: хранится в ref, чтобы remeasure был стабильным
   const measureRef = useRef(() => {})
   const remeasure = useCallback(() => measureRef.current(), [])

   useEffect(() => {
      const measure = () => {
         const origin = originRef.current
         const target = targetRef.current
         if (!origin || !target) return

         // Меряем элементы без transform (контейнер веера и пустой якорь), поэтому значения не зависят от анимации
         const originRect = origin.getBoundingClientRect()
         const targetRect = target.getBoundingClientRect()
         // Размер карточки берём по якорю: он ровно с карточку и без отступов. Высота контейнера веера в Showcase
         // включает его padding (pt-8), и с ней сворачивание сдвигало ведущую мимо центра
         const cardSize = target.offsetWidth
         // Центр карточки в Showcase — центр контентной области контейнера (карточки там центрированы по сетке),
         // а не центр всего контейнера вместе с padding
         const originStyle = getComputedStyle(origin)
         const originContentTop = originRect.top + parseFloat(originStyle.paddingTop)
         const originContentBottom = originRect.bottom - parseFloat(originStyle.paddingBottom)
         const viewportHeight = window.innerHeight
         const maxScroll = document.documentElement.scrollHeight - viewportHeight
         // Верх якоря в координатах документа
         const targetTop = targetRect.top + window.scrollY
         // Приземляемся, когда верх якоря на LANDING_VIEWPORT_POSITION экрана, но не дальше максимально возможного скролла —
         // иначе на короткой странице карточка никогда бы не долетела
         travelEnd.set(Math.max(1, Math.min(targetTop - viewportHeight * LANDING_VIEWPORT_POSITION, maxScroll)))
         metrics.set({
            dx: targetRect.left + targetRect.width / 2 - (originRect.left + originRect.width / 2),
            dy: targetRect.top + targetRect.height / 2 - (originContentTop + originContentBottom) / 2,
            cardSize,
         })
      }

      measureRef.current = measure
      measure()
      // Пересчитываем при любом изменении размеров страницы (загрузка шрифтов, картинок, ресайз окна)
      const observer = new ResizeObserver(measure)
      observer.observe(document.body)
      window.addEventListener('resize', measure)
      return () => {
         observer.disconnect()
         window.removeEventListener('resize', measure)
      }
   }, [metrics, travelEnd])

   // Важно: функциональный useTransform подписывается только на те MotionValue, которые прочитаны
   // при первом вызове. Поэтому все .get() вызываются в начале, без условий и коротких замыканий.

   // Сворачивание идёт по ходу полёта той же пружиной, поэтому веер закрывается ровно, пока летит
   const collapse = useTransform(() => progress(travel.get(), 0, COLLAPSE_TRAVEL_END))

   // Веер не привязан к скроллу: он запускается, только когда карточка приземлилась,
   // и проигрывается по времени. Так последовательность «долетела → раскрылась» видна всегда
   const fan = useMotionValue(isEnabled ? 0 : 1)
   const leadShift = useMotionValue<Offset>({ x: 0, y: 0 })
   // Прогресс второй фазы веера — в ней ведущая карточка съезжает от точки приземления
   const leadSpread = useTransform(() => fanSpreadEase(progress(fan.get(), FAN_STACK_END, 1)))

   const isFanStartedRef = useRef(false)

   // Веер запускается, когда карточка почти встала на место
   useMotionValueEvent(travel, 'change', (latest) => {
      if (!landed.get() || isFanStartedRef.current || latest < ARRIVED_THRESHOLD) return
      isFanStartedRef.current = true
      animate(fan, 1, { ...FAN_OPEN_TRANSITION, onComplete: handOffLead })
   })

   // Без анимаций веер в Marketplace сразу раскрыт
   useEffect(() => {
      if (!isEnabled) fan.set(1)
   }, [fan, isEnabled])

   // Якорь в Marketplace стоит по центру экрана, как и карточка в Showcase, поэтому dx ≈ 0: карточка опускается
   // строго вертикально и вбок не сворачивает. dx учитывается на случай расхождения в пару пикселей.
   // После приземления добавляется сдвиг ведущей карточки при раскрытии веера.
   // После передачи ведущей карточки в Marketplace карточка в Showcase больше никуда не летит
   const travelX = useTransform(() => {
      const t = travel.get()
      const spread = leadSpread.get()
      const shift = leadShift.get().x
      const dx = metrics.get()?.dx ?? 0
      return leadHandedOff.get() ? 0 : t * dx + spread * shift
   })

   // По Y — линейно на всём пути: карточка опускается почти вровень со скроллом, как бы «висит» в экране,
   // и встаёт на уровень абзаца ровно в точке приземления. После приземления смещение постоянное —
   // карточка скроллится вместе с Marketplace
   const travelY = useTransform(() => {
      const t = travel.get()
      const spread = leadSpread.get()
      const shift = leadShift.get().y
      const dy = metrics.get()?.dy ?? 0
      return leadHandedOff.get() ? 0 : t * dy + spread * shift
   })

   // Остаток полёта ведущей до точки приземления. После передачи ведущая стоит в Marketplace ровно на месте — остаток 0
   const landingGap = useTransform((): Offset => {
      const t = travel.get()
      const m = metrics.get()
      const isOn = enabled.get()
      const isHandedOff = leadHandedOff.get()
      return m && isOn && !isHandedOff ? { x: (t - 1) * m.dx, y: (t - 1) * m.dy } : { x: 0, y: 0 }
   })

   const cardSize = useTransform(() => metrics.get()?.cardSize ?? 0)

   return (
      <CardsJourneyContext
         value={{
            isEnabled,
            originRef,
            targetRef,
            remeasure,
            startJourney,
            collapse,
            landed,
            travelX,
            travelY,
            isLeadHandedOff,
            leadHandedOff,
            fan,
            leadShift,
            landingGap,
            cardSize,
         }}
      >
         {children}
      </CardsJourneyContext>
   )
}
