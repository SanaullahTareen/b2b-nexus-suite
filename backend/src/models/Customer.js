const mongoose = require('mongoose');

const customerNoteSchema = new mongoose.Schema({
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    note: {
        type: String,
        required: true,
    },
    type: {
        type: String,
        enum: ['general', 'issue', 'opportunity', 'follow_up'],
        default: 'general',
    },
    isPrivate: {
        type: Boolean,
        default: true,
    },
}, {
    timestamps: true,
});

const customerSegmentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    description: {
        type: String,
    },
    criteria: {
        minOrderValue: Number,
        maxOrderValue: Number,
        minOrders: Number,
        maxOrders: Number,
        categories: [String],
        joinedAfter: Date,
        joinedBefore: Date,
    },
    customers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    }],
}, {
    timestamps: true,
});

const CustomerNote = mongoose.model('CustomerNote', customerNoteSchema);
const CustomerSegment = mongoose.model('CustomerSegment', customerSegmentSchema);

module.exports = { CustomerNote, CustomerSegment };
