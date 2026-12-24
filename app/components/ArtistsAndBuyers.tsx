'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import WordsReveal, { type RevealLine } from '@/app/components/WordsReveal'
import ChatBubble from '@/app/components/ChatBubble'
import FanningCardStack, { FAN_CARD_FONT_SIZE_CLASS, FAN_CARD_HEIGHT_EM } from '@/app/components/FanningCardStack'
import { useFanMorph } from '@/app/components/FanMorph'
import { isAboveViewport, useAfterScrollRestore } from '@/app/components/journeyUtils'
import { useReveal } from '@/app/components/useReveal'

const MUTED_TEXT = 'text-light-gray'

// Высота карточки стопки в px-единицах, а не в em: шрифт текста (--fan-text-font-size) на ноутбуке и планшетах мельче шрифта карточек
const textBlockStyle = { '--fan-card-height': `calc(var(--fan-card-font-size) * ${FAN_CARD_HEIGHT_EM})` } as CSSProperties

// Иконки внутри текста: размером со строчную букву и чуть опущены к базовой линии
const inlineIconClass = 'inline-block size-[0.95em] align-[-0.12em]'

function BucketLogoIcon() {
   return (
      <svg viewBox="0 0 24 24" aria-hidden className={inlineIconClass}>
         <rect x="3" y="3" width="18" height="4.5" rx="2.25" fill="currentColor" />
         <path d="M4.5 8h15l-1.5 11.2a2.6 2.6 0 0 1-2.6 2.3H8.6A2.6 2.6 0 0 1 6 19.2L4.5 8Z" fill="currentColor" />
         <path d="M9.2 10.5v3.8a2.8 2.8 0 0 0 5.6 0v-3.8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
   )
}

// Ценник на месте «&» между creativity и commerce
function PriceTagIcon() {
   return (
      <svg viewBox="0 0 24 24" role="img" aria-label="&" className={`${inlineIconClass} -rotate-12`}>
         <path d="M9 1.5h6l3 4v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15l3-4Z" fill="#f07c3a" />
         <circle cx="12" cy="5.5" r="1.3" fill="#fff" />
         <path
            d="M14.2 11.2c-.4-.8-1.2-1.2-2.2-1.2-1.3 0-2.2.7-2.2 1.7 0 2.4 4.6 1.3 4.6 3.7 0 1-.9 1.8-2.4 1.8-1.1 0-2-.5-2.4-1.3M12 8.8v1.2m0 7.2v1.2"
            fill="none"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinecap="round"
         />
      </svg>
   )
}

const INTRO_TEXT_LINES: RevealLine[] = [
   "Whether you're an artist looking to sell your work",
   [
      { text: '/ or buyer seeking' },
      { text: 'unique', className: 'text-[#4fd88f]' },
      { text: 'pieces' },
      { element: <BucketLogoIcon /> },
      { text: 'connects', className: MUTED_TEXT },
   ],
   [{ text: 'you to world of creativity', className: MUTED_TEXT }, { element: <PriceTagIcon /> }, { text: 'commerce.', className: MUTED_TEXT }],
]

// Плашки под текстом: белый скруглённый квадрат с тёмной иконкой внутри
function FeatureIconBadge({ children }: { children: ReactNode }) {
   return (
      <span className="mx-0.5 flex p-2 items-center justify-center rounded-[14px] border border-black/10 bg-white text-custom-black">
         <svg viewBox="0 0 24 24" className="size-6">
            {children}
         </svg>
      </span>
   )
}

const FEATURE_ICON_BADGES: RevealLine = [
   {
      element: (
         <FeatureIconBadge>
            <circle cx="12" cy="12" r="4.5" fill="currentColor" />
            <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(-35 12 12)" fill="none" stroke="currentColor" strokeWidth="1.6" />
         </FeatureIconBadge>
      ),
   },
   {
      element: (
         <FeatureIconBadge>
            <rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" />
            {[8.6, 15.4].flatMap((cx) =>
               [8.6, 15.4].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.2" fill="none" stroke="#fff" strokeWidth="1.5" />)
            )}
         </FeatureIconBadge>
      ),
   },
   {
      element: (
         <FeatureIconBadge>
            <circle cx="12" cy="5" r="1.4" fill="currentColor" />
            <path d="M4 15.5a8 8 0 0 1 16 0Z" fill="currentColor" />
            <path
               d="M3 19c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0"
               fill="none"
               stroke="currentColor"
               strokeWidth="1.6"
               strokeLinecap="round"
            />
         </FeatureIconBadge>
      ),
   },
]

export default function ArtistsAndBuyers() {
   const { originRef, startMorph } = useFanMorph()
   const introTextRef = useRef<HTMLDivElement>(null)
   const { isInView: isIntroInView, isInstant: isIntroInstant } = useReveal(introTextRef, { amount: 0.5 })
   // Страница открылась ниже стопки (обычно сразу на ArtMeetsMarket): раскрытие здесь никто не видит,
   // поэтому стопка сразу встаёт веером, а перестроение в «лесенку» ArtMeetsMarket начинается немедленно
   const [isSkipped, setIsSkipped] = useState(false)
   const isPlaying = isIntroInView || isSkipped
   // Без анимаций — и когда блок за экраном, и когда он пришёл в экран сверху (скролл вверх)
   const isInstant = isSkipped || isIntroInstant
   // Плашки с иконками появляются, когда доиграл текст
   const [isIntroTextRevealed, setIsIntroTextRevealed] = useState(false)

   useAfterScrollRestore(() => {
      if (!isIntroInView && isAboveViewport(originRef.current)) setIsSkipped(true)
   })

   // Мгновенно раскрытый веер не проходит фазу стопки, поэтому onFanStart не вызывается — перестроение запускаем сами
   useEffect(() => {
      if (isInstant) startMorph()
   }, [isInstant, startMorph])

   return (
      <section aria-label="Artists and buyers" className="mb-40 flex flex-col items-center max-tablet:mb-32 max-mobile:mb-24">
         {/* --fan-card-height — высота карточки (textBlockStyle), от неё считаются размеры и сдвиги всей стопки.
             Шрифт блока — шрифт текста (--fan-text-font-size), карточки считаются от своего (FAN_CARD_FONT_SIZE_CLASS на стопке).
             em и lh ниже — от шрифта текста.
             --cards-bottom-from-text-top — где кончается стопка: базовая линия второй строки
             (низ двух строк 2lh минус расстояние от базовой линии до низа строки, оно зависит только от шрифта).
             Отступ сверху резервирует место под стопку: самая дальняя карточка выступает над низом стопки
             примерно на 1.5 высоты карточки (сама карточка + 6 шагов по 8%) */}
         <div
            ref={introTextRef}
            style={textBlockStyle}
            className={`relative mb-12 max-mobile:mb-8 mt-[calc(var(--fan-card-height)*1.55-var(--cards-bottom-from-text-top))] [--cards-bottom-from-text-top:calc(2lh-0.25em)] text-center text-(length:--fan-text-font-size) leading-[125%] font-medium tracking-tighter text-custom-black`}
         >
            {/* Передняя карточка ровной стопки стоит низом на базовой линии второй строки и растёт вверх.
                По горизонтали — по центру текста и левее на 10.67% своей ширины (шаг стопки), чтобы стопка, уходящая вправо, была по центру */}
            {/* При скролле вниз карточки веера перестраиваются в «лесенку» ArtMeetsMarket (FanMorphProvider).
                Обёртка ставит стопку на место в шрифте текста (--cards-bottom-from-text-top считается от него),
                а сама стопка — в шрифте карточек: от него в em считаются её сдвиги */}
            <div className="absolute bottom-[calc(100%-var(--cards-bottom-from-text-top))] left-1/2 z-10">
               <FanningCardStack
                  play={isPlaying}
                  instant={isInstant}
                  onFanStart={startMorph}
                  className={`bottom-0 left-0 translate-x-[-60.67%] ${FAN_CARD_FONT_SIZE_CLASS}`}
               />
            </div>

            <ChatBubble
               text="@alician"
               color="#1a1a1a"
               tail="right"
               show={isPlaying}
               instant={isInstant}
               delay={0.5}
               rotate={-6}
               className="bottom-[calc(100%+13px)] left-[18%] z-20 max-mobile:left-0"
            />
            <ChatBubble
               text="@andrea"
               color="#1d5cff"
               tail="left"
               tailOffset={16}
               show={isPlaying}
               instant={isInstant}
               delay={1.1}
               rotate={6}
               className="right-1 bottom-[calc(100%+13px)] z-20"
            />
            <div>
               <WordsReveal
                  lineAs={'p'}
                  lines={INTRO_TEXT_LINES}
                  delay={0.2}
                  stagger={0.04}
                  play={isPlaying}
                  instant={isInstant}
                  offset="1.3em"
                  duration={1.2}
                  onComplete={() => setIsIntroTextRevealed(true)}
               />
            </div>
         </div>

         <div aria-hidden className="flex justify-center">
            <WordsReveal
               lines={[FEATURE_ICON_BADGES]}
               delay={0}
               stagger={0.1}
               play={isIntroTextRevealed}
               instant={isInstant}
               offset="1.3em"
               duration={1.2}
            />
         </div>
      </section>
   )
}
