import React, { useEffect } from 'react'
import { X } from 'lucide-react'

/**
 * Responsive Modal Component
 * Full screen on mobile, centered dialog on desktop
 */
const ResponsiveModal = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'default', // 'sm', 'default', 'lg', 'xl', 'full'
  fullScreenOnMobile = true
}) => {
  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  // Handle ESC key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const sizeClasses = {
    sm: 'max-w-md',
    default: 'max-w-2xl',
    lg: 'max-w-4xl',
    xl: 'max-w-6xl',
    full: 'max-w-7xl'
  }

  const mobileClass = fullScreenOnMobile 
    ? 'md:max-h-[90vh] h-full md:h-auto md:rounded-xl' 
    : 'max-h-[90vh] rounded-xl'

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-0 md:p-4">
          {/* Modal Content */}
          <div
            className={`
              relative w-full bg-white shadow-xl
              ${sizeClasses[size]}
              ${mobileClass}
              flex flex-col
            `}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 md:p-6 border-b border-[#E2E8F0] flex-shrink-0">
              <h2 className="text-xl md:text-2xl font-bold text-[#062C45] font-['Merriweather']">
                {title}
              </h2>
              <button
                onClick={onClose}
                className="p-2 hover:bg-[#F8FAFC] rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div className="flex-shrink-0 p-4 md:p-6 border-t border-[#E2E8F0] bg-[#F8FAFC]">
                {footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ResponsiveModal
