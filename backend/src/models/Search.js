const mongoose = require('mongoose');

const searchIndexSchema = new mongoose.Schema({
    entityType: {
        type: String,
        enum: ['product', 'order', 'customer', 'vendor', 'invoice'],
        required: true
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    // Searchable content
    title: {
        type: String,
        required: true
    },
    description: String,
    content: String,

    // Searchable fields (structured)
    searchableFields: {
        type: Map,
        of: mongoose.Schema.Types.Mixed
    },

    // Facets for filtering
    facets: {
        category: String,
        subcategory: String,
        brand: String,
        vendor: String,
        status: String,
        tags: [String],
        customAttributes: {
            type: Map,
            of: String
        }
    },

    // Numeric ranges for filtering
    numericFields: {
        price: Number,
        quantity: Number,
        rating: Number,
        views: Number,
        sales: Number
    },

    // Date ranges for filtering
    dateFields: {
        createdAt: Date,
        updatedAt: Date,
        publishedAt: Date,
        expiresAt: Date
    },

    // Geographic data
    location: {
        country: String,
        state: String,
        city: String,
        coordinates: {
            type: {
                type: String,
                enum: ['Point'],
                default: 'Point'
            },
            coordinates: [Number] // [longitude, latitude]
        }
    },

    // Boost score for ranking
    boostScore: {
        type: Number,
        default: 1.0
    },

    // Visibility
    isActive: {
        type: Boolean,
        default: true
    },
    visibility: {
        type: String,
        enum: ['public', 'private', 'restricted'],
        default: 'public'
    },

    // External search service IDs
    externalIds: {
        elasticsearchId: String,
        algoliaId: String,
        meiliSearchId: String
    },

    // Search analytics
    searchImpressions: {
        type: Number,
        default: 0
    },
    clickThroughRate: {
        type: Number,
        default: 0
    },
    lastIndexedAt: Date
}, {
    timestamps: true
});

// Indexes
searchIndexSchema.index({ entityType: 1, entityId: 1 }, { unique: true });
searchIndexSchema.index({ title: 'text', description: 'text', content: 'text' });
searchIndexSchema.index({ 'facets.category': 1 });
searchIndexSchema.index({ 'facets.brand': 1 });
searchIndexSchema.index({ 'facets.vendor': 1 });
searchIndexSchema.index({ 'facets.tags': 1 });
searchIndexSchema.index({ 'numericFields.price': 1 });
searchIndexSchema.index({ 'location.coordinates': '2dsphere' });
searchIndexSchema.index({ isActive: 1, visibility: 1 });

const searchHistorySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    sessionId: String,
    query: {
        type: String,
        required: true
    },
    filters: {
        type: Map,
        of: mongoose.Schema.Types.Mixed
    },
    resultsCount: Number,
    clickedResults: [{
        entityType: String,
        entityId: mongoose.Schema.Types.ObjectId,
        position: Number,
        clickedAt: Date
    }],
    // Search quality metrics
    hadResults: Boolean,
    refinedSearch: Boolean, // Did user refine/retry
    convertedToAction: Boolean, // Did user take action (add to cart, contact, etc.)
    timeSpent: Number // seconds
}, {
    timestamps: true
});

// Indexes
searchHistorySchema.index({ user: 1, createdAt: -1 });
searchHistorySchema.index({ query: 1, createdAt: -1 });
searchHistorySchema.index({ sessionId: 1 });

const savedSearchSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    name: {
        type: String,
        required: true
    },
    query: String,
    filters: {
        type: Map,
        of: mongoose.Schema.Types.Mixed
    },
    entityType: {
        type: String,
        enum: ['product', 'order', 'customer', 'vendor', 'invoice']
    },
    // Alert settings
    alertEnabled: {
        type: Boolean,
        default: false
    },
    alertFrequency: {
        type: String,
        enum: ['realtime', 'daily', 'weekly'],
        default: 'daily'
    },
    lastAlertSent: Date,
    isPublic: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Indexes
savedSearchSchema.index({ user: 1 });
savedSearchSchema.index({ isPublic: 1 });

const searchSynonymSchema = new mongoose.Schema({
    term: {
        type: String,
        required: true,
        unique: true
    },
    synonyms: [{
        type: String,
        required: true
    }],
    type: {
        type: String,
        enum: ['synonym', 'one_way', 'multi_way'],
        default: 'synonym'
    },
    category: String,
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Indexes
searchSynonymSchema.index({ term: 1 });
searchSynonymSchema.index({ isActive: 1 });

const SearchIndex = mongoose.model('SearchIndex', searchIndexSchema);
const SearchHistory = mongoose.model('SearchHistory', searchHistorySchema);
const SavedSearch = mongoose.model('SavedSearch', savedSearchSchema);
const SearchSynonym = mongoose.model('SearchSynonym', searchSynonymSchema);

module.exports = {
    SearchIndex,
    SearchHistory,
    SavedSearch,
    SearchSynonym
};
