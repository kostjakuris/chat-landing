'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Image, { type StaticImageData } from 'next/image'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { Swiper, SwiperSlide } from 'swiper/react'
import type { Swiper as SwiperInstance } from 'swiper'
import 'swiper/css'
import WordsReveal, { type RevealLine } from '@/app/components/WordsReveal'
import ArrowIcon from '@/app/components/ArrowIcon'
import { CTA_REVEAL_OFFSET, ctaRevealTransition } from '@/app/components/CtaButtons'
import { instantTransition } from '@/app/components/transitions'
import { useReveal } from '@/app/components/useReveal'
import cardImage from '@/public/card.jpg'
import slide1 from '@/public/class/slide-1.jpg'
import slide2 from '@/public/class/slide-2.jpg'
import slide3 from '@/public/class/slide-3.jpg'
import slide4 from '@/public/class/slide-4.jpg'

// ---------- Текст ----------

const ACCENT = '#c21fe6'

const EYEBROW_LINES: RevealLine[] = [[{ text: 'Get more' }, { text: 'closer', className: 'text-(--accent)' }]]
const TITLE_LINES: RevealLine[] = ['Marketplace', 'for Creativity']
// Каждая строка описания — отдельный <p>
const DESCRIPTION_LINES: RevealLine[] = [
   'In the realm of Artnesia, creativity',
   'knows no bounds, eternal marketplace',
   'celebrates the timeless nature of art.',
]

const REVEAL_OFFSET = '1.3em'
const REVEAL_DURATION = 1.2
const EYEBROW_DELAY = 0.1
const EYEBROW_STAGGER = 0.04
const TITLE_STAGGER = 0.05
const DESCRIPTION_STAGGER = 0.02
// Каждый следующий блок стартует, когда предыдущий выпустил последнее слово
const TITLE_DELAY = EYEBROW_DELAY + 3 * EYEBROW_STAGGER
const DESCRIPTION_DELAY = TITLE_DELAY + 3 * TITLE_STAGGER
// Кнопка View All и слайдер появляются вместе с описанием
const CONTENT_DELAY = DESCRIPTION_DELAY
// Полоса прогресса заполняется слева направо до текущей позиции ползунка, пока слайдер поднимается.
// Задержка считается от начала появления секции; если полоса попала в экран позже, ждёт только остаток
const BAR_FILL_DELAY = CONTENT_DELAY + 0.3
const BAR_FILL_DURATION = 1.2
const BAR_FILL_EASE = [0.25, 1, 0.5, 1] as const

// ---------- Слайдер ----------

const SLIDES: { image: StaticImageData; title: string }[] = [
   { image: slide1, title: 'Artnesia Gap' },
   { image: slide2, title: 'Immortalise Works' },
   { image: slide3, title: 'Creativity Class' },
   { image: slide4, title: 'Celebrates Party' },
   { image: cardImage, title: 'Timeless Canvas' },
   { image: slide2, title: 'Colour Stories' },
   { image: slide3, title: 'Studio Nights' },
   { image: slide1, title: 'Open Gallery' },
]

// Совпадает с кривой Swiper по умолчанию (CSS ease), чтобы полоса прогресса ехала синхронно со слайдами
const SWIPER_EASE = [0.25, 0.1, 0.25, 1] as const
const SLIDE_SPEED = 600
// Ширина слайда до инициализации Swiper — его же формула от --per-view. Инлайном, потому что свой width: 100%
// из swiper/css не в слое и перебил бы класс Tailwind
const SLIDE_STYLE: CSSProperties = { width: 'calc((100% - (var(--per-view) - 1) * 12px) / var(--per-view))' }

const navButton =
   'flex p-2.5 cursor-pointer items-center justify-center rounded-full bg-black/5 text-custom-black' +
   ' transition-[scale,opacity,background-color] duration-300 ease-out' +
   ' hover:scale-105 hover:bg-black/10 disabled:cursor-default disabled:opacity-40 disabled:hover:scale-100 disabled:hover:bg-black/5'

export default function CreativityMarket() {
   const textRef = useRef<HTMLDivElement>(null)
   const sliderRef = useRef<HTMLDivElement>(null)
   const barRef = useRef<HTMLDivElement>(null)
   const textReveal = useReveal(textRef, { amount: 0.6 })
   // После перезагрузки браузер восстанавливает скролл, и заголовок может оказаться выше вьюпорта,
   // а слайдер — уже на экране. Поэтому запускаем появление и по видимости самого слайдера
   const sliderReveal = useReveal(sliderRef, { amount: 0.3 })
   const isRevealed = textReveal.isInView || sliderReveal.isInView
   // Если первая из двух частей пришла снизу, анимация уже идёт: вторая, пришедшая сверху, её не перезапускает и не обрывает
   // (цель анимации та же). Поэтому достаточно, чтобы сверху пришла хотя бы одна
   const isInstant = textReveal.isInstant || sliderReveal.isInstant
   // Полоса стоит под слайдером и попадает в экран позже него: заполняем её только по её собственной видимости,
   // иначе при скролле вниз анимация успевает проиграть за нижним краем экрана
   const barReveal = useReveal(barRef, { margin: '0px 0px -10% 0px' })
   const reveal = { play: isRevealed, instant: isInstant, offset: REVEAL_OFFSET, duration: REVEAL_DURATION }
   const contentReveal = {
      initial: { opacity: 0, y: CTA_REVEAL_OFFSET },
      animate: isRevealed ? { opacity: 1, y: 0 } : undefined,
      transition: isInstant ? instantTransition : ctaRevealTransition(CONTENT_DELAY),
   }

   const [swiper, setSwiper] = useState<SwiperInstance | null>(null)

   // Полоса прогресса работает как скроллбар: ширина ползунка — видимая доля ленты,
   // сдвиг — прогресс пролистывания. Двигается через transform, без анимации width
   const thumbFraction = useMotionValue(1)
   const progress = useMotionValue(0)
   const thumbWidth = useTransform(thumbFraction, (fraction) => `${fraction * 100}%`)
   // translateX в процентах от ширины самого ползунка: в конце он упирается в правый край трека
   const thumbX = useTransform(() => `${progress.get() * (1 / thumbFraction.get() - 1) * 100}%`)
   // Длительность текущего перехода Swiper: 0 при перетаскивании, SLIDE_SPEED при клике по стрелкам
   const transitionMs = useRef(0)

   const measure = (instance: SwiperInstance) => {
      thumbFraction.set(instance.virtualSize > 0 ? Math.min(1, instance.size / instance.virtualSize) : 1)
   }

   // Заполнение полосы: scaleX от 0 до 1, когда секция уже появляется и сама полоса в экране
   const barScale = useMotionValue(0)
   // Момент старта появления секции — от него отсчитывается BAR_FILL_DELAY
   const revealedAt = useRef<number | null>(null)
   const isBarInstant = isInstant || barReveal.isInstant

   useEffect(() => {
      if (!isRevealed) return
      revealedAt.current ??= performance.now()
      // Уже заполнена или заполняется: поздний приход второй части секции анимацию не перезапускает
      if (!barReveal.isInView || barScale.isAnimating() || barScale.get() === 1) return
      if (isBarInstant) {
         barScale.set(1)
         return
      }
      const elapsed = (performance.now() - revealedAt.current) / 1000
      animate(barScale, 1, { duration: BAR_FILL_DURATION, ease: BAR_FILL_EASE, delay: Math.max(0, BAR_FILL_DELAY - elapsed) })
   }, [isRevealed, isBarInstant, barReveal.isInView, barScale])

   // Останавливаем заполнение при размонтировании
   useEffect(() => () => barScale.stop(), [barScale])

   return (
      <section
         aria-labelledby="creativity-market-title"
         className="mb-40 grid px-section gap-x-8 gap-y-6 text-custom-black grid-cols-[minmax(0,1fr)_minmax(0,3fr)] [grid-template-areas:'head_head'_'desc_slider'_'nav_bar'] max-tablet:grid-cols-1 max-mini-tablet:text-center max-tablet:[grid-template-areas:'head'_'desc'_'cta'_'slider'_'bar'_'nav']"
         style={{ '--accent': ACCENT } as CSSProperties}
      >
         <div ref={textRef} className="[grid-area:head]">
            <p className="mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
               <WordsReveal lineAs={'none'} lines={EYEBROW_LINES} delay={EYEBROW_DELAY} stagger={EYEBROW_STAGGER} {...reveal} />
            </p>
            <h2
               id="creativity-market-title"
               className="flex flex-col text-[clamp(30px,5vw,80px)] leading-[105%] font-medium tracking-tighter max-mini-tablet:items-center"
            >
               <WordsReveal lines={TITLE_LINES} delay={TITLE_DELAY} stagger={TITLE_STAGGER} {...reveal} />
            </h2>
         </div>

         {/* На десктопе кнопка делит ячейку с заголовком и стоит в её правом нижнем углу,
             на планшете и мобиле — отдельной строкой между описанием и слайдером */}
         <motion.button
            type="button"
            className="cursor-pointer self-end justify-self-end rounded-full bg-(--accent) px-8 py-2.5 text-xs max-mobile:text-[12px] font-semibold text-white transition-[scale] duration-300 ease-out will-change-transform hover:scale-105 [grid-area:head] max-mini-tablet:justify-self-center max-mini-tablet:[grid-area:cta]"
            {...contentReveal}
         >
            View All
         </motion.button>

         <div className="text-sm max-mobile:text-[12px] leading-snug [grid-area:desc]">
            <WordsReveal lines={DESCRIPTION_LINES} lineAs="p" delay={DESCRIPTION_DELAY} stagger={DESCRIPTION_STAGGER} {...reveal} />
         </div>

         <motion.div ref={sliderRef} className="min-w-0 will-change-transform [grid-area:slider]" {...contentReveal}>
            {/* До инициализации Swiper слайды тянулись на всю ширину, и блок после загрузки резко становился ниже.
                --per-view и mr-3 повторяют slidesPerView и spaceBetween, ширина слайда — в SLIDE_STYLE,
                поэтому слайды сразу стоят как после инициализации. Потом Swiper задаёт те же значения инлайном */}
            <Swiper
               className="[--per-view:4] max-laptop:[--per-view:3] max-mini-tablet:[--per-view:2]"
               rewind
               speed={SLIDE_SPEED}
               slidesPerView={2}
               spaceBetween={12}
               // Swiper сравнивает ключи как min-width, поэтому база — самый узкий экран, а дальше вверх.
               // Числа — брейкпойнты из globals.css: max-* в Tailwind это width < N, здесь width >= N, диапазоны стыкуются
               breakpoints={{
                  769: { slidesPerView: 3 }, // --breakpoint-mini-tablet
                  1439: { slidesPerView: 4 }, // --breakpoint-laptop
               }}
               onSwiper={(instance) => {
                  setSwiper(instance)
                  measure(instance)
               }}
               onResize={measure}
               onBreakpoint={measure}
               onSetTransition={(_, duration) => {
                  transitionMs.current = duration
               }}
               onProgress={(instance, value) => {
                  if (transitionMs.current > 0) animate(progress, value, { duration: transitionMs.current / 1000, ease: SWIPER_EASE })
                  else progress.set(value)
               }}
            >
               {SLIDES.map(({ image, title }, index) => (
                  <SwiperSlide key={index} className="mr-3" style={SLIDE_STYLE}>
                     <div className="flex flex-col gap-3">
                        <div className="relative aspect-square overflow-hidden rounded-2xl">
                           <Image
                              src={image}
                              alt=""
                              fill
                              sizes="(max-width: 768px) 50vw, (max-width: 1022px) 33vw, 25vw"
                              placeholder="blur"
                              className="object-cover"
                           />
                        </div>
                        <h3 className="px-1 text-sm font-medium tracking-tight">{title}</h3>
                     </div>
                  </SwiperSlide>
               ))}
            </Swiper>
         </motion.div>

         <div ref={barRef} aria-hidden className="h-0.5 self-center overflow-hidden rounded-full bg-black/5 [grid-area:bar]">
            {/* scaleX от левого края ползунка: при прогрессе 0 он стоит у начала трека, поэтому полоса растёт слева направо */}
            <motion.div className="h-full origin-left rounded-full bg-custom-black" style={{ width: thumbWidth, x: thumbX, scaleX: barScale }} />
         </div>

         <div className="flex gap-2 [grid-area:nav] max-tablet:justify-center">
            <button type="button" aria-label="Previous slide" onClick={() => swiper?.slidePrev()} className={navButton}>
               <ArrowIcon direction="prev" />
            </button>
            <button type="button" aria-label="Next slide" onClick={() => swiper?.slideNext()} className={navButton}>
               <ArrowIcon direction="next" />
            </button>
         </div>
      </section>
   )
}
