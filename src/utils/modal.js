/**
 * Custom Modal Utilities
 * Replace browser's native alert() and confirm() with styled modals
 */

/**
 * Show a confirmation dialog
 * @param {string} message - The message to display
 * @param {string} title - Optional title (default: 'Confirm')
 * @param {object} options - Additional options
 * @returns {Promise<boolean>} - true if confirmed, false if cancelled
 */
export const confirmDialog = async (message, title = 'Confirm', options = {}) => {
  if (typeof window.showConfirm === 'function') {
    return await window.showConfirm({
      message,
      title,
      type: options.type || 'confirm',
      confirmText: options.confirmText || 'OK',
      cancelText: options.cancelText || 'Cancel',
      showCancel: options.showCancel !== false,
      icon: options.icon
    })
  }
  // Fallback to native confirm
  return window.confirm(message)
}

/**
 * Show an alert dialog
 * @param {string} message - The message to display
 * @param {string} title - Optional title (default: 'Alert')
 * @returns {Promise<void>}
 */
export const alertDialog = async (message, title = 'Alert') => {
  if (typeof window.showAlert === 'function') {
    return await window.showAlert(message, title)
  }
  // Fallback to native alert
  window.alert(message)
}

/**
 * Show a danger/delete confirmation dialog
 * @param {string} message - The message to display
 * @param {string} title - Optional title (default: 'Warning')
 * @returns {Promise<boolean>}
 */
export const confirmDelete = async (message, title = 'Delete Confirmation') => {
  return await confirmDialog(message, title, {
    type: 'danger',
    confirmText: 'Delete',
    cancelText: 'Cancel'
  })
}

/**
 * Show a success confirmation dialog
 * @param {string} message - The message to display
 * @param {string} title - Optional title (default: 'Success')
 * @returns {Promise<void>}
 */
export const alertSuccess = async (message, title = 'Success') => {
  if (typeof window.showConfirm === 'function') {
    return await window.showConfirm({
      message,
      title,
      type: 'success',
      confirmText: 'OK',
      showCancel: false
    })
  }
  window.alert(message)
}

/**
 * Show a warning dialog
 * @param {string} message - The message to display  
 * @param {string} title - Optional title (default: 'Warning')
 * @returns {Promise<boolean>}
 */
export const confirmWarning = async (message, title = 'Warning') => {
  return await confirmDialog(message, title, {
    type: 'warning',
    confirmText: 'Proceed',
    cancelText: 'Cancel'
  })
}
