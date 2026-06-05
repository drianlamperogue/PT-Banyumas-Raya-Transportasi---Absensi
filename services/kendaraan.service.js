/**
 * KendaraanService - Handles all kendaraan-related API operations
 *
 * Clean Code Principles:
 * - Single Responsibility: Only handles kendaraan data fetching
 * - DRY: Reusable across multiple pages
 * - Separation of Concerns: API logic separate from UI logic
 * - Error Handling: Centralized error handling with notifications
 *
 * Scalability:
 * - Caching support to reduce API calls
 * - Pagination support
 * - Filtering support
 * - Easy to extend with new kendaraan operations
 *
 * @version 1.0.0
 * @date 2026-04-14
 */

const KendaraanService = (function() {
  'use strict';

  // Private cache to prevent redundant API calls
  let _cache = null;
  let _cacheTimestamp = null;
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  const API_BASE = 'api/kendaraan.php';

  /**
   * Fetch kendaraan data from API
   * @param {Object} params - Query parameters
   * @param {string} params.search - Search term
   * @param {string} params.kor_kendaraan - Filter by koridor code/name
   * @param {number} params.koridor_id - Filter by koridor ID (if available)
   * @param {number} params.status_aktif - Filter by active status (0 or 1)
   * @param {number} params.page - Page number
   * @param {number} params.per_page - Items per page
   * @param {boolean} forceRefresh - Force refresh cache (default: false)
   * @returns {Promise<Object>} Kendaraan data with pagination
   */
  async function getKendaraan(params = {}, forceRefresh = false) {
    const {
      search = '',
      kor_kendaraan = '',
      koridor_id = '',
      status_aktif = '',
      page = 1,
      per_page = 50,
    } = params;

    // Build query string
    const queryParams = new URLSearchParams();
    if (search) queryParams.set('search', search);
    if (kor_kendaraan) queryParams.set('kor_kendaraan', kor_kendaraan);
    if (koridor_id) queryParams.set('koridor_id', koridor_id);
    if (status_aktif !== '') queryParams.set('status_aktif', status_aktif);
    queryParams.set('page', page);
    queryParams.set('per_page', per_page);

    const cacheKey = queryParams.toString();
    const now = Date.now();

    // Check cache first
    if (!forceRefresh && _cache && _cacheTimestamp && 
        _cache.key === cacheKey && 
        (now - _cacheTimestamp) < CACHE_DURATION) {
      return _cache.data;
    }

    try {
      const response = await fetch(`${API_BASE}?${queryParams}`, {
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
        throw new Error(result.message || 'Failed to fetch kendaraan data');
      }

      // Cache the result
      _cache = {
        key: cacheKey,
        data: result.data,
      };
      _cacheTimestamp = now;

      return result.data;
    } catch (error) {
      console.error('KendaraanService: Error fetching kendaraan:', error);
      throw new Error(`Gagal memuat data kendaraan: ${error.message}`);
    }
  }

  /**
   * Get all kendaraan (load all pages)
   * @param {Object} params - Query parameters (without pagination)
   * @param {boolean} forceRefresh - Force refresh cache
   * @returns {Promise<Array>} Array of all kendaraan
   */
  async function getAllKendaraan(params = {}, forceRefresh = false) {
    const allData = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const result = await getKendaraan({
        ...params,
        page,
        per_page: 100,
      }, forceRefresh || page === 1);

      allData.push(...result.data);
      
      if (result.data.length < 100 || page >= result.pagination.total_pages) {
        hasMore = false;
      } else {
        page++;
      }
    }

    return allData;
  }

  /**
   * Clear the kendaraan cache
   */
  function clearCache() {
    _cache = null;
    _cacheTimestamp = null;
  }

  /**
   * Format kendaraan display text
   * @param {Object} kendaraan - Kendaraan object from API
   * @returns {string} Formatted display text
   */
  function normalizeLambung(lambung = '') {
    if (!lambung || typeof lambung !== 'string') return '';
    const openParenIndex = lambung.indexOf('(');
    return openParenIndex > -1 ? lambung.slice(0, openParenIndex).trim() : lambung.trim();
  }

  function formatKendaraanText(kendaraan) {
    // Support both schemas
    // New schema: nomor_polisi, nama_kendaraan
    // Old schema: lambung
    if (kendaraan.nomor_polisi && kendaraan.nama_kendaraan) {
      return `${kendaraan.nomor_polisi} - ${kendaraan.nama_kendaraan}`;
    } else if (kendaraan.lambung) {
      return normalizeLambung(kendaraan.lambung);
    }
    return '';
  }

  /**
   * Get status badge HTML
   * @param {number} statusAktif - Active status (0 or 1)
   * @returns {string} HTML string for status badge
   */
  function getStatusBadge(statusAktif) {
    if (statusAktif === 1) {
      return '<span class="badge badge-success">Aktif</span>';
    }
    return '<span class="badge badge-danger">Nonaktif</span>';
  }

  /**
   * Format kapasitas display
   * @param {number} kapasitas - Kapasitas number
   * @returns {string} Formatted kapasitas
   */
  function formatKapasitas(kapasitas) {
    if (!kapasitas) return '-';
    return `${kapasitas} orang`;
  }

  /**
   * Format tahun display
   * @param {number} tahun - Tahun number
   * @returns {string} Formatted tahun
   */
  function formatTahun(tahun) {
    if (!tahun) return '-';
    return tahun.toString();
  }

  // Public API
  return {
    getKendaraan,
    getAllKendaraan,
    clearCache,
    formatKendaraanText,
    normalizeLambung,
    getStatusBadge,
    formatKapasitas,
    formatTahun,
  };
})();
