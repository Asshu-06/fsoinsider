import React from 'react'

/**
 * Reusable Admin Button Component
 * Navy/Gold/Teal themed button with variants
 */
const AdminButton = ({ 
  children,
  onClick,
  variant = 'primary', // 'primary', 'secondary', 'danger', 'outline', 'ghost'
  size = 'default', // 'sm', 'default', 'lg'
  fullWidth = false,
  icon: Icon,
  iconPosition = 'left', // 'left', 'right'
  disabled = false,
  type = 'button',
  className = ''
}) => {
  const baseClasses = "inline-flex items-center justify-center gap-2 rounded-lg font-medium font-['DM_Sans'] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
  
  const variantClasses = {
    primary: 'bg-[#6246EA] text-white hover:bg-[#5235D8] shadow-sm hover:shadow',
    secondary: 'bg-[#FDE047] text-[#1E293B] hover:bg-[#FACC15] shadow-sm hover:shadow',
    danger: 'bg-red-500 text-white hover:bg-red-600 shadow-sm hover:shadow',
    outline: 'bg-transparent text-[#6246EA] border-2 border-[#6246EA] hover:bg-[#6246EA] hover:text-white',
    ghost: 'bg-transparent text-[#1E293B] hover:bg-[#F8FAFC]'
  }

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    default: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base'
  }

  const widthClass = fullWidth ? 'w-full' : ''

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
        ${baseClasses}
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${widthClass}
        ${className}
      `}
    >
      {Icon && iconPosition === 'left' && <Icon className="w-4 h-4" />}
      {children}
      {Icon && iconPosition === 'right' && <Icon className="w-4 h-4" />}
    </button>
  )
}

export default AdminButton
