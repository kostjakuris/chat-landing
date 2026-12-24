'use client'

import { useRef } from 'react'
import { motion } from 'motion/react'
import ChatBubble from '@/app/components/ChatBubble'
import { useFanMorph, useIsMorphed } from '@/app/components/FanMorph'
import {
   FAN_CARD_BOX_CLASS,
   FAN_CARD_FONT_SIZE_CLASS,
   FAN_CARD_WIDTH_SHARE,
   MOBILE_HIDDEN_SLOT_CLASS,
   StackCard,
   fanCardHeightStyle,
   isMobileHiddenSlot,
} from '@/app/components/FanningCardStack'
import { useRelayout } from '@/app/components/journeyUtils'
import { useIsLadderLeaving, useLadderCard, useVisionMorph } from '@/app/components/VisionMorph'

// Мест в «лесенке», слева направо. Это те же 7 карточек, что в веере ArtistsAndBuyers.
// На планшете и мобилке (max-tablet) места 1, 3, 5 скрыты (isMobileHiddenSlot), как и в веере, — «лесенка» из 4 карточек
const SLOTS_COUNT = 7
const LAST_SLOT = SLOTS_COUNT - 1
// Карточка с бабблом — приподнята над «лесенкой». На планшете и мобилке видна
const BADGE_SLOT = 4
// Вторая слева карточка лежит поверх обеих соседок (остальные — поверх соседки слева). На планшете и мобилке скрыта
const RAISED_SLOT = 1

// Все размеры ниже — в долях ширины карточки
// Наибольший шаг «лесенки» по X: карточки всегда перекрывают друг друга. На узком экране шаг меньше —
// «лесенка» ужимается до ширины контейнера
const MAX_STEP_X = 0.8
// На сколько каждая следующая карточка ниже предыдущей. Вдвое круче, чем в Marketplace
const STEP_Y = 0.4
// На сколько приподнята карточка с бабблом
const BADGE_LIFT = 0.2
// Запас под «лесенкой»
const BOTTOM_SPACE = 0.15

// Высота блока карточек до первого замера — та же формула, что в measure, без приподнятой карточки.
// Без неё на сервере блок пустой, страница короче, и браузер при восстановлении скролла не доходит до этого блока.
// Число ступеней «лесенки» (--ladder-steps) задаёт класс: LAST_SLOT, на планшете и мобилке — 3 (4 видимые карточки)
const INITIAL_STAGE_MIN_HEIGHT = `calc(var(--fan-card-height) * (1 + (var(--ladder-steps) * ${STEP_Y} + ${BOTTOM_SPACE}) * ${FAN_CARD_WIDTH_SHARE}))`
const LADDER_STEPS_CLASS = '[--ladder-steps:6] max-tablet:[--ladder-steps:3]'

// Карточка «лесенки». translate (место в «лесенке») выставляет measure, а x/y, обрезку и прозрачность ведёт
// перестроение в сетку панели OurVision (VisionMorph): при скролле дальше вниз карточка уезжает туда
function LadderCard({ slot, cardRef }: { slot: number; cardRef: (element: HTMLLIElement | null) => void }) {
   const style = useLadderCard(slot, slot === RAISED_SLOT)
   return (
      <motion.li
         ref={cardRef}
         style={style}
         className={`absolute top-0 left-0 will-change-transform ${FAN_CARD_BOX_CLASS} ${isMobileHiddenSlot(slot) ? MOBILE_HIDDEN_SLOT_CLASS : ''}`}
      >
         <StackCard />
      </motion.li>
   )
}

// «Лесенка», в которую при скролле перестраивается веер из ArtistsAndBuyers. Сами карточки живут в ArtistsAndBuyers
// (FanningCardStack) и только приезжают сюда — этот блок задаёт их места и дорисовывает поверх баббл
export default function ArtMeetsMarket() {
   const { targetRef, setSlots, isHandedOff } = useFanMorph()
   // Свои карточки «лесенки» — показываются после передачи на тех же местах, куда приехали карточки ArtistsAndBuyers
   const cardRefs = useRef<(HTMLLIElement | null)[]>([])
   const badgeSlotRef = useRef<HTMLDivElement>(null)
   const isMorphed = useIsMorphed()
   const { setLadderSlots } = useVisionMorph()
   // Карточки уехали в панель OurVision — баббл прячется вместе с ними
   const isLadderLeaving = useIsLadderLeaving()

   useRelayout(() => {
      const stage = targetRef.current
      const badgeSlot = badgeSlotRef.current
      if (!stage || !badgeSlot) return

      // Размер карточки — по блоку под баббл, он того же размера
      const cardWidth = badgeSlot.offsetWidth
      const cardHeight = badgeSlot.offsetHeight
      const stageWidth = stage.clientWidth
      // Ступени «лесенки» раздаются только видимым карточкам: скрытая классом (display: none) не даёт прямоугольников.
      // Скрытое место получает ступень следующей видимой карточки — его всё равно не видно
      const isShown = (slot: number) => (cardRefs.current[slot]?.getClientRects().length ?? 0) > 0
      const steps: number[] = []
      let shownCount = 0
      for (let slot = 0; slot < SLOTS_COUNT; slot++) {
         steps.push(shownCount)
         if (isShown(slot)) shownCount++
      }
      const lastStep = Math.max(1, shownCount - 1)
      const stepOf = (slot: number) => Math.min(steps[slot], lastStep)
      // «Лесенка» занимает всю ширину контейнера, но не шире, чем позволяет MAX_STEP_X — тогда стоит по центру
      const stepX = Math.min(cardWidth * MAX_STEP_X, (stageWidth - cardWidth) / lastStep)
      const stepY = cardWidth * STEP_Y
      const firstLeft = (stageWidth - cardWidth - lastStep * stepX) / 2
      // Места карточек в координатах блока
      const slots = Array.from({ length: SLOTS_COUNT }, (_, slot) => ({
         x: firstLeft + stepOf(slot) * stepX,
         y: stepOf(slot) * stepY - (slot === BADGE_SLOT ? cardWidth * BADGE_LIFT : 0),
         isRaised: slot === RAISED_SLOT && isShown(slot),
      }))

      const placeAt = (element: HTMLElement | null, slot: number) => {
         if (element) element.style.translate = `${slots[slot].x}px ${slots[slot].y}px`
      }
      cardRefs.current.forEach(placeAt)
      placeAt(badgeSlot, BADGE_SLOT)
      // Блок вмещает всю «лесенку» по высоте (последняя карточка ниже всех)
      stage.style.minHeight = `${slots[LAST_SLOT].y + cardHeight + cardWidth * BOTTOM_SPACE}px`
      setSlots(slots)
      setLadderSlots(slots)
   })

   return (
      <section aria-label="Where art meets market" className="mb-40 max-tablet:mb-32 max-mobile:mb-24">
         {/* Тот же размер шрифта, что и у стопки в ArtistsAndBuyers, поэтому карточки приезжают без масштабирования.
             Без isolate и z-index: блок не создаёт свой контекст наложения, поэтому баббл (z-20)
             лежит поверх карточек, которые едут в стопке ArtistsAndBuyers (z-10) */}
         <div
            ref={targetRef}
            style={{ ...fanCardHeightStyle, minHeight: INITIAL_STAGE_MIN_HEIGHT }}
            className={`relative ${FAN_CARD_FONT_SIZE_CLASS} ${LADDER_STEPS_CLASS}`}
         >
            {/* Все блоки ниже — размером с карточку, translate (место в «лесенке») выставляет measure.
                Карточки «лесенки»: в DOM слева направо, поэтому каждая лежит поверх соседки слева, кроме RAISED_SLOT (z-index из useLadderCard).
                До передачи невидимы — на их местах стоят приехавшие карточки ArtistsAndBuyers */}
            <ul aria-hidden className={isHandedOff ? undefined : 'invisible'}>
               {Array.from({ length: SLOTS_COUNT }, (_, slot) => (
                  <LadderCard
                     key={slot}
                     slot={slot}
                     cardRef={(element) => {
                        cardRefs.current[slot] = element
                     }}
                  />
               ))}
            </ul>
            <div ref={badgeSlotRef} aria-hidden className={`pointer-events-none absolute top-0 left-0 z-20 ${FAN_CARD_BOX_CLASS}`}>
               <ChatBubble
                  text="@Johnson"
                  color="#f5a524"
                  tail="right"
                  tailOffset={18}
                  show={isMorphed && !isLadderLeaving}
                  delay={0.15}
                  rotate={3}
                  className="right-0 bottom-[calc(100%+18px)]"
               />
            </div>
         </div>
      </section>
   )
}
