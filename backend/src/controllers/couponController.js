const Coupon = require('../models/Coupon');
const Order = require('../models/Order');

// @desc    Validate and apply coupon
// @route   POST /api/coupons/validate
// @access  Private
const validateCoupon = async (req, res) => {
    try {
        const { code, orderValue, products, categories } = req.body;

        const coupon = await Coupon.findOne({
            code: code.toUpperCase(),
            isActive: true,
        });

        if (!coupon) {
            return res.status(404).json({ message: 'Invalid coupon code' });
        }

        // Check validity dates
        const now = new Date();
        if (now < coupon.validFrom || now > coupon.validUntil) {
            return res.status(400).json({ message: 'Coupon has expired or not yet valid' });
        }

        // Check usage limit
        if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
            return res.status(400).json({ message: 'Coupon usage limit reached' });
        }

        // Check minimum order value
        if (orderValue < coupon.minOrderValue) {
            return res.status(400).json({
                message: `Minimum order value of $${coupon.minOrderValue} required`,
            });
        }

        // Check applicable products/categories
        if (coupon.applicableProducts.length > 0) {
            const validProducts = products.some(p =>
                coupon.applicableProducts.includes(p)
            );
            if (!validProducts) {
                return res.status(400).json({ message: 'Coupon not applicable to selected products' });
            }
        }

        if (coupon.applicableCategories.length > 0) {
            const validCategories = categories.some(c =>
                coupon.applicableCategories.includes(c)
            );
            if (!validCategories) {
                return res.status(400).json({ message: 'Coupon not applicable to selected categories' });
            }
        }

        // Calculate discount
        let discount = 0;
        if (coupon.discountType === 'percentage') {
            discount = (orderValue * coupon.discountValue) / 100;
            if (coupon.maxDiscount && discount > coupon.maxDiscount) {
                discount = coupon.maxDiscount;
            }
        } else if (coupon.discountType === 'fixed') {
            discount = coupon.discountValue;
        }

        res.json({
            valid: true,
            discount,
            finalAmount: orderValue - discount,
            coupon: {
                code: coupon.code,
                description: coupon.description,
                discountType: coupon.discountType,
                discountValue: coupon.discountValue,
            },
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get active coupons
// @route   GET /api/coupons/active
// @access  Public
const getActiveCoupons = async (req, res) => {
    try {
        const now = new Date();
        const coupons = await Coupon.find({
            isActive: true,
            validFrom: { $lte: now },
            validUntil: { $gte: now },
        }).select('-usedCount -createdBy');

        res.json(coupons);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Create coupon (Admin/Vendor)
// @route   POST /api/coupons
// @access  Private
const createCoupon = async (req, res) => {
    try {
        const coupon = await Coupon.create({
            ...req.body,
            createdBy: req.user.id,
        });

        res.status(201).json(coupon);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    validateCoupon,
    getActiveCoupons,
    createCoupon,
};
