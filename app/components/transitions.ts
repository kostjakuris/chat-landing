import type { Transition } from 'motion/react'

// Появление без анимации: значения сразу встают в конечное состояние.
// Отдельный модуль без 'use client', потому что WordsReveal рендерится и в серверных компонентах
export const instantTransition: Transition = { duration: 0 }
