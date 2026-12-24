'use client'

import { useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { motion, useMotionValueEvent, useTransform, type Transition } from 'motion/react'
import ArtCard, { CARD_WIDTH_CLASS } from '@/app/components/ArtCard'
import ChatBubble from '@/app/components/ChatBubble'
import { LEAD_Z_INDEX, useCardsJourney } from '@/app/components/CardsJourney'
import { isAboveViewport, progress, useAfterScrollRestore } from '@/app/components/journeyUtils'
import { instantTransition } from '@/app/components/transitions'

const CARDS_COUNT = 7
const LEAD_SLOT = CARDS_COUNT - 1
const START_ROTATE = -12
const END_ROTATE = 7
const MID_ROTATE = (START_ROTATE + END_ROTATE) / 2
const CENTER_SLOT = (CARDS_COUNT - 1) / 2
const SPREAD_THRESHOLD = 2
// Порог прогресса сворачивания, после которого прячем бабблы
const COLLAPSED_THRESHOLD = 0.05

// Смещение места в веере в долях ширины карточки
const slotShare = (slot: number, step: number) => ((slot - CENTER_SLOT) * step) / 100
const slotOffset = (slot: number, step: number) => `${slotShare(slot, step) * 100}%`
const SLOT_ROTATES = [-12, -8, -5, 0, 3, 5, END_ROTATE]

// Раскладка веера: step — шаг между соседними местами (в % ширины карточки), offsetsY — сдвиг каждого места по Y (px)
type FanLayout = { step: number; offsetsY: readonly number[] }
const DESKTOP_LAYOUT: FanLayout = { step: 65, offsetsY: [30, -20, -12, -12, -13, -5, 0] }
// На планшете и мобилке видна каждая вторая карточка, поэтому соседние видимые стоят через 2 шага.
// Шаг мельче, чтобы 4 карточки сильно перекрывались и складывались в веер: между видимыми — 45% ширины.
// Левая карточка не опущена, как на десктопе, а стоит почти вровень с ведущей — края веера на одной высоте
const COMPACT_LAYOUT: FanLayout = { step: 22.5, offsetsY: [2, -20, -12, -12, -13, -5, 0] }
const BUBBLE_DELAY = 0.7
// На планшете и мобилке (max-tablet) веер, как в Marketplace, — из 4 карточек: каждая вторая задняя скрыта.
// Остаются 0, 2, 4 и ведущая (6) — веер по-прежнему симметричен относительно центра
const isMobileHiddenSlot = (slot: number) => slot % 2 === 1
const COPLIN_SLOT = 1
// Слот @coplin на планшете и мобилке скрыт, поэтому там баббл висит на соседней карточке справа
const COPLIN_MOBILE_SLOT = 2

// Тот же брейкпойнт, что max-tablet (--breakpoint-tablet в globals.css): на нём скрываются карточки isMobileHiddenSlot
const COMPACT_MEDIA_QUERY = '(width < 1023px)'
const subscribeCompact = (onChange: () => void) => {
   const media = window.matchMedia(COMPACT_MEDIA_QUERY)
   media.addEventListener('change', onChange)
   return () => media.removeEventListener('change', onChange)
}
// Раскладка веера под текущую ширину экрана. На сервере — десктопная: до раскрытия карточки всё равно стоят в центре
const useFanLayout = () =>
   useSyncExternalStore(
      subscribeCompact,
      () => (window.matchMedia(COMPACT_MEDIA_QUERY).matches ? COMPACT_LAYOUT : DESKTOP_LAYOUT),
      () => DESKTOP_LAYOUT
   )

// Перед появлением ведущей карточки — пауза на восстановление скролла (useAfterScrollRestore).
// Задержки отсчитываются от конца паузы
const introTransition: Transition = {
   y: { duration: 0.8, ease: [0.25, 1, 0.5, 1] },
   opacity: { duration: 0.6, ease: 'easeOut' },
   rotate: { duration: 0.8, ease: [0.45, 0, 0.25, 1], delay: 0.2 },
}

const spreadTransition = (delay: number): Transition => ({
   x: { type: 'spring', visualDuration: 0.9, bounce: 0.15, delay },
   rotate: { type: 'spring', visualDuration: 0.9, bounce: 0.15, delay },
   y: { type: 'spring', visualDuration: 0.9, bounce: 0.15, delay },
   default: { duration: 0 },
})

const leadSpreadTransition: Transition = {
   ...spreadTransition(0),
   rotate: { type: 'spring', visualDuration: 1, bounce: 0 },
}

// idle — пауза до появления (карточки прозрачные), intro — ведущая поднимается и поворачивается, spread — веер раскрыт
type Phase = 'idle' | 'intro' | 'spread'

// Обёртка, которая ведёт карточку по скроллу поверх её intro/spread-анимации: весь веер летит вниз
// к Marketplace и по пути сворачивается в одну карточку. Слои (снаружи внутрь):
// 1. этот motion.div — смещение x/y от скролла (сворачивание + полёт);
// 2. motion.div из children — исходная анимация веера (x/y/rotate через animate);
// 3. motion.div вокруг ArtCard — компенсация поворота и затухание.
// Смещения и повороты разнесены по разным слоям, потому что поворот внешнего слоя
// повернул бы и смещение внутреннего, и карточки съехали бы мимо центра.
function CollapsingCard({
   slot,
   layout,
   className = '',
   children,
}: {
   slot: number
   layout: FanLayout
   className?: string
   children: (card: ReactNode) => ReactNode
}) {
   const { collapse, landed, travelX, travelY, cardSize, leadHandedOff } = useCardsJourney()
   const isLead = slot === LEAD_SLOT
   // Смещение карточки в раскрытом веере в долях ширины карточки (как в slotOffset, только не в %)
   const spreadShare = slotShare(slot, layout.step)

   // Полёт и сворачивание проигрываются один раз: с момента приземления ведущей карточки в Marketplace (landed)
   // задние карточки (к этому моменту погасшие) возвращаются в Showcase, и веер там навсегда остаётся раскрытым
   // и больше не реагирует на скролл — как веер в Marketplace.
   // Исключение — ведущая карточка: до передачи в Marketplace (leadHandedOff) она ещё доезжает до места там,
   // поэтому её сворачивание замораживается в положении «свёрнуто», а полёт продолжается.
   // Функциональный useTransform подписывается только на MotionValue, прочитанные при первом вызове,
   // поэтому все .get() вызываются в начале, без условий.
   const journey = () => {
      const c = collapse.get()
      const isLanded = landed.get()
      const isHandedOff = leadHandedOff.get()
      if (isLead) return { c: isHandedOff ? 0 : isLanded ? 1 : c, isFlying: true }
      return { c: isLanded ? 0 : c, isFlying: !isLanded }
   }

   // При collapse = 1 сдвигаем карточку ровно на её смещение в веере в обратную сторону — она встаёт в центр.
   // Поверх — смещение полёта к Marketplace, общее для всего веера (у ведущей после передачи travelX/travelY = 0)
   const x = useTransform(() => {
      const { c, isFlying } = journey()
      const size = cardSize.get()
      const travel = travelX.get()
      return -spreadShare * size * c + (isFlying ? travel : 0)
   })
   const y = useTransform(() => {
      const { c, isFlying } = journey()
      const travel = travelY.get()
      return -layout.offsetsY[slot] * c + (isFlying ? travel : 0)
   })
   // Поворот компенсирует наклон из веера, чтобы свёрнутая карточка стояла ровно
   const rotate = useTransform(() => -SLOT_ROTATES[slot] * journey().c)
   // Ведущая карточка видна всегда, остальные гаснут в конце сворачивания (после приземления c = 0 — видны)
   const opacity = useTransform(() => {
      const fade = 1 - progress(journey().c, 0.6, 1)
      return isLead ? 1 : fade
   })

   return (
      <motion.li
         className={`relative ${CARD_WIDTH_CLASS} will-change-transform [grid-area:1/1] ${className}`}
         style={{ zIndex: isLead ? LEAD_Z_INDEX : slot + 1, x, y }}
      >
         {children(
            <motion.div className="will-change-transform" style={{ rotate, opacity }}>
               <ArtCard priority={isLead} />
            </motion.div>
         )}
      </motion.li>
   )
}

// onSpreadStart получает true, если веер раскрылся за экраном (страница открылась ниже Showcase) —
// тогда и всё, что появляется вместе с ним, показывается сразу, без анимации
export default function CardsAccordion({ onSpreadStart }: { onSpreadStart?: (isOffscreen: boolean) => void }) {
   const { originRef, collapse, landed, isLeadHandedOff, startJourney } = useCardsJourney()
   const [phase, setPhase] = useState<Phase>('idle')
   const [isCollapsed, setIsCollapsed] = useState(false)
   const [isLanded, setIsLanded] = useState(false)
   const [isSpreadOffscreen, setIsSpreadOffscreen] = useState(false)
   // onUpdate может вызвать startSpread ещё пару кадров до ре-рендера — раскрытие запускается один раз
   const isSpreadStartedRef = useRef(false)
   const isSpread = phase === 'spread'
   const layout = useFanLayout()
   // После приземления веер статичен, поэтому бабблы задних карточек видны всегда.
   // Баббл ведущей — только когда она снова в Showcase: до передачи она стоит в Marketplace
   const showBubbles = isSpread && (isLanded || !isCollapsed)
   const showLeadBubble = isSpread && (isLeadHandedOff || (!isLanded && !isCollapsed))

   useMotionValueEvent(landed, 'change', setIsLanded)

   // collapse меняется каждый кадр, но setState с тем же значением React пропускает — ре-рендер только на пороге
   useMotionValueEvent(collapse, 'change', (latest) => setIsCollapsed(latest > COLLAPSED_THRESHOLD))

   const startSpread = () => {
      if (isSpreadStartedRef.current) return
      isSpreadStartedRef.current = true
      setPhase('spread')
      const isOffscreen = startJourney()
      if (isOffscreen) setIsSpreadOffscreen(true)
      onSpreadStart?.(isOffscreen)
   }

   // Конец паузы: если веер целиком выше экрана (страница открылась ниже Showcase), intro пропускаем —
   // иначе ведущая, поднимаясь из смещения вниз, мелькнула бы у верхнего края экрана перед полётом вниз.
   // Веер сразу раскрывается (мгновенно, за экраном), и карточка летит в Marketplace
   useAfterScrollRestore(() => {
      if (isAboveViewport(originRef.current)) startSpread()
      else setPhase('intro')
   })

   return (
      // originRef: по этому контейнеру провайдер меряет стартовую точку полёта.
      // full-bleed растягивает контейнер на всю ширину экрана (центр не меняется), поэтому overflow-x-clip
      // обрезает карточки только по краям экрана, а не по ширине колонки контента — иначе ведущая карточка,
      // долетев до правой части веера в Marketplace, обрезалась бы по краю этого контейнера
      <ul ref={originRef} className="full-bleed mb-13 pt-8 grid place-items-center overflow-x-clip">
         {Array.from({ length: CARDS_COUNT - 1 }, (_, slot) => (
            <CollapsingCard key={slot} slot={slot} layout={layout} className={isMobileHiddenSlot(slot) ? 'max-tablet:hidden' : ''}>
               {(card) => (
                  <motion.div
                     aria-hidden={!isSpread}
                     className="relative will-change-transform"
                     initial={{ x: 0, opacity: 0, rotate: MID_ROTATE }}
                     animate={isSpread ? { x: slotOffset(slot, layout.step), y: layout.offsetsY[slot], opacity: 1, rotate: SLOT_ROTATES[slot] } : undefined}
                     transition={isSpreadOffscreen ? instantTransition : spreadTransition((CARDS_COUNT - 1 - slot) * 0.02)}
                  >
                     {card}
                     {(slot === COPLIN_SLOT || slot === COPLIN_MOBILE_SLOT) && (
                        <ChatBubble
                           text="@coplin"
                           color="#3b6cf6"
                           tail="right"
                           show={showBubbles}
                           instant={isSpreadOffscreen}
                           delay={BUBBLE_DELAY}
                           className={`bottom-[calc(100%+24px)] left-[15%] ${slot === COPLIN_SLOT ? '' : 'hidden max-tablet:block'}`}
                           rotate={6}
                        />
                     )}
                  </motion.div>
               )}
            </CollapsingCard>
         ))}
         {/* Ведущая карточка: сверху всех, именно она остаётся после сворачивания и летит в Marketplace */}
         <CollapsingCard slot={LEAD_SLOT} layout={layout}>
            {(card) => (
               <motion.div
                  className="relative will-change-transform"
                  initial={{ x: 0, y: 160, opacity: 0, rotate: START_ROTATE }}
                  animate={
                     phase === 'idle'
                        ? undefined
                        : {
                             x: isSpread ? slotOffset(LEAD_SLOT, layout.step) : 0,
                             y: 0,
                             opacity: 1,
                             rotate: isSpread ? END_ROTATE : MID_ROTATE,
                          }
                  }
                  transition={isSpread ? (isSpreadOffscreen ? instantTransition : leadSpreadTransition) : introTransition}
                  onUpdate={(latest) => {
                     if (Number(latest.rotate) >= MID_ROTATE - SPREAD_THRESHOLD) startSpread()
                  }}
                  onAnimationComplete={startSpread}
               >
                  {card}
                  <ChatBubble
                     text="@andrew"
                     color="#a8e6a1"
                     textColor="#1f5f2a"
                     tail="left"
                     show={showLeadBubble}
                     instant={isSpreadOffscreen}
                     delay={showLeadBubble ? BUBBLE_DELAY + 0.15 : 0}
                     className="bottom-[calc(100%+24px)] right-[23%]"
                  />
               </motion.div>
            )}
         </CollapsingCard>
      </ul>
   )
}
