const { ShippingMethod, ShippingAddress } = require('../models/Shipping');

// @desc    Get all shipping methods
// @route   GET /api/shipping/methods
// @access  Public
const getShippingMethods = async (req, res) => {
    try {
        const { country } = req.query;
        const query = { isActive: true };

        if (country) {
            query.availableCountries = country;
        }

        const methods = await ShippingMethod.find(query).sort({ baseCost: 1 });
        res.json(methods);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Calculate shipping cost
// @route   POST /api/shipping/calculate
// @access  Public
const calculateShipping = async (req, res) => {
    try {
        const { methodId, weight, destinationCountry } = req.body;

        const method = await ShippingMethod.findById(methodId);
        if (!method) {
            return res.status(404).json({ message: 'Shipping method not found' });
        }

        const baseCost = method.baseCost;
        const weightCost = method.perKgCost * weight;
        const totalCost = baseCost + weightCost;

        res.json({
            method: method.name,
            baseCost,
            weightCost,
            totalCost,
            estimatedDays: method.estimatedDays,
            carrier: method.carrier,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get user's shipping addresses
// @route   GET /api/shipping/addresses
// @access  Private
const getUserAddresses = async (req, res) => {
    try {
        const addresses = await ShippingAddress.find({ user: req.user.id }).sort({ isDefault: -1 });
        res.json(addresses);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Add shipping address
// @route   POST /api/shipping/addresses
// @access  Private
const addShippingAddress = async (req, res) => {
    try {
        const { label, fullName, phone, addressLine1, addressLine2, city, state, postalCode, country, isDefault } = req.body;

        // If setting as default, unset other defaults
        if (isDefault) {
            await ShippingAddress.updateMany(
                { user: req.user.id },
                { isDefault: false }
            );
        }

        const address = await ShippingAddress.create({
            user: req.user.id,
            label,
            fullName,
            phone,
            addressLine1,
            addressLine2,
            city,
            state,
            postalCode,
            country,
            isDefault: isDefault || false,
        });

        res.status(201).json(address);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update shipping address
// @route   PUT /api/shipping/addresses/:id
// @access  Private
const updateShippingAddress = async (req, res) => {
    try {
        const address = await ShippingAddress.findOne({
            _id: req.params.id,
            user: req.user.id,
        });

        if (!address) {
            return res.status(404).json({ message: 'Address not found' });
        }

        // If setting as default, unset other defaults
        if (req.body.isDefault && !address.isDefault) {
            await ShippingAddress.updateMany(
                { user: req.user.id, _id: { $ne: req.params.id } },
                { isDefault: false }
            );
        }

        Object.assign(address, req.body);
        await address.save();

        res.json(address);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Delete shipping address
// @route   DELETE /api/shipping/addresses/:id
// @access  Private
const deleteShippingAddress = async (req, res) => {
    try {
        const address = await ShippingAddress.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id,
        });

        if (!address) {
            return res.status(404).json({ message: 'Address not found' });
        }

        res.json({ message: 'Address deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Track shipment with carrier API
// @route   GET /api/shipping/track/:carrier/:trackingNumber
// @access  Public
const trackShipment = async (req, res) => {
    try {
        const { carrier, trackingNumber } = req.params;
        const shippingCarrierService = require('../services/shippingCarrierService');

        const trackingInfo = await shippingCarrierService.trackShipment(carrier, trackingNumber);

        res.json({
            success: true,
            tracking: trackingInfo
        });
    } catch (error) {
        console.error('Track shipment error:', error);
        res.status(500).json({ error: 'Failed to track shipment' });
    }
};

// @desc    Get shipping rates from multiple carriers
// @route   POST /api/shipping/rates
// @access  Private
const getShippingRates = async (req, res) => {
    try {
        const { origin, destination, package_details } = req.body;

        if (!origin || !destination || !package_details) {
            return res.status(400).json({
                error: 'Origin, destination, and package details are required'
            });
        }

        const shippingCarrierService = require('../services/shippingCarrierService');
        const rates = await shippingCarrierService.getRates(origin, destination, package_details);

        res.json({
            success: true,
            rates
        });
    } catch (error) {
        console.error('Get shipping rates error:', error);
        res.status(500).json({ error: 'Failed to get shipping rates' });
    }
};

// @desc    Get list of supported carriers
// @route   GET /api/shipping/carriers
// @access  Public
const getCarrierList = async (req, res) => {
    try {
        const carriers = [
            { code: 'fedex', name: 'FedEx', configured: !!process.env.FEDEX_API_KEY },
            { code: 'ups', name: 'UPS', configured: !!process.env.UPS_API_KEY },
            { code: 'dhl', name: 'DHL', configured: !!process.env.DHL_API_KEY },
            { code: 'usps', name: 'USPS', configured: !!process.env.USPS_USER_ID }
        ];

        res.json({
            carriers,
            note: 'Unconfigured carriers will return mock data for demo purposes'
        });
    } catch (error) {
        console.error('Get carriers error:', error);
        res.status(500).json({ error: 'Failed to get carriers' });
    }
};

module.exports = {
    getShippingMethods,
    calculateShipping,
    getUserAddresses,
    addShippingAddress,
    updateShippingAddress,
    deleteShippingAddress,
    trackShipment,
    getShippingRates,
    getCarrierList
};
