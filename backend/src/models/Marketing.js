const mongoose = require('mongoose');

const newsletterSubscriberSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
    },
    name: {
        type: String,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    segments: [String],
    unsubscribedAt: {
        type: Date,
    },
}, {
    timestamps: true,
});

const bannerSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
    },
    imageUrl: {
        type: String,
        required: true,
    },
    linkUrl: {
        type: String,
    },
    position: {
        type: String,
        enum: ['home_hero', 'home_middle', 'home_bottom', 'shop', 'category'],
        required: true,
    },
    order: {
        type: Number,
        default: 0,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    validFrom: {
        type: Date,
    },
    validUntil: {
        type: Date,
    },
    clickCount: {
        type: Number,
        default: 0,
    },
}, {
    timestamps: true,
});

const NewsletterSubscriber = mongoose.model('NewsletterSubscriber', newsletterSubscriberSchema);
const Banner = mongoose.model('Banner', bannerSchema);

module.exports = { NewsletterSubscriber, Banner };
