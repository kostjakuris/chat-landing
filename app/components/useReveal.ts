'use client'

import { type RefObject, useEffect, useState } from 'react'
import { inView } from 'motion/react'

// ---------- Направление скролла ----------

// Одно на всю страницу: блоки читают его в момент, когда попали в экран.
// До первого скролла считаем, что скроллят вниз: блоки, видимые при загрузке (и после восстановления скролла,
// которое всегда прыгает вниз от верха страницы), анимируются как обычно
let lastScrollY = 0
let isScrollingUp = false
let isTracking = false

function trackScrollDirection() {
   if (isTracking) return
   isTracking = true
   lastScrollY = window.scrollY
   window.addEventListener(
      'scroll',
      () => {
         const scrollY = window.scrollY
         if (scrollY !== lastScrollY) isScrollingUp = scrollY < lastScrollY
         lastScrollY = scrollY
      },
      { passive: true }
   )
}

// ---------- Хук ----------

type RevealOptions = Pick<NonNullable<Parameters<typeof inView>[2]>, 'amount' | 'margin'>

export type Reveal = {
   // Блок попал в экран (один раз, дальше не меняется)
   isInView: boolean
   // Блок попал в экран при скролле вверх — пришёл сверху: анимацию не проигрываем, сразу конечное состояние.
   // Так бывает, если страница открылась ниже блока (перезагрузка, якорь) или его проскочили быстрым скроллом
   isInstant: boolean
}

// Замена useInView({ once: true }) для анимаций появления: анимация играет, только когда блок пришёл снизу (скролл вниз)
export function useReveal(ref: RefObject<Element | null>, { amount, margin }: RevealOptions = {}): Reveal {
   const [reveal, setReveal] = useState<Reveal>({ isInView: false, isInstant: false })

   useEffect(() => {
      trackScrollDirection()
      const element = ref.current
      if (!element) return
      // Колбэк без возвращаемой функции — inView сам перестаёт следить за элементом после первого попадания.
      // Повторный запуск эффекта (Strict Mode) не перезаписывает уже принятое решение
      return inView(element, () => setReveal((current) => (current.isInView ? current : { isInView: true, isInstant: isScrollingUp })), {
         amount,
         margin,
      })
   }, [ref, amount, margin])

   return reveal
}
