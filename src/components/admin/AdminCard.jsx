import React from 'react'

/**
 * Reusable Admin Card Component
 * Provides consistent navy/gold/teal themed card styling
 */
const AdminCard = ({ 
  children, 
  className = '',
  hover = false,
  padding = 'default' // 'default', 'compact', 'none'
}) => {
  const paddingClasses = {
    default: 'p-4 md:p-6',
    compact: 'p-3 md:p-4',
    none: ''
  }

  return (
    <div 
      className={`
        bg-white rounded-xl border border-[#E2E8F0] shadow-sm
        ${hover ? 'hover:shadow-md hover:-translate-y-0.5 transition-all duration-200' : ''}
        ${paddingClasses[padding]}
        ${className}
      `}
    >
      {children}
    </div>
  )
}

export default AdminCard
