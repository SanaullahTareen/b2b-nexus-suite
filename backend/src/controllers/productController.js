const Product = require('../models/Product');

// @desc    Create a new product
// @route   POST /api/products
// @access  Private (Vendor)
const createProduct = async (req, res) => {
    try {
        const { name, description, category, brand, images, video, videoSize, moq, priceTiers, stock } = req.body;

        // Validate images
        if (!images || !Array.isArray(images) || images.length < 1 || images.length > 6) {
            return res.status(400).json({
                message: 'At least 1 image is required, maximum 6 images allowed'
            });
        }

        // Validate video size if video is provided
        if (video && videoSize) {
            const maxVideoSize = 200 * 1024 * 1024; // 200MB in bytes
            if (videoSize > maxVideoSize) {
                return res.status(400).json({
                    message: 'Video size must not exceed 200MB'
                });
            }
        }

        const product = await Product.create({
            vendor: req.user.id,
            name,
            description,
            category,
            brand,
            images,
            video: video || null,
            videoSize: videoSize || null,
            moq,
            priceTiers,
            stock,
            status: 'pending', // Always pending initially
        });

        res.status(201).json(product);
    } catch (error) {
        console.error(error);
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get vendor's products
// @route   GET /api/products/vendor
// @access  Private (Vendor)
const getVendorProducts = async (req, res) => {
    try {
        const products = await Product.find({ vendor: req.user.id }).sort({ createdAt: -1 });
        res.json(products);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all products (Admin sees all, Public sees approved)
// @route   GET /api/products
// @access  Public / Private (Admin)
const getAllProducts = async (req, res) => {
    try {
        let query = { status: 'approved' };

        // If admin is requesting, show all (including pending)
        // Note: This check depends on how you handle public vs private access to this route.
        // For simplicity, we might split this into two routes or check req.user if available.
        if (req.user && req.user.role === 'admin') {
            query = {};
        }

        const products = await Product.find(query).populate('vendor', 'name businessDetails');
        res.json(products);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update product status (Approve/Reject)
// @route   PUT /api/products/:id/status
// @access  Private (Admin)
const updateProductStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        product.status = status;
        await product.save();

        res.json(product);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    createProduct,
    getVendorProducts,
    getAllProducts,
    updateProductStatus,
};
