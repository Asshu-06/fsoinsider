import { useState, useEffect } from 'react'
import { X, AlertTriangle, CheckCircle, Info, AlertCircle } from 'lucide-react'

let confirmResolve = null
let modalState = null

const ConfirmModal = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [config, setConfig] = useState({
    title: '',
    message: '',
    type: 'confirm', // 'confirm', 'alert', 'danger'
    confirmText: 'OK',
    cancelText: 'Cancel',
    showCancel: true,
    icon: null
  })

  useEffect(() => {
    // Global function to show modal
    window.showConfirm = (options) => {
      return new Promise((resolve) => {
        confirmResolve = resolve
        setConfig({
          title: options.title || 'Confirm',
          message: options.message || 'Are you sure?',
          type: options.type || 'confirm',
          confirmText: options.confirmText || 'OK',
          cancelText: options.cancelText || 'Cancel',
          showCancel: options.showCancel !== false,
          icon: options.icon
        })
        setIsOpen(true)
      })
    }

    window.showAlert = (message, title = 'Alert') => {
      return new Promise((resolve) => {
        confirmResolve = resolve
        setConfig({
          title: title,
          message: message,
          type: 'alert',
          confirmText: 'OK',
          cancelText: '',
          showCancel: false,
          icon: null
        })
        setIsOpen(true)
      })
    }

    return () => {
      window.showConfirm = null
      window.showAlert = null
    }
  }, [])

  const handleConfirm = () => {
    setIsOpen(false)
    if (confirmResolve) {
      confirmResolve(true)
      confirmResolve = null
    }
  }

  const handleCancel = () => {
    setIsOpen(false)
    if (confirmResolve) {
      confirmResolve(false)
      confirmResolve = null
    }
  }

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && config.showCancel) {
      handleCancel()
    }
  }

  if (!isOpen) return null

  const getIcon = () => {
    if (config.icon) return config.icon

    switch (config.type) {
      case 'danger':
        return <AlertTriangle className="w-12 h-12 text-red-500" />
      case 'success':
        return <CheckCircle className="w-12 h-12 text-green-500" />
      case 'info':
        return <Info className="w-12 h-12 text-blue-500" />
      case 'warning':
        return <AlertCircle className="w-12 h-12 text-orange-500" />
      default:
        return <AlertCircle className="w-12 h-12 text-gray-500" />
    }
  }

  const getButtonStyles = () => {
    switch (config.type) {
      case 'danger':
        return 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
      case 'success':
        return 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
      case 'warning':
        return 'bg-orange-600 hover:bg-orange-700 focus:ring-orange-500'
      default:
        return 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
    }
  }

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn"
      onClick={handleBackdropClick}
    >
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden animate-slideUp border border-gray-700">
        {/* Header with close button */}
        <div className="relative px-6 pt-6 pb-4">
          {config.showCancel && (
            <button
              onClick={handleCancel}
              className="absolute top-4 right-4 p-1 rounded-lg hover:bg-gray-700 transition text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="px-6 pb-6 text-center">
          {/* Icon */}
          <div className="mb-4 flex justify-center">
            {getIcon()}
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-white mb-3">
            {config.title}
          </h2>

          {/* Message */}
          <p className="text-gray-300 text-base mb-6 leading-relaxed">
            {config.message}
          </p>

          {/* Buttons */}
          <div className="flex gap-3">
            {config.showCancel && (
              <button
                onClick={handleCancel}
                className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-xl transition focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-900"
              >
                {config.cancelText}
              </button>
            )}
            <button
              onClick={handleConfirm}
              className={`flex-1 px-6 py-3 text-white font-semibold rounded-xl transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 ${getButtonStyles()}`}
            >
              {config.confirmText}
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }

        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}

export default ConfirmModal
