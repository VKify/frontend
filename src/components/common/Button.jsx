import { forwardRef } from 'react'
import { Link } from 'react-router-dom'

// Shared surface and size contract also used by the split install CTA.
export const primaryActionSurface = 'site-primary-action'
export const actionSizeClasses = {
  sm: 'min-h-11 xl:min-h-9 px-4 py-1.5 text-sm',
  md: 'min-h-11 px-5 py-2 text-base',
  lg: 'min-h-[52px] px-7 py-3 text-base',
}
const variants = {
  primary: primaryActionSurface + ' shadow-lg shadow-blue-500/25',
  secondary: 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700',
  ghost: 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white',
  danger: 'bg-red-600 hover:bg-red-700 text-white',
  outline: 'site-outline-action border-2',
}
const Button = forwardRef(({
  as = 'button', to, href, variant = 'primary', size = 'md',
  className = '', children, disabled = false, onClick, ...props
}, ref) => {
  const baseClasses = [
    'site-focus inline-flex min-w-0 max-w-full items-center justify-center whitespace-normal text-center font-semibold rounded-xl transition-colors duration-150 active:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed',
    variants[variant], actionSizeClasses[size], className,
    disabled && 'aria-disabled:opacity-50 aria-disabled:cursor-not-allowed',
  ].filter(Boolean).join(' ')
  const handleClick = event => {
    if (disabled) { event.preventDefault(); return }
    onClick?.(event)
  }
  if (to) return <Link ref={ref} to={to} {...props} className={baseClasses} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : props.tabIndex} onClick={handleClick}>{children}</Link>
  if (href) return <a ref={ref} href={href} {...props} className={baseClasses} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : props.tabIndex} onClick={handleClick}>{children}</a>
  return <button ref={ref} type="button" {...props} className={baseClasses} disabled={disabled} onClick={handleClick}>{children}</button>
})
Button.displayName = 'Button'
export default Button
