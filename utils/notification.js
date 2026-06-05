/**
 * Notification Service
 * Clean, scalable notification system for displaying toast messages
 * @module NotificationService
 */

const NotificationService = (() => {
  'use strict';

  // Configuration
  const DEFAULT_CONFIG = {
    position: 'top-right',
    duration: 4000,
    maxToasts: 5,
    closeButton: true,
    progressBar: true,
  };

  // State
  let config = { ...DEFAULT_CONFIG };
  let toastQueue = [];
  let container = null;

  // Icon mappings
  const ICONS = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ',
  };

  /**
   * Initialize notification container
   * @private
   */
  const initContainer = () => {
    if (container) return;

    container = document.createElement('div');
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('role', 'region');
    container.setAttribute('aria-label', 'Notifications');
    document.body.appendChild(container);
  };

  /**
   * Create toast DOM element
   * @private
   * @param {Object} options - Toast configuration
   * @returns {HTMLElement}
   */
  const createToastElement = (options) => {
    const { type, title, message, duration, showClose } = options;

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-atomic', 'true');

    // Icon
    const icon = document.createElement('div');
    icon.className = 'toast__icon';
    icon.textContent = ICONS[type] || ICONS.info;

    // Content
    const content = document.createElement('div');
    content.className = 'toast__content';

    if (title) {
      const titleEl = document.createElement('div');
      titleEl.className = 'toast__title';
      titleEl.textContent = title;
      content.appendChild(titleEl);
    }

    if (message) {
      const messageEl = document.createElement('div');
      messageEl.className = 'toast__message';
      messageEl.textContent = message;
      content.appendChild(messageEl);
    }

    // Close button
    if (showClose) {
      const closeBtn = document.createElement('button');
      closeBtn.className = 'toast__close';
      closeBtn.innerHTML = '×';
      closeBtn.setAttribute('aria-label', 'Close notification');
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dismissToast(toast);
      });
      toast.appendChild(closeBtn);
    }

    toast.appendChild(icon);
    toast.appendChild(content);

    // Progress bar
    if (duration > 0) {
      const progressBar = document.createElement('div');
      progressBar.className = 'toast__progress';
      progressBar.style.animationDuration = `${duration}ms`;
      toast.appendChild(progressBar);
    }

    return toast;
  };

  /**
   * Remove toast from DOM
   * @private
   * @param {HTMLElement} toast
   */
  const dismissToast = (toast) => {
    if (!toast || toast.classList.contains('toast--hiding')) return;

    toast.classList.add('toast--hiding');
    
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
      // Remove from queue
      toastQueue = toastQueue.filter((t) => t.element !== toast);
    }, 400);
  };

  /**
   * Auto dismiss toast after duration
   * @private
   * @param {HTMLElement} toast
   * @param {number} duration
   */
  const scheduleAutoDismiss = (toast, duration) => {
    if (duration > 0) {
      setTimeout(() => dismissToast(toast), duration);
    }
  };

  /**
   * Enforce max toast limit
   * @private
   */
  const enforceLimit = () => {
    const toasts = container.querySelectorAll('.toast:not(.toast--hiding)');
    
    while (toasts.length >= config.maxToasts) {
      const oldestToast = toasts[0];
      dismissToast(oldestToast);
      toasts.splice(0, 1);
    }
  };

  /**
   * Show notification toast
   * @public
   * @param {Object} options - Toast options
   * @param {string} options.type - Toast type: 'success' | 'error' | 'warning' | 'info'
   * @param {string} options.title - Toast title
   * @param {string} options.message - Toast message
   * @param {number} [options.duration=4000] - Auto-dismiss duration in ms (0 = no auto-dismiss)
   * @param {boolean} [options.showClose=true] - Show close button
   * @returns {Object} Toast control object with dismiss method
   */
  const show = (options) => {
    initContainer();
    enforceLimit();

    const toastOptions = {
      type: options.type || 'info',
      title: options.title || '',
      message: options.message || '',
      duration: options.duration !== undefined ? options.duration : config.duration,
      showClose: options.showClose !== undefined ? options.showClose : config.closeButton,
    };

    const toastElement = createToastElement(toastOptions);
    container.appendChild(toastElement);

    // Add to queue
    const toastItem = {
      element: toastElement,
      options: toastOptions,
    };
    toastQueue.push(toastItem);

    // Auto dismiss
    scheduleAutoDismiss(toastElement, toastOptions.duration);

    // Return control object
    return {
      dismiss: () => dismissToast(toastElement),
      element: toastElement,
    };
  };

  /**
   * Dismiss all toasts
   * @public
   */
  const dismissAll = () => {
    const toasts = [...toastQueue];
    toasts.forEach((toast) => dismissToast(toast.element));
  };

  /**
   * Update configuration
   * @public
   * @param {Object} newConfig - New configuration
   */
  const configure = (newConfig) => {
    config = { ...config, ...newConfig };
  };

  /**
   * Get current configuration
   * @public
   * @returns {Object}
   */
  const getConfig = () => ({ ...config });

  // Public API
  return {
    show,
    dismissAll,
    configure,
    getConfig,
    
    // Convenience methods
    success: (title, message, options = {}) =>
      show({ type: 'success', title, message, ...options }),
    error: (title, message, options = {}) =>
      show({ type: 'error', title, message, ...options }),
    warning: (title, message, options = {}) =>
      show({ type: 'warning', title, message, ...options }),
    info: (title, message, options = {}) =>
      show({ type: 'info', title, message, ...options }),
  };
})();

// Export for use in other files (if using modules)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = NotificationService;
}
