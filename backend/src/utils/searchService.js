// Advanced Search Service with multiple backend support
// Supports: MongoDB (native), Elasticsearch, Algolia, MeiliSearch

const { SearchIndex, SearchHistory, SearchSynonym } = require('../models/Search');
const Product = require('../models/Product');

class SearchService {
    constructor() {
        // Configuration for external search services
        this.config = {
            provider: process.env.SEARCH_PROVIDER || 'mongodb', // mongodb, elasticsearch, algolia, meilisearch
            elasticsearch: {
                host: process.env.ELASTICSEARCH_HOST || 'http://localhost:9200',
                index: process.env.ELASTICSEARCH_INDEX || 'b2b_search'
            },
            algolia: {
                appId: process.env.ALGOLIA_APP_ID,
                apiKey: process.env.ALGOLIA_API_KEY,
                indexName: process.env.ALGOLIA_INDEX || 'b2b_products'
            },
            meilisearch: {
                host: process.env.MEILISEARCH_HOST || 'http://localhost:7700',
                apiKey: process.env.MEILISEARCH_API_KEY
            }
        };

        // Initialize external client if configured
        this.initializeClient();
    }

    initializeClient() {
        try {
            switch (this.config.provider) {
                case 'elasticsearch':
                    // In production: const { Client } = require('@elastic/elasticsearch');
                    // this.client = new Client({ node: this.config.elasticsearch.host });
                    console.log('Elasticsearch client would be initialized here');
                    break;

                case 'algolia':
                    // In production: const algoliasearch = require('algoliasearch');
                    // this.client = algoliasearch(this.config.algolia.appId, this.config.algolia.apiKey);
                    console.log('Algolia client would be initialized here');
                    break;

                case 'meilisearch':
                    // In production: const { MeiliSearch } = require('meilisearch');
                    // this.client = new MeiliSearch({ host: this.config.meilisearch.host, apiKey: this.config.meilisearch.apiKey });
                    console.log('MeiliSearch client would be initialized here');
                    break;

                default:
                    // Use MongoDB native search
                    this.client = null;
            }
        } catch (error) {
            console.error('Failed to initialize search client:', error);
            this.client = null;
        }
    }

    /**
     * Main search function
     */
    async search(params) {
        const {
            query,
            entityType = 'product',
            filters = {},
            page = 1,
            limit = 20,
            sortBy = 'relevance',
            userId,
            sessionId
        } = params;

        try {
            // Track search
            this.trackSearch({
                query,
                filters,
                userId,
                sessionId
            });

            // Apply synonyms
            const expandedQuery = await this.expandWithSynonyms(query);

            // Route to appropriate search backend
            let results;
            switch (this.config.provider) {
                case 'elasticsearch':
                    results = await this.searchElasticsearch(expandedQuery, entityType, filters, page, limit, sortBy);
                    break;
                case 'algolia':
                    results = await this.searchAlgolia(expandedQuery, entityType, filters, page, limit, sortBy);
                    break;
                case 'meilisearch':
                    results = await this.searchMeiliSearch(expandedQuery, entityType, filters, page, limit, sortBy);
                    break;
                default:
                    results = await this.searchMongoDB(expandedQuery, entityType, filters, page, limit, sortBy);
            }

            // Update search history with results
            await this.updateSearchHistory(userId, sessionId, query, results.total);

            return results;
        } catch (error) {
            console.error('Search failed:', error);
            throw error;
        }
    }

    /**
     * MongoDB native search (fallback)
     */
    async searchMongoDB(query, entityType, filters, page, limit, sortBy) {
        const skip = (page - 1) * limit;

        // Build query
        const searchQuery = {
            entityType,
            isActive: true,
            visibility: 'public'
        };

        // Text search
        if (query && query.trim()) {
            searchQuery.$text = { $search: query };
        }

        // Apply filters
        if (filters.category) {
            searchQuery['facets.category'] = filters.category;
        }
        if (filters.brand) {
            searchQuery['facets.brand'] = filters.brand;
        }
        if (filters.vendor) {
            searchQuery['facets.vendor'] = filters.vendor;
        }
        if (filters.tags && filters.tags.length > 0) {
            searchQuery['facets.tags'] = { $in: filters.tags };
        }

        // Numeric range filters
        if (filters.minPrice || filters.maxPrice) {
            searchQuery['numericFields.price'] = {};
            if (filters.minPrice) searchQuery['numericFields.price'].$gte = parseFloat(filters.minPrice);
            if (filters.maxPrice) searchQuery['numericFields.price'].$lte = parseFloat(filters.maxPrice);
        }

        if (filters.minRating) {
            searchQuery['numericFields.rating'] = { $gte: parseFloat(filters.minRating) };
        }

        // Date range filters
        if (filters.startDate || filters.endDate) {
            searchQuery['dateFields.createdAt'] = {};
            if (filters.startDate) searchQuery['dateFields.createdAt'].$gte = new Date(filters.startDate);
            if (filters.endDate) searchQuery['dateFields.createdAt'].$lte = new Date(filters.endDate);
        }

        // Location filter (geo search)
        if (filters.location && filters.radius) {
            searchQuery['location.coordinates'] = {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [filters.location.lng, filters.location.lat]
                    },
                    $maxDistance: filters.radius * 1000 // Convert km to meters
                }
            };
        }

        // Build sort
        let sort = {};
        if (query && query.trim()) {
            sort = { score: { $meta: 'textScore' }, boostScore: -1 };
        } else {
            switch (sortBy) {
                case 'price_asc':
                    sort = { 'numericFields.price': 1 };
                    break;
                case 'price_desc':
                    sort = { 'numericFields.price': -1 };
                    break;
                case 'rating':
                    sort = { 'numericFields.rating': -1 };
                    break;
                case 'popular':
                    sort = { 'numericFields.sales': -1, 'numericFields.views': -1 };
                    break;
                case 'newest':
                    sort = { 'dateFields.createdAt': -1 };
                    break;
                default:
                    sort = { boostScore: -1, 'numericFields.sales': -1 };
            }
        }

        // Execute search
        const [results, total] = await Promise.all([
            SearchIndex.find(searchQuery)
                .sort(sort)
                .skip(skip)
                .limit(limit)
                .select('entityType entityId title description facets numericFields dateFields'),
            SearchIndex.countDocuments(searchQuery)
        ]);

        // Get facets for filtering
        const facets = await this.getFacets(entityType, filters);

        return {
            results,
            total,
            page,
            pages: Math.ceil(total / limit),
            facets
        };
    }

    /**
     * Elasticsearch search
     */
    async searchElasticsearch(query, entityType, filters, page, limit, sortBy) {
        // Example implementation structure
        // In production, use actual Elasticsearch client

        console.log('Elasticsearch search would execute here with:', {
            query,
            entityType,
            filters,
            page,
            limit,
            sortBy
        });

        // Placeholder - fallback to MongoDB
        return this.searchMongoDB(query, entityType, filters, page, limit, sortBy);

        /* Production implementation:
        const { body } = await this.client.search({
            index: this.config.elasticsearch.index,
            body: {
                query: {
                    bool: {
                        must: [
                            {
                                multi_match: {
                                    query,
                                    fields: ['title^3', 'description^2', 'content'],
                                    fuzziness: 'AUTO',
                                    operator: 'or'
                                }
                            },
                            { term: { entityType } },
                            { term: { isActive: true } }
                        ],
                        filter: this.buildElasticsearchFilters(filters)
                    }
                },
                aggs: this.buildElasticsearchAggregations(entityType),
                sort: this.buildElasticsearchSort(sortBy),
                from: (page - 1) * limit,
                size: limit
            }
        });
        
        return {
            results: body.hits.hits.map(hit => hit._source),
            total: body.hits.total.value,
            page,
            pages: Math.ceil(body.hits.total.value / limit),
            facets: this.parseElasticsearchAggregations(body.aggregations)
        };
        */
    }

    /**
     * Algolia search
     */
    async searchAlgolia(query, entityType, filters, page, limit, sortBy) {
        console.log('Algolia search would execute here');
        return this.searchMongoDB(query, entityType, filters, page, limit, sortBy);

        /* Production implementation:
        const index = this.client.initIndex(this.config.algolia.indexName);
        
        const { hits, nbHits, facets } = await index.search(query, {
            filters: this.buildAlgoliaFilters(entityType, filters),
            facets: ['category', 'brand', 'vendor', 'tags'],
            page: page - 1,
            hitsPerPage: limit,
            typoTolerance: true,
            removeWordsIfNoResults: 'lastWords'
        });

        return {
            results: hits,
            total: nbHits,
            page,
            pages: Math.ceil(nbHits / limit),
            facets
        };
        */
    }

    /**
     * MeiliSearch search
     */
    async searchMeiliSearch(query, entityType, filters, page, limit, sortBy) {
        console.log('MeiliSearch would execute here');
        return this.searchMongoDB(query, entityType, filters, page, limit, sortBy);

        /* Production implementation:
        const index = this.client.index(entityType);
        
        const results = await index.search(query, {
            filter: this.buildMeiliSearchFilters(filters),
            facets: ['category', 'brand', 'vendor', 'tags'],
            offset: (page - 1) * limit,
            limit,
            sort: this.buildMeiliSearchSort(sortBy)
        });

        return {
            results: results.hits,
            total: results.estimatedTotalHits,
            page,
            pages: Math.ceil(results.estimatedTotalHits / limit),
            facets: results.facetDistribution
        };
        */
    }

    /**
     * Autocomplete/suggestions
     */
    async autocomplete(query, entityType = 'product', limit = 10) {
        if (!query || query.length < 2) {
            return [];
        }

        // Get from search index
        const results = await SearchIndex.find({
            entityType,
            isActive: true,
            title: { $regex: new RegExp(`^${query}`, 'i') }
        })
            .select('title entityId')
            .limit(limit)
            .sort({ searchImpressions: -1, boostScore: -1 });

        return results.map(r => ({
            text: r.title,
            entityId: r.entityId
        }));
    }

    /**
     * Get facets for filtering
     */
    async getFacets(entityType, currentFilters = {}) {
        const baseQuery = {
            entityType,
            isActive: true,
            visibility: 'public'
        };

        const facets = {};

        // Category facets
        const categories = await SearchIndex.aggregate([
            { $match: baseQuery },
            { $group: { _id: '$facets.category', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 50 }
        ]);
        facets.categories = categories.map(c => ({ value: c._id, count: c.count }));

        // Brand facets
        const brands = await SearchIndex.aggregate([
            { $match: baseQuery },
            { $group: { _id: '$facets.brand', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 50 }
        ]);
        facets.brands = brands.map(b => ({ value: b._id, count: b.count }));

        // Price ranges
        const priceRanges = await SearchIndex.aggregate([
            { $match: baseQuery },
            {
                $bucket: {
                    groupBy: '$numericFields.price',
                    boundaries: [0, 50, 100, 250, 500, 1000, 5000],
                    default: '5000+',
                    output: { count: { $sum: 1 } }
                }
            }
        ]);
        facets.priceRanges = priceRanges;

        return facets;
    }

    /**
     * Expand query with synonyms
     */
    async expandWithSynonyms(query) {
        if (!query || query.trim().length === 0) {
            return query;
        }

        const words = query.toLowerCase().split(' ');
        const expandedWords = [];

        for (const word of words) {
            const synonym = await SearchSynonym.findOne({
                $or: [
                    { term: word },
                    { synonyms: word }
                ],
                isActive: true
            });

            if (synonym) {
                expandedWords.push(`(${[synonym.term, ...synonym.synonyms].join('|')})`);
            } else {
                expandedWords.push(word);
            }
        }

        return expandedWords.join(' ');
    }

    /**
     * Index entity for search
     */
    async indexEntity(entityType, entityId, data) {
        try {
            const searchDoc = {
                entityType,
                entityId,
                title: data.title || data.name,
                description: data.description,
                content: data.content || data.specifications,
                searchableFields: data.searchableFields || {},
                facets: {
                    category: data.category,
                    subcategory: data.subcategory,
                    brand: data.brand,
                    vendor: data.vendor,
                    status: data.status,
                    tags: data.tags || []
                },
                numericFields: {
                    price: data.price,
                    quantity: data.quantity || data.stock,
                    rating: data.rating,
                    views: data.views || 0,
                    sales: data.sales || 0
                },
                dateFields: {
                    createdAt: data.createdAt,
                    updatedAt: data.updatedAt
                },
                location: data.location,
                boostScore: data.boostScore || 1.0,
                isActive: data.isActive !== false,
                visibility: data.visibility || 'public',
                lastIndexedAt: new Date()
            };

            // Upsert to search index
            await SearchIndex.findOneAndUpdate(
                { entityType, entityId },
                searchDoc,
                { upsert: true, new: true }
            );

            // Index to external service
            if (this.config.provider !== 'mongodb') {
                await this.indexToExternalService(searchDoc);
            }

            console.log(`Indexed ${entityType} ${entityId} for search`);
        } catch (error) {
            console.error('Failed to index entity:', error);
        }
    }

    /**
     * Remove entity from search index
     */
    async removeFromIndex(entityType, entityId) {
        await SearchIndex.deleteOne({ entityType, entityId });

        if (this.config.provider !== 'mongodb') {
            await this.removeFromExternalService(entityType, entityId);
        }
    }

    /**
     * Index to external search service
     */
    async indexToExternalService(doc) {
        // Implement based on provider
        // Elasticsearch: await this.client.index({ index: 'b2b_search', id: doc._id, body: doc });
        // Algolia: await index.saveObject(doc);
        // MeiliSearch: await index.addDocuments([doc]);
    }

    /**
     * Remove from external search service
     */
    async removeFromExternalService(entityType, entityId) {
        // Implement based on provider
    }

    /**
     * Track search query
     */
    async trackSearch(params) {
        try {
            await SearchHistory.create({
                user: params.userId,
                sessionId: params.sessionId,
                query: params.query,
                filters: params.filters,
                hadResults: true // Will be updated later
            });
        } catch (error) {
            console.error('Failed to track search:', error);
        }
    }

    /**
     * Update search history with results
     */
    async updateSearchHistory(userId, sessionId, query, resultsCount) {
        try {
            await SearchHistory.findOneAndUpdate(
                { user: userId, sessionId, query },
                { resultsCount, hadResults: resultsCount > 0 },
                { sort: { createdAt: -1 } }
            );
        } catch (error) {
            console.error('Failed to update search history:', error);
        }
    }

    /**
     * Get popular searches
     */
    async getPopularSearches(limit = 10) {
        const searches = await SearchHistory.aggregate([
            { $match: { hadResults: true } },
            { $group: { _id: '$query', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: limit }
        ]);

        return searches.map(s => ({ query: s._id, count: s.count }));
    }

    /**
     * Get search suggestions based on history
     */
    async getSuggestions(userId, limit = 5) {
        const recentSearches = await SearchHistory.find({ user: userId })
            .sort('-createdAt')
            .limit(limit)
            .select('query');

        return recentSearches.map(s => s.query);
    }
}

module.exports = new SearchService();
