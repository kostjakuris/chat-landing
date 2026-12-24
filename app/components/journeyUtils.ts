import { useEffect, useEffectEvent } from 'react'

// Общие утилиты для связок «веер-источник → блок-приёмник» (CardsJourney и FanMorph)

// Смещение в px
export type Offset = { x: number; y: number }

// Нормализует value в диапазон 0..1 между start и end (с ограничением по краям).
// Если диапазон вырожден (end <= start), работает как ступенька.
export const progress = (value: number, start: number, end: number) =>
   end <= start ? Number(value >= end) : Math.min(1, Math.max(0, (value - start) / (end - start)))

// Элемент целиком выше экрана — страница открылась ниже него (восстановление скролла)
export const isAboveViewport = (element: Element | null) => element !== null && element.getBoundingClientRect().bottom <= 0

// Пауза после монтирования (в мс). За это время браузер успевает восстановить скролл,
// и в конце паузы видно, открылась ли страница ниже веера-источника
const SCROLL_RESTORE_DELAY = 400

// Вызывает callback один раз, когда браузер уже восстановил скролл
export function useAfterScrollRestore(callback: () => void) {
   const onRestored = useEffectEvent(callback)
   useEffect(() => {
      const timer = window.setTimeout(() => onRestored(), SCROLL_RESTORE_DELAY)
      return () => window.clearTimeout(timer)
   }, [])
}

// Вызывает measure сразу и при любом изменении раскладки: ресайз страницы и окна, загрузка шрифтов
export function useRelayout(measure: () => void) {
   const onRelayout = useEffectEvent(measure)
   useEffect(() => {
      let isActive = true
      const handle = () => {
         if (isActive) onRelayout()
      }
      handle()
      const observer = new ResizeObserver(handle)
      observer.observe(document.body)
      window.addEventListener('resize', handle)
      document.fonts.ready.then(handle)
      return () => {
         isActive = false
         observer.disconnect()
         window.removeEventListener('resize', handle)
      }
   }, [])
}
