// Шеврон для кнопок «назад/вперёд» в слайдерах
export default function ArrowIcon({ direction }: { direction: 'prev' | 'next' }) {
   return (
      <svg aria-hidden viewBox="0 0 16 16" className={`size-4 ${direction === 'prev' ? 'rotate-180' : ''}`} fill="none">
         <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
   )
}
