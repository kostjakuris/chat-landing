'use client'

import { useRef, useState } from 'react'
import Image, { type StaticImageData } from 'next/image'
import { Swiper, SwiperSlide } from 'swiper/react'
import type { Swiper as SwiperInstance } from 'swiper'
import 'swiper/css'
import ChatBubble from '@/app/components/ChatBubble'
import WordsReveal from '@/app/components/WordsReveal'
import ArrowIcon from '@/app/components/ArrowIcon'
import { useReveal } from '@/app/components/useReveal'
import slide1 from '@/public/class/slide-1.jpg'
import slide2 from '@/public/class/slide-2.jpg'
import slide3 from '@/public/class/slide-3.jpg'
import slide4 from '@/public/class/slide-4.jpg'

const SLIDES: { image: StaticImageData; alt: string }[] = [
   { image: slide1, alt: 'Class preview 1' },
   { image: slide2, alt: 'Class preview 2' },
   { image: slide3, alt: 'Class preview 3' },
   { image: slide4, alt: 'Class preview 4' },
]

// Полупрозрачные круглые кнопки поверх слайда
const roundButton =
   'flex p-3 cursor-pointer items-center justify-center rounded-full bg-white/80 text-custom-black backdrop-blur-sm' +
   ' transition-[scale,background-color] duration-300 ease-out hover:scale-105 hover:bg-white max-mobile:p-2.5'

export default function ArtistClass() {
   const headerRef = useRef<HTMLDivElement>(null)
   // Текст запускается один раз, когда 30% заголовка попало в экран
   const { isInView, isInstant } = useReveal(headerRef, { amount: 0.3 })
   // Баббл показываем, когда доиграл заголовок
   const [isTextRevealed, setIsTextRevealed] = useState(false)
   const [swiper, setSwiper] = useState<SwiperInstance | null>(null)
   const [activeIndex, setActiveIndex] = useState(0)

   return (
      <section id="class" className="mb-40 px-section max-tablet:mb-32 max-mobile:mb-24">
         <div ref={headerRef} className="relative mb-10">
            <div className="mb-5 text-[11px] max-mobile:mb-4 font-semibold tracking-[0.25em] text-custom-black uppercase">
               <WordsReveal
                  lineAs={'p'}
                  lines={['Class by Reatha C. Phelan']}
                  delay={0}
                  play={isInView}
                  instant={isInstant}
                  offset={'5em'}
                  duration={1.2}
               />
            </div>
            <h2 className="text-[clamp(44px,5vw,80px)] leading-[105%] font-medium tracking-tighter text-custom-black max-mobile:text-[36px]">
               <WordsReveal
                  lines={['Gateway to', 'artist people.']}
                  delay={0.15}
                  stagger={0.08}
                  play={isInView}
                  instant={isInstant}
                  offset={'1.2em'}
                  duration={1.4}
                  onComplete={() => setIsTextRevealed(true)}
               />
            </h2>
         </div>

         <div className="relative">
            <ChatBubble
               text="@reatha"
               color="#1a1a1a"
               tail="left"
               show={isTextRevealed}
               instant={isInstant}
               rotate={8}
               className="right-[12%] bottom-[calc(100%+66px)] z-10 max-tablet:right-[6%] max-tablet:bottom-[calc(100%+40px)] max-mini-tablet:right-4 max-mini-tablet:bottom-[calc(100%+16px)]"
            />
            <Swiper
               rewind
               speed={700}
               className="aspect-video rounded-3xl max-mini-tablet:aspect-4/3 max-mobile:aspect-4/5 max-mobile:rounded-2xl"
               onSwiper={setSwiper}
               onSlideChange={(instance) => setActiveIndex(instance.realIndex)}
            >
               {SLIDES.map(({ image, alt }, index) => (
                  <SwiperSlide key={index}>
                     <Image src={image} alt={alt} fill sizes="(max-width: 1400px) 100vw, 1400px" placeholder="blur" className="object-cover" />
                  </SwiperSlide>
               ))}
            </Swiper>

            {/* Интерфейс поверх слайдера. Сам слой пропускает свайпы, кликабельны только кнопки */}
            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-6 max-mini-tablet:p-4">
               <div className=" items-start justify-end pointer-events-auto flex gap-1.5">
                  {SLIDES.map((_, index) => (
                     <div
                        key={index}
                        aria-label={`Go to slide ${index + 1}`}
                        aria-current={index === activeIndex}
                        onClick={() => swiper?.slideTo(index)}
                        className={`h-1.5 cursor-pointer rounded-full bg-white transition-[width,opacity] duration-300 ${
                           index === activeIndex ? 'w-4' : 'w-1.5 opacity-50 hover:opacity-80'
                        }`}
                     />
                  ))}
               </div>

               <div className="flex items-end justify-between">
                  <div className="rounded-full border border-white/30 px-2.5 py-1.5 max-mobile:px-1.5 max-mobile:py-1">
                     <button
                        type="button"
                        className="pointer-events-auto cursor-pointer rounded-full bg-white px-7 py-1.5 text-xs font-semibold max-mobile:px-5 text-custom-black transition-[scale] duration-300 ease-out hover:scale-105"
                     >
                        Watch
                     </button>
                  </div>
                  <div className="pointer-events-auto flex gap-2">
                     <button type="button" aria-label="Previous slide" onClick={() => swiper?.slidePrev()} className={roundButton}>
                        <ArrowIcon direction="prev" />
                     </button>
                     <button type="button" aria-label="Next slide" onClick={() => swiper?.slideNext()} className={roundButton}>
                        <ArrowIcon direction="next" />
                     </button>
                  </div>
               </div>
            </div>
         </div>
      </section>
   )
}
