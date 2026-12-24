import type { Transition } from 'motion/react'

// Появление без анимации: значения сразу встают в конечное состояние.
// Отдельный модуль без 'use client', потому что WordsReveal рендерится и в серверных компонентах
export const instantTransition: Transition = { duration: 0 }

// «Выскакивание» мелких элементов (бейджи, кнопки, иконки): пружина с заметным перелётом,
// opacity отдельно и быстро, чтобы элемент не просвечивал во время отскока
export const popTransition = (delay = 0): Transition => ({
   type: 'spring',
   visualDuration: 0.45,
   bounce: 0.45,
   delay,
   opacity: { duration: 0.2, ease: 'easeOut', delay },
})
