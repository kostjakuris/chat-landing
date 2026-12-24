'use client'

import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { easeInOut, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react'
import ArtCard, { CARD_SIZE, CARD_WIDTH_CLASS } from '@/app/components/ArtCard'
import ChatBubble from '@/app/components/ChatBubble'
import CtaButtons from '@/app/components/CtaButtons'
import WordsReveal from '@/app/components/WordsReveal'
import { FAN_STACK_END, LEAD_Z_INDEX, fanSpreadEase, useCardsJourney } from '@/app/components/CardsJourney'
import { type Offset, progress, useRelayout } from '@/app/components/journeyUtils'
import { useReveal } from '@/app/components/useReveal'

// Всего карточек в веере, слева направо
const SLOTS_COUNT = 7
// Место ведущей карточки (той, что прилетела из Showcase): самая правая, впереди всех, остальные 6 — слева от неё.
// Веер — «лесенка», которая спускается слева направо к ведущей
const LEAD_INDEX = SLOTS_COUNT - 1
// Задние карточки — все, кроме ведущей
const BACK_SLOTS = Array.from({ length: SLOTS_COUNT }, (_, index) => index).filter((index) => index !== LEAD_INDEX)
// Масштаб в раскрытом веере: scale < 1 у дальних от ведущей даёт ощущение глубины
const FAN_SCALES = [0.82, 0.85, 0.88, 0.91, 0.94, 0.97, 1]

// Самая левая карточка стоит в точке приземления, а веер раскрывается от неё только вправо-вниз.
// В самом конце она чуть съезжает влево-вверх вдоль линии «лесенки» — на столько px по X (по Y — пропорционально наклону)...
const FIRST_CARD_NUDGE = 12
// ...начиная с этой доли прогресса fan
const FIRST_CARD_NUDGE_START = 0.8

// Все размеры ниже — в долях размера карточки
// Центр ведущей (самой правой) карточки в раскрытом веере по X: доля пути от правого края абзаца
// до правого края экрана. Остальные карточки делят расстояние от точки приземления до неё поровну
const LEAD_FINAL_POSITION = 0.8
// На сколько каждая следующая карточка «лесенки» ниже предыдущей
const SLOPE = 0.2
// Верхний отступ веера на мобилке, где он стоит под текстом (место под бабблы)
const STACKED_TOP = 0.4
// Запас под веером
const BOTTOM_SPACE = 0.15
// Высота раскрытого веера от точки приземления до низа, в долях карточки. По ней measure ставит min-height блока карточек,
// а разметка резервирует то же место заранее: иначе после замеров блок вырастал и сдвигал всё, что ниже
const FAN_HEIGHT = (SLOTS_COUNT - 1) * SLOPE + 1 + BOTTOM_SPACE
const cardsToCss = (cards: number) => `calc(${cards} * ${CARD_SIZE})`
// Боковой отступ веера на мобилке
const STACKED_SIDE_PADDING = 16

// Масштаб задних карточек в стопке: постоянный и с запасом меньше ведущей,
// поэтому края спрятаны, даже если ведущая ещё доезжает пару px
const STACK_SCALE = 0.9
// Доля прогресса fan, за которую задняя карточка проявляется в стопке
const FAN_FADE_END = FAN_STACK_END * 0.7
// Прогресс, после которого веер считается раскрытым (показываем бабблы)
const FAN_OPEN_THRESHOLD = 0.85
// Задержка старта раскрытия на каждый шаг очереди (в долях прогресса fan)
const SPREAD_STAGGER = 0.04

type FanCardProps = {
   slot: number
   // Положения всех карточек в раскрытом веере относительно точки приземления (в px)
   offsets: MotionValue<Offset[]>
   // Насколько позже остальных карточка трогается во второй фазе (в долях прогресса fan)
   spreadDelay?: number
   // Масштаб в раскрытом веере
   scale?: number
   zIndex: number
   // Дополнительный сдвиг в конце раскрытия (вычитается из позиции)
   nudge?: MotionValue<Offset>
   className?: string
   children: ReactNode
}

// Задняя карточка веера. Лежит в якоре (точке приземления ведущей) и проходит две фазы:
// 1) до FAN_STACK_END — проявляется, полностью спрятанная за ведущей (никуда не сдвигается);
// 2) после — едет на своё место в «лесенке».
// Всё выводится из fan, поэтому положение карточки однозначно задаётся прогрессом веера
function FanCard({ slot, offsets, spreadDelay = 0, scale: finalScale = 1, zIndex, nudge, className = '', children }: FanCardProps) {
   const { fan, landingGap } = useCardsJourney()
   const noNudge = useMotionValue<Offset>({ x: 0, y: 0 })
   const nudgeValue = nudge ?? noNudge
   const spreadStart = FAN_STACK_END + spreadDelay
   // Прогресс второй фазы (раскрытие) 0..1
   const spreadPhase = useTransform(() => fanSpreadEase(progress(fan.get(), spreadStart, 1)))

   // Позиция: путь от точки приземления до места в веере, сдвиг в конце
   // и остаток полёта ведущей — пока она доезжает, карточка держится за ней, а не стоит в точке приземления
   const x = useTransform(() => {
      const offset = offsets.get()[slot]
      const spread = spreadPhase.get()
      const shift = nudgeValue.get().x
      const gap = landingGap.get().x
      return spread * offset.x - shift + gap
   })
   const y = useTransform(() => {
      const offset = offsets.get()[slot]
      const spread = spreadPhase.get()
      const shift = nudgeValue.get().y
      const gap = landingGap.get().y
      return spread * offset.y - shift + gap
   })
   const scale = useTransform(() => STACK_SCALE + spreadPhase.get() * (finalScale - STACK_SCALE))
   const opacity = useTransform(fan, [0, FAN_FADE_END], [0, 1])

   return (
      <motion.li className={`absolute inset-0 will-change-transform ${className}`} style={{ zIndex, x, y, scale, opacity }}>
         {children}
      </motion.li>
   )
}

// Ведущая карточка в Marketplace. Рендерится здесь без анимаций (полёта нет) и после того, как веер раскрылся
// (карточка из Showcase возвращается на своё место, а здесь её заменяет эта — на том же месте)
function FanLead({ children }: { children: ReactNode }) {
   const { isEnabled, isLeadHandedOff, leadShift } = useCardsJourney()
   const x = useTransform(() => leadShift.get().x)
   const y = useTransform(() => leadShift.get().y)
   if (isEnabled && !isLeadHandedOff) return null
   return (
      <motion.li className="absolute inset-0" style={{ zIndex: LEAD_Z_INDEX, x, y }}>
         {children}
      </motion.li>
   )
}

// true, когда веер почти раскрыт. Без анимаций веер раскрыт сразу
function useIsFanOpen() {
   const { fan, isEnabled } = useCardsJourney()
   const [isFanOpen, setIsFanOpen] = useState(false)
   // fan меняется каждый кадр, но setState с тем же значением React пропускает — ре-рендер только на пороге
   useMotionValueEvent(fan, 'change', (latest) => setIsFanOpen(latest > FAN_OPEN_THRESHOLD))
   return isFanOpen || !isEnabled
}

// Во второй фазе карточки ближе к ведущей трогаются первыми, дальние — с задержкой SPREAD_STAGGER на каждый шаг.
// Все движутся с той же кривой, поэтому ни одна не обгоняет соседку справа и не выглядывает перед ведущей
const spreadDelay = (slot: number) => (LEAD_INDEX - slot - 1) * SPREAD_STAGGER

export default function Marketplace() {
   const { targetRef, remeasure, fan, leadShift } = useCardsJourney()
   const sectionRef = useRef<HTMLElement>(null)
   const paragraphRef = useRef<HTMLDivElement>(null)
   const stageRef = useRef<HTMLDivElement>(null)
   // Текст запускается один раз, когда 30% блока попало в экран
   const { isInView, isInstant } = useReveal(sectionRef, { amount: 0.3 })
   // Положения карточек относительно точки приземления в px — считаются в measure
   const offsets = useMotionValue<Offset[]>(Array.from({ length: SLOTS_COUNT }, () => ({ x: 0, y: 0 })))
   const showBubbles = useIsFanOpen()

   // Довод самой левой карточки влево-вверх в самом конце — вдоль линии «лесенки»: наклон берём по соседке справа
   const nudgePhase = useTransform(() => easeInOut(progress(fan.get(), FIRST_CARD_NUDGE_START, 1)))
   const firstCardNudge = useTransform((): Offset => {
      const phase = nudgePhase.get()
      const next = offsets.get()[1]
      const x = phase * FIRST_CARD_NUDGE
      return { x, y: next.x > 0 ? (x * next.y) / next.x : 0 }
   })

   // Раскладывает веер по реальным размерам: от правого края абзаца до правого края экрана и дальше
   useRelayout(() => {
      const anchor = targetRef.current
      const stage = stageRef.current
      const paragraph = paragraphRef.current
      if (!anchor || !stage || !paragraph) return

      const cardSize = anchor.offsetWidth
      const stageRect = stage.getBoundingClientRect()
      // Правый край текста берём по span-словам: строки-<p> блочные и тянутся на всю ширину колонки.
      // Анимация появления двигает слова только по Y, поэтому X у них точный
      let textRight = 0
      for (const word of paragraph.querySelectorAll('span')) {
         textRight = Math.max(textRight, word.getBoundingClientRect().right)
      }
      // Верх и низ — по самому блоку абзаца: у него нет transform, а слова до появления сдвинуты вниз на 0.3em
      const paragraphRect = paragraph.getBoundingClientRect()
      const textTop = paragraphRect.top
      const textBottom = paragraphRect.bottom
      // На мобилке текст стоит над веером, на десктопе — рядом с ним
      const isStacked = textBottom <= stageRect.top
      // clientWidth — ширина экрана без полосы прокрутки
      const viewportWidth = document.documentElement.clientWidth

      // Всё ниже — в координатах блока карточек
      const toStage = (viewportX: number) => viewportX - stageRect.left
      const textEdge = isStacked ? STACKED_SIDE_PADDING : textRight
      // Точка между абзацем и краем экрана на доле share этого пути, с учётом ширины карточки
      const leftAt = (share: number) => toStage(textEdge + (viewportWidth - textEdge) * share - cardSize / 2)

      // Точка приземления: верх — на первой строке абзаца
      // По X — строго по центру экрана, там же, где карточка опускалась из Showcase: она не сворачивает вбок,
      // а зависает по центру, и уже оттуда раскрывается веер
      const landingLeft = toStage(viewportWidth / 2 - cardSize / 2)
      const landingTop = isStacked ? cardSize * STACKED_TOP : textTop - stageRect.top

      // Раскрытый веер — «лесенка»: левые карточки выше, ведущая самая правая и самая нижняя.
      // Самая левая стоит в точке приземления, поэтому все карточки едут только вправо и вниз.
      // Шаг между карточками одинаковый: от самой левой до ведущей
      const firstLeft = landingLeft
      const leadFinalLeft = leftAt(LEAD_FINAL_POSITION)
      const step = (leadFinalLeft - firstLeft) / LEAD_INDEX
      const finalLeft = (slot: number) => firstLeft + slot * step
      // Первая карточка — на уровне первой строки абзаца, каждая следующая ниже
      const finalTop = (slot: number) => landingTop + slot * cardSize * SLOPE

      // Ставим якорь в точку приземления
      anchor.style.left = `${landingLeft}px`
      anchor.style.top = `${landingTop}px`
      // Блок карточек должен вмещать весь веер по высоте (последняя карточка «лесенки» ниже всех)
      stage.style.minHeight = `${landingTop + cardSize * FAN_HEIGHT}px`
      const finalOffsets = Array.from({ length: SLOTS_COUNT }, (_, slot) => ({
         x: finalLeft(slot) - landingLeft,
         y: finalTop(slot) - landingTop,
      }))
      offsets.set(finalOffsets)
      // Куда съедет ведущая карточка, пока раскрывается веер
      leadShift.set(finalOffsets[LEAD_INDEX])
      // Якорь сдвинулся — провайдер должен пересчитать траекторию полёта
      remeasure()
   })

   return (
      // items-start — текст прижат к верху, поэтому его положение не зависит от высоты веера.
      // На мобилке (max-mini-tablet) текст и веер — в разных строках грида, друг под другом
      <section ref={sectionRef} id="e-commerce" className="grid items-start gap-y-12 max-mini-tablet:items-center">
         {/* Текстовая колонка. На десктопе лежит в той же ячейке грида, что и блок карточек, и z-1 держит её над ним.
             На мобилке — в первой строке, над веером */}
         <div className="relative z-1 px-section [grid-area:1/1]">
            <p className="mb-5 text-[11px] font-semibold tracking-[0.25em] text-custom-black uppercase">
               <WordsReveal lineAs={'none'} lines={['E-commerce']} delay={0} play={isInView} instant={isInstant} offset={'5em'} duration={1.2} />
            </p>
            {/* div по заданию (внутри строки-<p>), а role/aria-level сохраняют для скринридеров смысл заголовка */}
            <div
               role="heading"
               aria-level={2}
               className="mb-8 text-[clamp(38px,5vw,80px)] leading-[105%] font-medium tracking-tighter text-custom-black"
            >
               <WordsReveal
                  lineAs="p"
                  lines={['Showcase, Sell,', [{ text: '& acquire arts to', className: 'text-wine' }], 'our' + ' marketplace.']}
                  delay={0.15}
                  stagger={0.08}
                  play={isInView}
                  instant={isInstant}
               />
            </div>
            {/* На десктопе веер начинается на уровне абзаца и уходит ниже текста. Распорка в одной ячейке с абзацем и кнопками
                заранее растягивает колонку до низа веера — столько же, сколько потом выставит measure */}
            <div className="grid">
               {/* paragraphRef: от правого края этих 4 строк начинается веер */}
               <div className="[grid-area:1/1]">
                  <div ref={paragraphRef} className="mb-10 text-sm max-mobile:text-[12px] leading-[150%] font-medium text-dark-gray">
                     <WordsReveal
                        lineAs="p"
                        lines={[
                           'Dynamic community where artists and',
                           'buyers seamlessly merge. ArtFusion',
                           'brings together creators and',
                           'enthusiasts to share creativity.',
                        ]}
                        delay={0.6}
                        stagger={0.03}
                        play={isInView}
                        instant={isInstant}
                        offset={'1.3em'}
                     />
                  </div>
                  <CtaButtons play={isInView} instant={isInstant} delay={0.9} />
               </div>
               <div aria-hidden className="[grid-area:1/1] max-mini-tablet:hidden" style={{ height: cardsToCss(FAN_HEIGHT) }} />
            </div>
         </div>
         <div
            ref={stageRef}
            aria-hidden
            // На мобилке веер — во второй строке, под текстом. min-h резервирует место под веер до замеров,
            // иначе блок вырастал бы после measure и сдвигал всё, что ниже
            className="full-bleed relative overflow-x-clip [grid-area:1/1] max-mini-tablet:row-start-2 max-mini-tablet:min-h-(--fan-min-height)"
            style={{ '--fan-min-height': cardsToCss(STACKED_TOP + FAN_HEIGHT) } as CSSProperties}
         >
            {/* Якорь: квадрат размером с карточку в точке приземления. left/top выставляет measure.
                Сюда прилетает ведущая карточка из Showcase, отсюда же разъезжаются задние.
                Ведущая рендерится прямо здесь без анимаций (полёта нет) и после того, как веер раскрылся
                (карточка из Showcase возвращается на своё место, а здесь её заменяет эта — на том же месте) */}
            <ul ref={targetRef} className={`absolute top-0 left-0 aspect-square ${CARD_WIDTH_CLASS}`}>
               {BACK_SLOTS.map((slot) => (
                  <FanCard
                     key={slot}
                     slot={slot}
                     offsets={offsets}
                     spreadDelay={spreadDelay(slot)}
                     scale={FAN_SCALES[slot]}
                     // Каждая карточка на 1 выше соседки слева: самая левая ниже всех, самая правая выше остальных задних.
                     // Ведущая лежит поверх всех (LEAD_Z_INDEX)
                     zIndex={slot + 1}
                     nudge={slot === 0 ? firstCardNudge : undefined}
                     // На планшете и мобилке (max-tablet) оставляем каждую вторую карточку:
                     // 0, 2, 4 и ведущую. Бабблы висят на 0 и 2, поэтому остаются
                     className={slot % 2 === 1 ? 'max-tablet:hidden' : ''}
                  >
                     <ArtCard />
                     {slot === 0 && (
                        <ChatBubble
                           text="@noah"
                           color="red"
                           textColor="#fff"
                           tail="right"
                           show={showBubbles}
                           className="bottom-[calc(100%+26px)] right-[10%]"
                           rotate={-6}
                        />
                     )}
                     {slot === 2 && (
                        <ChatBubble
                           text="@robin"
                           color="#000"
                           tail="right"
                           show={showBubbles}
                           delay={0.15}
                           className="bottom-[calc(100%+26px)] right-[10%]"
                           rotate={-4}
                        />
                     )}
                  </FanCard>
               ))}
               <FanLead>
                  <ArtCard />
               </FanLead>
            </ul>
         </div>
      </section>
   )
}
