'use client'

import { useState, type CSSProperties } from 'react'
import Image from 'next/image'
import { motion, type Variants } from 'motion/react'
import cardImage from '@/public/card.jpg'
import { useFanMorph, useMorphCard } from '@/app/components/FanMorph'
import { instantTransition } from '@/app/components/transitions'

// Высота карточки — единственный размер стопки, ширина выводится из пропорции 3:4.
// Родитель прокидывает её в CSS-переменную --fan-card-height (она же нужна ему для отступа под стопку)
export const FAN_CARD_HEIGHT_EM = 5
export const FAN_CARD_WIDTH_SHARE = 3 / 4
const FAN_CARD_WIDTH_EM = FAN_CARD_HEIGHT_EM * FAN_CARD_WIDTH_SHARE
const CARD_COUNT = 7
// При перестроении в «лесенку» передняя карточка трогается первой, каждая следующая по глубине — с этой задержкой
// (в долях общего прогресса). Участок пути у всех карточек одинаковой длины
const MORPH_STAGGER = 0.03
const MORPH_SPAN = 1 - (CARD_COUNT - 1) * MORPH_STAGGER
// На планшете и мобилке (max-tablet) веер и «лесенка» ArtMeetsMarket, как веер в Marketplace, — из 4 карточек: места 1, 3, 5
// «лесенки» скрыты. Остаются 0, 2, 4 и 6 (передняя карточка) — веер по-прежнему от самой дальней до передней
export const isMobileHiddenSlot = (slot: number) => slot % 2 === 1
export const MOBILE_HIDDEN_SLOT_CLASS = 'max-tablet:hidden'

// Размер шрифта, от которого в em считается карточка. Один на весь путь карточки:
// в ArtistsAndBuyers это размер текста блока, в ArtMeetsMarket — размер якоря, куда она прилетает.
// Значение по брейкпойнтам — в --fan-card-font-size (globals.css)
export const FAN_CARD_FONT_SIZE_CLASS = 'text-(length:--fan-card-font-size)'
// Задаёт --fan-card-height на элементе с FAN_CARD_FONT_SIZE_CLASS
export const fanCardHeightStyle = { '--fan-card-height': `${FAN_CARD_HEIGHT_EM}em` } as CSSProperties
// Блок размером с карточку (нужен --fan-card-height от родителя или на самом блоке)
export const FAN_CARD_BOX_CLASS = 'aspect-3/4 h-(--fan-card-height)'

// Сдвиги задаются в процентах от размера карточки (x — от ширины, y — от высоты), поэтому стопка и веер
// сохраняют форму при любом FAN_CARD_HEIGHT_EM. В Motion они уходят в em: анимация x/y в % в некоторых
// браузерах даёт рывок в начале веера
const percentOfCardWidth = (percent: number) => `${(FAN_CARD_WIDTH_EM * percent) / 100}em`
const percentOfCardHeight = (percent: number) => `${(FAN_CARD_HEIGHT_EM * percent) / 100}em`

// Фаза 1. Все карточки вырастают из одной точки — справа снизу от передней карточки
const EMERGE_POINT_X_PERCENT = 80
const EMERGE_POINT_Y_PERCENT = 28
const EMERGE_START_SCALE = 0.1
const EMERGE_DURATION = 1
// Следующая карточка стартует через этот интервал, не дожидаясь конца предыдущей
const EMERGE_STAGGER = 0.12

// Ровная стопка в конце фазы 1: каждая следующая по глубине карточка сдвинута вправо и вверх
const STACK_STEP_X_PERCENT = 10.67
const STACK_STEP_Y_PERCENT = 8

// Фаза 2. Веер: передняя карточка поворачивается по часовой, дальние — всё сильнее против часовой
const FAN_FRONT_CARD_X_PERCENT = 32
const FAN_X_STEP_PERCENT = 5.87
const FAN_Y_PERCENT = -13
const FAN_FRONT_CARD_ROTATE = 16
const FAN_ROTATE_STEP = 5

const fanXPercent = (depth: number) => FAN_FRONT_CARD_X_PERCENT - depth * FAN_X_STEP_PERCENT
const fanRotate = (depth: number) => FAN_FRONT_CARD_ROTATE - depth * FAN_ROTATE_STEP

type CardCustom = { depth: number; isInstant: boolean }

// depth: 0 — передняя карточка (ближе всех к зрителю), CARD_COUNT - 1 — самая дальняя
const cardVariants: Variants = {
   hidden: {
      x: percentOfCardWidth(EMERGE_POINT_X_PERCENT),
      y: percentOfCardHeight(EMERGE_POINT_Y_PERCENT),
      scale: EMERGE_START_SCALE,
      rotate: 0,
      opacity: 0,
   },
   stacked: ({ depth }: CardCustom) => {
      // Первой появляется самая дальняя карточка, последней — передняя
      const delay = (CARD_COUNT - 1 - depth) * EMERGE_STAGGER
      return {
         x: percentOfCardWidth(depth * STACK_STEP_X_PERCENT),
         y: percentOfCardHeight(-depth * STACK_STEP_Y_PERCENT),
         scale: 1,
         rotate: 0,
         opacity: 1,
         transition: {
            duration: EMERGE_DURATION,
            ease: [0.25, 1, 0.5, 1],
            delay,
            opacity: { duration: 0.3, ease: 'easeOut', delay },
         },
      }
   },
   // scale и opacity повторены явно: иначе Motion вернёт их к значениям из initial (hidden)
   fanned: ({ depth, isInstant }: CardCustom) => ({
      x: percentOfCardWidth(fanXPercent(depth)),
      y: percentOfCardHeight(FAN_Y_PERCENT),
      scale: 1,
      rotate: fanRotate(depth),
      opacity: 1,
      transition: isInstant ? instantTransition : { type: 'spring', visualDuration: 0.9, bounce: 0.2 },
   }),
}

// Глубины от дальней к передней: в DOM передняя идёт последней и поэтому лежит сверху
const CARD_DEPTHS_FROM_BACK = Array.from({ length: CARD_COUNT }, (_, index) => CARD_COUNT - 1 - index)

// Сама карточка, без анимаций. Занимает весь родительский блок (FAN_CARD_BOX_CLASS)
export function StackCard() {
   return (
      <div className="absolute inset-0 overflow-hidden rounded-[8%/6%] bg-white shadow-[0_0.1em_0.6em_rgb(0_0_0/0.18)]">
         <Image src={cardImage} alt="" fill sizes="240px" placeholder="blur" className="object-cover" />
      </div>
   )
}

type StackCardSlotProps = {
   depth: number
   phase: string
   isInstant: boolean
   onStacked?: () => void
}

// Карточка стопки в три слоя (снаружи внутрь):
// 1. motion.li — смещение x/y от скролла: карточка едет из веера на своё место в «лесенке» ArtMeetsMarket (useMorphCard);
// 2. motion.div — собственная анимация стопки (hidden → stacked → fanned);
// 3. motion.div — компенсация поворота из веера (в «лесенке» карточка стоит ровно) и проявление после возврата в веер
function StackCardSlot({ depth, phase, isInstant, onStacked }: StackCardSlotProps) {
   const isFrontCard = depth === 0
   // Порядок слева направо сохраняется: передняя карточка (самая правая в веере) встаёт на самое правое место «лесенки»
   const slot = CARD_COUNT - 1 - depth
   const morphStart = depth * MORPH_STAGGER
   const { x, y, rotate, opacity, zIndex } = useMorphCard(
      slot,
      (cardHeight) => ({
         x: (cardHeight * FAN_CARD_WIDTH_SHARE * fanXPercent(depth)) / 100,
         y: (cardHeight * FAN_Y_PERCENT) / 100,
         rotate: fanRotate(depth),
      }),
      morphStart,
      morphStart + MORPH_SPAN
   )

   return (
      <motion.li
         className={`absolute inset-0 will-change-transform ${isMobileHiddenSlot(slot) ? MOBILE_HIDDEN_SLOT_CLASS : ''}`}
         style={{ x, y, zIndex }}
      >
         <motion.div
            custom={{ depth, isInstant } satisfies CardCustom}
            variants={cardVariants}
            initial="hidden"
            animate={phase}
            // Передняя карточка появляется последней — её завершение означает, что стопка собрана
            onAnimationComplete={isFrontCard ? (definition) => definition === 'stacked' && onStacked?.() : undefined}
            className="absolute inset-0 will-change-transform"
         >
            <motion.div className="absolute inset-0 will-change-transform" style={{ rotate, opacity }}>
               <StackCard />
            </motion.div>
         </motion.div>
      </motion.li>
   )
}

type FanningCardStackProps = {
   play: boolean
   // Пропустить анимацию: веер сразу раскрыт (источник за экраном или блок пришёл в экран сверху)
   instant?: boolean
   // Стопка собрана и начала раскрываться веером
   onFanStart?: () => void
   className?: string
}

// Стопка карточек: сначала по очереди вырастают в ровную стопку, затем сразу раскрываются веером.
// Это веер-источник для FanMorphProvider: при скролле вниз карточки перестраиваются в «лесенку» ArtMeetsMarket
export default function FanningCardStack({ play, instant = false, onFanStart, className = '' }: FanningCardStackProps) {
   const { originRef } = useFanMorph()
   const [isStackAssembled, setIsStackAssembled] = useState(false)
   const currentPhase = instant || (play && isStackAssembled) ? 'fanned' : play ? 'stacked' : 'hidden'

   const handleStacked = () => {
      setIsStackAssembled(true)
      onFanStart?.()
   }

   return (
      // Блок занимает место передней карточки в ровной стопке, остальные позиции — сдвиги от него.
      // originRef: от этого блока провайдер отсчитывает путь каждой карточки до её места в «лесенке"
      <ul ref={originRef} aria-hidden className={`pointer-events-none absolute ${FAN_CARD_BOX_CLASS} ${className}`}>
         {CARD_DEPTHS_FROM_BACK.map((depth) => (
            <StackCardSlot key={depth} depth={depth} phase={currentPhase} isInstant={instant} onStacked={handleStacked} />
         ))}
      </ul>
   )
}
