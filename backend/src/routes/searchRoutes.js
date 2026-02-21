const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const authMiddleware = require('../middleware/authMiddleware');

// Public search endpoints
router.get('/', searchController.search);
router.get('/autocomplete', searchController.autocomplete);
router.get('/facets', searchController.getFacets);
router.get('/popular', searchController.getPopularSearches);

// Authenticated user endpoints
router.use(authMiddleware);

router.get('/history', searchController.getSearchHistory);
router.delete('/history', searchController.clearSearchHistory);
router.get('/suggestions', searchController.getSuggestions);
router.post('/track-click', searchController.trackClick);

// Saved searches
router.get('/saved', searchController.getSavedSearches);
router.post('/saved', searchController.saveSearch);
router.delete('/saved/:id', searchController.deleteSavedSearch);

// Admin endpoints
router.post('/index', searchController.indexEntity);
router.post('/remove', searchController.removeFromIndex);
router.get('/analytics', searchController.getSearchAnalytics);

// Synonym management
router.get('/synonyms', searchController.getSynonyms);
router.post('/synonyms', searchController.createSynonym);
router.put('/synonyms/:id', searchController.updateSynonym);
router.delete('/synonyms/:id', searchController.deleteSynonym);

module.exports = router;
