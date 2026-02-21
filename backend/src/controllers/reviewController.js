const Product = require('../models/Product');
const User = require('../models/User');

// @desc    Add review to product
// @route   POST /api/products/:id/review
// @access  Private
const addProductReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        // Check if user already reviewed
        const alreadyReviewed = product.reviews.find(
            r => r.user.toString() === req.user.id
        );

        if (alreadyReviewed) {
            return res.status(400).json({ message: 'Product already reviewed' });
        }

        product.reviews.push({
            user: req.user.id,
            rating: Number(rating),
            comment,
        });

        product.totalReviews = product.reviews.length;
        product.averageRating =
            product.reviews.reduce((acc, item) => item.rating + acc, 0) /
            product.reviews.length;

        await product.save();
        res.status(201).json({ message: 'Review added' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Track recently viewed products
// @route   POST /api/products/:id/view
// @access  Private (optional)
const trackProductView = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        // Increment view count
        product.viewCount += 1;
        await product.save();

        // Track for logged-in users
        if (req.user) {
            const user = await User.findById(req.user.id);
            if (user) {
                // Remove if already exists
                user.recentlyViewedProducts = user.recentlyViewedProducts.filter(
                    p => p.product.toString() !== req.params.id
                );

                // Add to front of array
                user.recentlyViewedProducts.unshift({
                    product: req.params.id,
                    viewedAt: new Date(),
                });

                // Keep only last 20
                if (user.recentlyViewedProducts.length > 20) {
                    user.recentlyViewedProducts = user.recentlyViewedProducts.slice(0, 20);
                }

                await user.save();
            }
        }

        res.json({ message: 'View tracked' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get recently viewed products
// @route   GET /api/products/recently-viewed
// @access  Private
const getRecentlyViewed = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .populate('recentlyViewedProducts.product');

        res.json(user.recentlyViewedProducts || []);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get product recommendations
// @route   GET /api/products/recommendations
// @access  Private (optional)
const getRecommendations = async (req, res) => {
    try {
        let recommendations;

        if (req.user) {
            // Get user's recently viewed and wishlist
            const user = await User.findById(req.user.id)
                .populate('recentlyViewedProducts.product');

            // Get categories from recently viewed
            const categories = new Set();
            user.recentlyViewedProducts.forEach(item => {
                if (item.product && item.product.category) {
                    categories.add(item.product.category);
                }
            });

            // Get products from same categories
            recommendations = await Product.find({
                category: { $in: Array.from(categories) },
                status: 'approved',
            })
                .limit(10)
                .sort({ averageRating: -1, viewCount: -1 });
        } else {
            // For non-logged-in users, show popular/featured products
            recommendations = await Product.find({
                status: 'approved',
                isFeatured: true,
            })
                .limit(10)
                .sort({ viewCount: -1 });
        }

        res.json(recommendations);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Compare products
// @route   POST /api/products/compare
// @access  Public
const compareProducts = async (req, res) => {
    try {
        const { productIds } = req.body;

        if (!productIds || productIds.length < 2 || productIds.length > 4) {
            return res.status(400).json({ message: 'Please provide 2-4 product IDs' });
        }

        const products = await Product.find({
            _id: { $in: productIds },
            status: 'approved',
        }).populate('vendor', 'name businessDetails');

        if (products.length !== productIds.length) {
            return res.status(404).json({ message: 'Some products not found' });
        }

        res.json(products);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    addProductReview,
    trackProductView,
    getRecentlyViewed,
    getRecommendations,
    compareProducts,
};
