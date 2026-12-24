// Хореография падающих и катящихся иконок. Без React — модуль можно прогнать отдельно и проверить, что круги не пересекаются.
//
// Все координаты — в диаметрах иконки (D). x — центр от левого края блока, y — центр от нижнего края.
// Иконка на «полу» имеет y = 0.5. Размеры блока резиновые: ширину (тоже в диаметрах) передают в iconMoves,
// правый край — x = ширина - 0.5; высоту — в choreograph, от неё считается старт падения

export type Ease = 'linear' | 'easeIn' | 'easeOut' | [number, number, number, number]

export type Track = { values: number[]; times: number[]; ease: Ease[]; duration: number }

export type Choreography = { x: Track; y: Track; rotate: Track }

type Point = { at: number; v: number; ease?: Ease }

export type IconMove = {
   // Где иконка лежит после падения
   pile: [number, number]
   // Где она останавливается после качения (по умолчанию — там же, где упала)
   final?: [number, number]
   // Когда начинает падать, с
   fallAt: number
   // Наклон в момент появления, градусы — к приземлению выравнивается
   spin: number
   // Качение: старт (от начала качения) и длительность, с
   roll?: { at: number; duration: number }
   // Отскок вместо обычного приземления: от кучи дугой вправо на пол в точку x, на height выше места касания,
   // за duration с. Дальше катится до final по инерции — длительность подбирается под скорость отскока
   hop?: { x: number; height: number; duration: number }
}

// Диаметр иконки, px
export const ICON_SIZE = 104
const FALL_DURATION = 0.7
const BOUNCE_HEIGHT = 0.14
const BOUNCE_UP = 0.13
const BOUNCE_DOWN = 0.15
// Во сколько раз растянуть длительность качения из ICON_MOVES: больше — медленнее
const ROLL_TIME_SCALE = 2.6
// Когда верхняя иконка скатывается с соседей на пол, с от начала её качения.
// Скатывается сразу, пока ещё быстро едет вбок, — иначе зависла бы в воздухе или провалилась в соседа
const SLIDE_DOWN: [number, number] = [0, 0.6]

// Инерция: иконка сразу едет быстро (скорость досталась от падения), дальше только тормозит до полной остановки
const ROLL_EASE = [0.2, 0.6, 0.35, 1] satisfies Ease
// Во сколько раз начальная скорость качения выше средней — наклон кривой в нуле
const ROLL_START_SPEED = ROLL_EASE[1] / ROLL_EASE[0]
// Доля отскока, на которую приходится верхняя точка дуги: подъём короче спуска, спуск ниже
const HOP_APEX = 0.4
// Без проскальзывания: путь d диаметров = d / π оборотов
const DEG_PER_D = 360 / Math.PI

function toTrack(points: Point[]): Track {
   const duration = points[points.length - 1].at
   return {
      values: points.map((point) => point.v),
      times: points.map((point) => (duration ? point.at / duration : 0)),
      ease: points.slice(1).map((point) => point.ease ?? 'linear'),
      duration,
   }
}

// height — высота блока в диаметрах: падение начинается сразу над верхним краем
export function choreograph(moves: IconMove[], height: number): Choreography[] {
   const dropHeight = height + 1
   // Катиться начинают, как только коснулась пола последняя упавшая иконка
   const rollStart = Math.max(...moves.map((move) => move.fallAt + FALL_DURATION))

   return moves.map((move) => {
      const [pileX, pileY] = move.pile
      const [finalX, finalY] = move.final ?? move.pile
      const landAt = move.fallAt + FALL_DURATION
      const settledAt = landAt + BOUNCE_UP + BOUNCE_DOWN

      const x: Point[] = [{ at: 0, v: pileX }]
      const y: Point[] = [
         { at: 0, v: pileY + dropHeight },
         { at: move.fallAt, v: pileY + dropHeight },
         { at: landAt, v: pileY, ease: 'easeIn' },
      ]
      const rotate: Point[] = [
         { at: 0, v: move.spin },
         { at: move.fallAt, v: move.spin },
         { at: landAt, v: 0, ease: 'easeOut' },
      ]
      // Поворот без проскальзывания считаем от места приземления
      const turn = (toX: number) => (toX - pileX) * DEG_PER_D

      if (move.hop) {
         const { hop } = move
         const hopEnd = landAt + hop.duration
         x.push({ at: hopEnd, v: hop.x })
         y.push({ at: landAt + hop.duration * HOP_APEX, v: pileY + hop.height, ease: 'easeOut' }, { at: hopEnd, v: 0.5, ease: 'easeIn' })
         rotate.push({ at: hopEnd, v: turn(hop.x) })

         // Качение подхватывает горизонтальную скорость отскока без рывка
         const hopSpeed = (hop.x - pileX) / hop.duration
         const rollEnd = hopEnd + (ROLL_START_SPEED * (finalX - hop.x)) / hopSpeed
         x.push({ at: rollEnd, v: finalX, ease: ROLL_EASE })
         rotate.push({ at: rollEnd, v: turn(finalX), ease: ROLL_EASE })
      } else {
         y.push({ at: landAt + BOUNCE_UP, v: pileY + BOUNCE_HEIGHT, ease: 'easeOut' }, { at: settledAt, v: pileY, ease: 'easeIn' })
      }

      if (move.roll) {
         const start = rollStart + move.roll.at
         const duration = move.roll.duration * ROLL_TIME_SCALE
         const end = start + duration
         x.push({ at: start, v: pileX }, { at: end, v: finalX, ease: ROLL_EASE })
         rotate.push({ at: start, v: 0 }, { at: end, v: turn(finalX), ease: ROLL_EASE })
         if (finalY !== pileY) {
            y.push({ at: start + SLIDE_DOWN[0], v: pileY }, { at: start + SLIDE_DOWN[1], v: finalY, ease: 'easeIn' })
         }
      }

      return { x: toTrack(x), y: toTrack(y), rotate: toTrack(rotate) }
   })
}

// ---------- Раскладка ----------

// Порядок совпадает с ICONS в InspiredBy.tsx. width — ширина блока в диаметрах: от неё считаются места у правого края и середина.
// В узком блоке иконки не налезают друг на друга, а встают вплотную и уходят за правый край (он обрезан)
export function iconMoves(width: number): IconMove[] {
   const rightEdge = width - 0.5
   const toRight = (x: number, min: number): [number, number] => [Math.max(x, min), 0.5]

   return [
      // Нижний ряд кучи (птица — последняя в нём, в конце списка)
      { pile: [0.52, 0.5], fallAt: 0, spin: -30 },
      { pile: [2.0, 0.5], final: [2.32, 0.5], fallAt: 0.1, spin: 25, roll: { at: 1.95, duration: 0.7 } },
      { pile: [3.52, 0.5], final: [4.56, 0.5], fallAt: 0.2, spin: -20, roll: { at: 1.3, duration: 1 } },
      { pile: [4.92, 0.5], final: toRight(rightEdge - 2, 7.25), fallAt: 0.3, spin: 35, roll: { at: 0.8, duration: 1.75 } },
      // Три круга падают последними на шар, сразу отскакивают через птицу и катятся к правому краю
      { pile: [5.2, 1.46], final: toRight(rightEdge, 9.35), fallAt: 0.9, spin: -40, hop: { x: 7.4, height: 0.8, duration: 0.55 } },
      // Верхний ряд: каждая лежит между двумя нижними
      { pile: [1.26, 1.17], final: [1.42, 0.94], fallAt: 0.55, spin: 40, roll: { at: 2.1, duration: 0.6 } },
      { pile: [2.76, 1.15], final: [3.34, 0.5], fallAt: 0.65, spin: -35, roll: { at: 1.4, duration: 0.9 } },
      { pile: [4.22, 1.23], final: toRight(width / 2 + 0.1, 5.95), fallAt: 0.75, spin: 30, roll: { at: 1.05, duration: 1.4 } },
      { pile: [6.26, 0.5], final: toRight(rightEdge - 1, 8.3), fallAt: 0.4, spin: -25, roll: { at: 0.6, duration: 1.8 } },
   ]
}
