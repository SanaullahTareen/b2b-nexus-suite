const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema({
    invoiceNumber: {
        type: String,
        unique: true,
        required: true
    },
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true
    },
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    buyer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Invoice dates
    issueDate: {
        type: Date,
        default: Date.now
    },
    dueDate: {
        type: Date,
        required: true
    },
    paidDate: Date,

    // Line items
    items: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product'
        },
        description: String,
        quantity: Number,
        unitPrice: Number,
        discount: {
            type: Number,
            default: 0
        },
        taxRate: Number,
        taxAmount: Number,
        total: Number
    }],

    // Amounts
    subtotal: {
        type: Number,
        required: true
    },
    discount: {
        type: Number,
        default: 0
    },
    shippingCost: {
        type: Number,
        default: 0
    },

    // Tax breakdown
    taxDetails: [{
        taxType: {
            type: String,
            enum: ['vat', 'gst', 'sales_tax', 'reverse_charge', 'withholding']
        },
        taxRate: Number,
        taxableAmount: Number,
        taxAmount: Number,
        jurisdiction: String
    }],
    totalTax: {
        type: Number,
        default: 0
    },

    // Final amount
    total: {
        type: Number,
        required: true
    },

    currency: {
        type: String,
        default: 'USD'
    },

    // Payment info
    status: {
        type: String,
        enum: ['draft', 'sent', 'viewed', 'partial', 'paid', 'overdue', 'cancelled'],
        default: 'draft'
    },

    paymentMethod: String,
    paymentReference: String,

    // Tax exemption
    taxExempt: {
        type: Boolean,
        default: false
    },
    taxExemptionCertificate: {
        certificateNumber: String,
        expiryDate: Date,
        fileUrl: String
    },

    // Addresses
    billingAddress: {
        name: String,
        company: String,
        street: String,
        city: String,
        state: String,
        country: String,
        postalCode: String,
        taxId: String
    },

    shippingAddress: {
        name: String,
        company: String,
        street: String,
        city: String,
        state: String,
        country: String,
        postalCode: String
    },

    // Notes and terms
    notes: String,
    termsAndConditions: String,

    // Payment tracking
    payments: [{
        amount: Number,
        date: Date,
        method: String,
        reference: String,
        notes: String
    }],

    // Reminders sent
    remindersSent: [{
        type: {
            type: String,
            enum: ['due_soon', 'overdue', 'final_notice']
        },
        sentAt: Date,
        recipient: String
    }],

    // Credit notes (for refunds)
    creditNotes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CreditNote'
    }]
}, {
    timestamps: true
});

// Auto-generate invoice number
invoiceSchema.pre('save', async function (next) {
    if (!this.invoiceNumber) {
        const count = await this.constructor.countDocuments();
        const year = new Date().getFullYear();
        this.invoiceNumber = `INV-${year}-${String(count + 1).padStart(6, '0')}`;
    }
    next();
});

// Calculate totals
invoiceSchema.pre('save', function (next) {
    // Calculate item totals
    this.items.forEach(item => {
        const itemSubtotal = item.quantity * item.unitPrice;
        const itemDiscount = itemSubtotal * (item.discount / 100);
        const taxableAmount = itemSubtotal - itemDiscount;
        item.taxAmount = taxableAmount * (item.taxRate / 100);
        item.total = taxableAmount + item.taxAmount;
    });

    // Calculate subtotal
    this.subtotal = this.items.reduce((sum, item) => {
        return sum + (item.quantity * item.unitPrice);
    }, 0);

    // Calculate total tax
    this.totalTax = this.items.reduce((sum, item) => sum + item.taxAmount, 0);

    // Calculate grand total
    this.total = this.subtotal - this.discount + this.shippingCost + this.totalTax;

    next();
});

const creditNoteSchema = new mongoose.Schema({
    creditNoteNumber: {
        type: String,
        unique: true,
        required: true
    },
    invoice: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Invoice',
        required: true
    },
    issueDate: {
        type: Date,
        default: Date.now
    },
    reason: String,
    items: [{
        description: String,
        quantity: Number,
        unitPrice: Number,
        taxRate: Number,
        total: Number
    }],
    subtotal: Number,
    totalTax: Number,
    total: Number,
    status: {
        type: String,
        enum: ['issued', 'applied', 'refunded'],
        default: 'issued'
    }
}, {
    timestamps: true
});

// Auto-generate credit note number
creditNoteSchema.pre('save', async function (next) {
    if (!this.creditNoteNumber) {
        const count = await this.constructor.countDocuments();
        const year = new Date().getFullYear();
        this.creditNoteNumber = `CN-${year}-${String(count + 1).padStart(6, '0')}`;
    }
    next();
});

const Invoice = mongoose.model('Invoice', invoiceSchema);
const CreditNote = mongoose.model('CreditNote', creditNoteSchema);

module.exports = { Invoice, CreditNote };
