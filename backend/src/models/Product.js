const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    name: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    category: {
        type: String,
        required: true,
    },
    brand: {
        type: String,
    },
    images: {
        type: [String],
        required: true,
        validate: {
            validator: function (v) {
                return v && v.length >= 1 && v.length <= 6;
            },
            message: 'At least 1 image is required, maximum 6 images allowed'
        }
    },
    video: {
        type: String,
        required: false,
        default: null,
    },
    videoSize: {
        type: Number, // Size in bytes
        required: false,
        validate: {
            validator: function (v) {
                return !v || v <= 200 * 1024 * 1024; // Max 200MB
            },
            message: 'Video size must not exceed 200MB'
        }
    },
    moq: {
        type: Number,
        required: true,
        default: 1,
    },
    priceTiers: [{
        minQty: { type: Number, required: true },
        price: { type: Number, required: true },
    }],
    stock: {
        type: Number,
        required: true,
        default: 0,
    },
    lowStockThreshold: {
        type: Number,
        default: 10,
    },
    // Product Variants
    variants: [{
        name: String, // e.g., "Color", "Size"
        options: [String], // e.g., ["Red", "Blue"], ["S", "M", "L"]
    }],
    // Product combinations (SKUs)
    skus: [{
        sku: String,
        variantValues: [String], // e.g., ["Red", "Large"]
        price: Number,
        stock: Number,
        images: [String],
    }],
    // Reviews & Ratings
    reviews: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        rating: { type: Number, min: 1, max: 5 },
        comment: String,
        createdAt: { type: Date, default: Date.now },
    }],
    averageRating: {
        type: Number,
        default: 0,
    },
    totalReviews: {
        type: Number,
        default: 0,
    },
    // Related Products
    relatedProducts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
    }],
    // SEO Fields
    seo: {
        metaTitle: String,
        metaDescription: String,
        keywords: [String],
        slug: String,
    },
    // Featured Product
    isFeatured: {
        type: Boolean,
        default: false,
    },
    // Product Status
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'out_of_stock'],
        default: 'pending',
    },
    // View Count
    viewCount: {
        type: Number,
        default: 0,
    },
}, {
    timestamps: true,
});

module.exports = mongoose.model('Product', productSchema);
