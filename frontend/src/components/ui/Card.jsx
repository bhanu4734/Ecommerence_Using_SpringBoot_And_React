import { motion } from 'framer-motion'

export default function Card({ children, hover = false, className = '', onClick, ...props }) {
  const Comp = hover ? motion.div : 'div'
  const hoverProps = hover ? { whileHover: { y: -3, transition: { duration: 0.2 } } } : {}

  return (
    <Comp
      onClick={onClick}
      className={`bg-white rounded-2xl border border-stone-200/80 shadow-glass transition-shadow duration-200
        ${hover ? 'cursor-pointer hover:shadow-glass-lg' : ''}
        ${className}`}
      {...hoverProps}
      {...props}
    >
      {children}
    </Comp>
  )
}
