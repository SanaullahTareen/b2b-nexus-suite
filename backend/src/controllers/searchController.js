const searchService = require('../utils/searchService');
const { SearchHistory, SavedSearch, SearchSynonym } = require('../models/Search');

// Main search endpoint
exports.search = async (req, res) => {
    try {
        const {
            q: query,
            type: entityType = 'product',
            category,
            brand,
            vendor,
            tags,
            minPrice,
            maxPrice,
            minRating,
            startDate,
            endDate,
            location,
            radius,
            page = 1,
            limit = 20,
            sort = 'relevance'
        } = req.query;

        // Build filters
        const filters = {};
        if (category) filters.category = category;
        if (brand) filters.brand = brand;
        if (vendor) filters.vendor = vendor;
        if (tags) filters.tags = Array.isArray(tags) ? tags : [tags];
        if (minPrice) filters.minPrice = minPrice;
        if (maxPrice) filters.maxPrice = maxPrice;
        if (minRating) filters.minRating = minRating;
        if (startDate) filters.startDate = startDate;
        if (endDate) filters.endDate = endDate;
        if (location && radius) {
            filters.location = {
                lat: parseFloat(location.split(',')[0]),
                lng: parseFloat(location.split(',')[1])
            };
            filters.radius = parseFloat(radius);
        }

        const results = await searchService.search({
            query,
            entityType,
            filters,
            page: parseInt(page),
            limit: parseInt(limit),
            sortBy: sort,
            userId: req.user?.userId,
            sessionId: req.sessionID || req.headers['x-session-id']
        });

        res.json(results);
    } catch (error) {
        res.status(500).json({ message: 'Search failed', error: error.message });
    }
};

// Autocomplete endpoint
exports.autocomplete = async (req, res) => {
    try {
        const { q: query, type: entityType = 'product', limit = 10 } = req.query;

        if (!query || query.length < 2) {
            return res.json([]);
        }

        const suggestions = await searchService.autocomplete(query, entityType, parseInt(limit));
        res.json(suggestions);
    } catch (error) {
        res.status(500).json({ message: 'Autocomplete failed', error: error.message });
    }
};

// Get facets for filtering
exports.getFacets = async (req, res) => {
    try {
        const { type: entityType = 'product' } = req.query;
        const facets = await searchService.getFacets(entityType);
        res.json(facets);
    } catch (error) {
        res.status(500).json({ message: 'Failed to get facets', error: error.message });
    }
};

// Get search history
exports.getSearchHistory = async (req, res) => {
    try {
        const { limit = 20 } = req.query;

        const history = await SearchHistory.find({ user: req.user.userId })
            .sort('-createdAt')
            .limit(parseInt(limit))
            .select('query filters resultsCount hadResults createdAt');

        res.json(history);
    } catch (error) {
        res.status(500).json({ message: 'Failed to get search history', error: error.message });
    }
};

// Clear search history
exports.clearSearchHistory = async (req, res) => {
    try {
        await SearchHistory.deleteMany({ user: req.user.userId });
        res.json({ message: 'Search history cleared' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to clear search history', error: error.message });
    }
};

// Get popular searches
exports.getPopularSearches = async (req, res) => {
    try {
        const { limit = 10 } = req.query;
        const popular = await searchService.getPopularSearches(parseInt(limit));
        res.json(popular);
    } catch (error) {
        res.status(500).json({ message: 'Failed to get popular searches', error: error.message });
    }
};

// Get search suggestions
exports.getSuggestions = async (req, res) => {
    try {
        const { limit = 5 } = req.query;
        const suggestions = await searchService.getSuggestions(req.user.userId, parseInt(limit));
        res.json(suggestions);
    } catch (error) {
        res.status(500).json({ message: 'Failed to get suggestions', error: error.message });
    }
};

// Save search
exports.saveSearch = async (req, res) => {
    try {
        const { name, query, filters, entityType, alertEnabled, alertFrequency } = req.body;

        const savedSearch = new SavedSearch({
            user: req.user.userId,
            name,
            query,
            filters,
            entityType,
            alertEnabled,
            alertFrequency
        });

        await savedSearch.save();
        res.status(201).json(savedSearch);
    } catch (error) {
        res.status(400).json({ message: 'Failed to save search', error: error.message });
    }
};

// Get saved searches
exports.getSavedSearches = async (req, res) => {
    try {
        const savedSearches = await SavedSearch.find({ user: req.user.userId })
            .sort('-createdAt');

        res.json(savedSearches);
    } catch (error) {
        res.status(500).json({ message: 'Failed to get saved searches', error: error.message });
    }
};

// Delete saved search
exports.deleteSavedSearch = async (req, res) => {
    try {
        const savedSearch = await SavedSearch.findOneAndDelete({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!savedSearch) {
            return res.status(404).json({ message: 'Saved search not found' });
        }

        res.json({ message: 'Saved search deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to delete saved search', error: error.message });
    }
};

// Track click (for analytics)
exports.trackClick = async (req, res) => {
    try {
        const { query, entityType, entityId, position } = req.body;

        await SearchHistory.findOneAndUpdate(
            {
                user: req.user?.userId,
                query,
                createdAt: { $gte: new Date(Date.now() - 3600000) } // Last hour
            },
            {
                $push: {
                    clickedResults: {
                        entityType,
                        entityId,
                        position,
                        clickedAt: new Date()
                    }
                },
                convertedToAction: true
            },
            { sort: { createdAt: -1 } }
        );

        res.json({ message: 'Click tracked' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to track click', error: error.message });
    }
};

// Index entity (admin)
exports.indexEntity = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin only' });
        }

        const { entityType, entityId, data } = req.body;

        await searchService.indexEntity(entityType, entityId, data);
        res.json({ message: 'Entity indexed successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to index entity', error: error.message });
    }
};

// Remove from index (admin)
exports.removeFromIndex = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin only' });
        }

        const { entityType, entityId } = req.body;

        await searchService.removeFromIndex(entityType, entityId);
        res.json({ message: 'Entity removed from index' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to remove from index', error: error.message });
    }
};

// Synonym management (admin)
exports.createSynonym = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin only' });
        }

        const synonym = new SearchSynonym(req.body);
        await synonym.save();
        res.status(201).json(synonym);
    } catch (error) {
        res.status(400).json({ message: 'Failed to create synonym', error: error.message });
    }
};

exports.getSynonyms = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin only' });
        }

        const synonyms = await SearchSynonym.find().sort('term');
        res.json(synonyms);
    } catch (error) {
        res.status(500).json({ message: 'Failed to get synonyms', error: error.message });
    }
};

exports.updateSynonym = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin only' });
        }

        const synonym = await SearchSynonym.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!synonym) {
            return res.status(404).json({ message: 'Synonym not found' });
        }

        res.json(synonym);
    } catch (error) {
        res.status(400).json({ message: 'Failed to update synonym', error: error.message });
    }
};

exports.deleteSynonym = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin only' });
        }

        const synonym = await SearchSynonym.findByIdAndDelete(req.params.id);

        if (!synonym) {
            return res.status(404).json({ message: 'Synonym not found' });
        }

        res.json({ message: 'Synonym deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to delete synonym', error: error.message });
    }
};

// Search analytics (admin)
exports.getSearchAnalytics = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin only' });
        }

        const { startDate, endDate } = req.query;
        const dateFilter = {};
        if (startDate) dateFilter.$gte = new Date(startDate);
        if (endDate) dateFilter.$lte = new Date(endDate);

        const [
            totalSearches,
            uniqueQueries,
            zeroResultSearches,
            topSearches,
            topClickedResults
        ] = await Promise.all([
            SearchHistory.countDocuments(dateFilter.createdAt ? { createdAt: dateFilter } : {}),
            SearchHistory.distinct('query', dateFilter.createdAt ? { createdAt: dateFilter } : {}).then(r => r.length),
            SearchHistory.countDocuments({
                ...(dateFilter.createdAt ? { createdAt: dateFilter } : {}),
                hadResults: false
            }),
            SearchHistory.aggregate([
                ...(dateFilter.createdAt ? [{ $match: { createdAt: dateFilter } }] : []),
                { $group: { _id: '$query', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 }
            ]),
            SearchHistory.aggregate([
                ...(dateFilter.createdAt ? [{ $match: { createdAt: dateFilter } }] : []),
                { $unwind: '$clickedResults' },
                { $group: { _id: '$clickedResults.entityId', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 }
            ])
        ]);

        res.json({
            totalSearches,
            uniqueQueries,
            zeroResultSearches,
            zeroResultRate: totalSearches > 0 ? (zeroResultSearches / totalSearches * 100).toFixed(2) + '%' : '0%',
            topSearches: topSearches.map(s => ({ query: s._id, count: s.count })),
            topClickedResults: topClickedResults.map(r => ({ entityId: r._id, clicks: r.count }))
        });
    } catch (error) {
        res.status(500).json({ message: 'Failed to get search analytics', error: error.message });
    }
};
