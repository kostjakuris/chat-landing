'use client'

import { useState } from 'react'
import CardsAccordion from '@/app/components/CardsAccordion'
import CtaButtons from '@/app/components/CtaButtons'
import WordsReveal from '@/app/components/WordsReveal'

export default function Showcase() {
   const [isRevealed, setIsRevealed] = useState(false)
   // Веер раскрылся за экраном (страница открылась ниже Showcase): текст и кнопки показываются сразу
   const [isInstant, setIsInstant] = useState(false)

   return (
      <section className="mb-44 max-tablet:mb-32 max-mobile:mb-24">
         <CardsAccordion
            onSpreadStart={(isOffscreen) => {
               setIsRevealed(true)
               setIsInstant(isOffscreen)
            }}
         />
         <div className="mb-12 text-center text-lg leading-[150%] font-medium text-dark-gray max-mobile:mb-8 max-mobile:text-[14px]">
            <WordsReveal
               lineAs={'p'}
               lines={['Artists can display their masterpieces, and buyers can discover and']}
               delay={0}
               stagger={0.08}
               offset="1.3em"
               duration={1.1}
               play={isRevealed}
               instant={isInstant}
            />
         </div>
         <CtaButtons play={isRevealed} instant={isInstant} className="justify-center max-mobile:flex-col max-mobile:gap-3" />
      </section>
   )
}
