/**
 * KoridorService - Handles all koridor-related API operations
 * 
 * Clean Code Principles:
 * - Single Responsibility: Only handles koridor data fetching
 * - DRY: Reusable across multiple pages (dashboard, admin, etc.)
 * - Separation of Concerns: API logic separate from UI logic
 * - Error Handling: Centralized error handling with notifications
 * 
 * Scalability:
 * - Caching support to reduce API calls
 * - Easy to extend with new koridor operations
 * - Consistent response format
 * 
 * @version 1.0.0
 * @date 2026-04-12
 */

const KoridorService = (function() {
  'use strict';

  // Private cache to prevent redundant API calls
  let _cache = null;
  let _cacheTimestamp = null;
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  /**
   * Fetch all active koridors from API
   * @param {boolean} forceRefresh - Force refresh cache (default: false)
   * @returns {Promise<Array>} Array of koridor objects
   */
  async function getActiveKoridors(forceRefresh = false) {
    // Check cache first
    const now = Date.now();
    if (!forceRefresh && _cache && _cacheTimestamp && (now - _cacheTimestamp) < CACHE_DURATION) {
      return _cache;
    }

    try {
      const response = await fetch('api/koridor.php?status=1', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status !== 'success') {
        throw new Error(result.message || 'Failed to fetch koridor data');
      }

      // Cache the result
      _cache = result.data.data || [];
      _cacheTimestamp = now;

      return _cache;
    } catch (error) {
      console.error('KoridorService: Error fetching koridors:', error);
      throw new Error(`Gagal memuat data koridor: ${error.message}`);
    }
  }

  /**
   * Clear the koridor cache
   */
  function clearCache() {
    _cache = null;
    _cacheTimestamp = null;
  }

  /**
   * Format koridor display text
   * @param {Object} koridor - Koridor object from API
   * @returns {string} Formatted display text
   */
  function formatKoridorText(koridor) {
    return `${koridor.nama_koridor} (${koridor.rute})`;
  }

  /**
   * Populate a select element with koridor options
   * @param {string} selectId - ID of the select element
   * @param {Object} options - Configuration options
   * @param {string} options.placeholder - Placeholder text (default: "-- Pilih Koridor --")
   * @param {string} options.emptyValue - Value for placeholder option (default: "")
   * @param {boolean} options.includeInactive - Include inactive koridors (default: false)
   * @param {Function} options.onChange - onChange callback
   * @returns {Promise<void>}
   */
  async function populateSelect(selectId, options = {}) {
    const {
      placeholder = '-- Pilih Koridor --',
      emptyValue = '',
      includeInactive = false,
      onChange = null,
    } = options;

    const selectElement = document.getElementById(selectId);
    if (!selectElement) {
      throw new Error(`Element with ID '${selectId}' not found`);
    }

    // Show loading state
    selectElement.disabled = true;
    const originalHtml = selectElement.innerHTML;
    selectElement.innerHTML = `<option value="${emptyValue}">Memuat koridor...</option>`;

    try {
      // Fetch data (force refresh if needed)
      const koridors = includeInactive
        ? await getActiveKoridors(true)
        : await getActiveKoridors();

      // Clear existing options
      selectElement.innerHTML = '';

      // Add placeholder option
      const placeholderOption = document.createElement('option');
      placeholderOption.value = emptyValue;
      placeholderOption.textContent = placeholder;
      placeholderOption.disabled = false;
      placeholderOption.selected = true;
      selectElement.appendChild(placeholderOption);

      // Add koridor options
      koridors.forEach(koridor => {
        const option = document.createElement('option');
        // Store id_koridor as value for database relationship
        option.value = koridor.id_koridor;
        option.textContent = formatKoridorText(koridor);
        option.dataset.idKoridor = koridor.id_koridor;
        option.dataset.namaKoridor = koridor.nama_koridor;
        option.dataset.kodeKoridor = koridor.kode_koridor;
        option.dataset.rute = koridor.rute;
        selectElement.appendChild(option);
      });

      // Attach onChange handler if provided
      if (onChange && typeof onChange === 'function') {
        selectElement.addEventListener('change', onChange);
      }

    } catch (error) {
      console.error('KoridorService: Error populating select:', error);
      selectElement.innerHTML = originalHtml;

      // Show error in select
      const errorOption = document.createElement('option');
      errorOption.value = '';
      errorOption.textContent = '❌ Gagal memuat koridor';
      errorOption.disabled = true;
      selectElement.innerHTML = '';
      selectElement.appendChild(errorOption);

      // Show notification if available
      if (typeof NotificationService !== 'undefined') {
        NotificationService.error(
          'Gagal Memuat Koridor',
          error.message,
          { duration: 6000 }
        );
      }

      throw error;
    } finally {
      selectElement.disabled = false;
    }
  }

  // Public API
  return {
    getActiveKoridors,
    clearCache,
    formatKoridorText,
    populateSelect,
  };
})();
