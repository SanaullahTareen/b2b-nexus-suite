const express = require('express');
const router = express.Router();
const {
    getShippingMethods,
    calculateShipping,
    getUserAddresses,
    addShippingAddress,
    updateShippingAddress,
    deleteShippingAddress,
    trackShipment,
    getShippingRates,
    getCarrierList
} = require('../controllers/shippingController');
const { protect } = require('../middleware/authMiddleware');

// Existing routes
router.get('/methods', getShippingMethods);
router.post('/calculate', calculateShipping);
router.get('/addresses', protect, getUserAddresses);
router.post('/addresses', protect, addShippingAddress);
router.put('/addresses/:id', protect, updateShippingAddress);
router.delete('/addresses/:id', protect, deleteShippingAddress);

// Carrier integration routes
router.get('/carriers', getCarrierList);
router.get('/track/:carrier/:trackingNumber', trackShipment);
router.post('/rates', protect, getShippingRates);

module.exports = router;
