const express = require('express');
const router = express.Router();
const {
    createOrder,
    getMyOrders,
    getOrderById,
    updateOrderStatus,
    createSplitShipment,
    getOrderShipments,
    updateShipmentStatus,
    createBackorder,
    getBackorders,
    createRecurringOrder,
    processRecurringOrders,
    updateRecurringOrder,
    cancelRecurringOrder,
    partialFulfillOrder,
    getOrdersByScheduledDate
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Standard order routes
router.post('/', protect, createOrder);
router.get('/my-orders', protect, getMyOrders);
router.get('/vendor', protect, authorize('vendor'), getMyOrders);
router.get('/', protect, authorize('admin'), getMyOrders);
router.get('/:id', protect, getOrderById);
router.put('/:id/status', protect, authorize('vendor', 'admin'), updateOrderStatus);

// Advanced order management routes
router.post('/:id/shipments', protect, authorize('vendor'), createSplitShipment);
router.get('/:id/shipments', protect, getOrderShipments);
router.patch('/:orderId/shipments/:shipmentId', protect, authorize('vendor', 'admin'), updateShipmentStatus);

// Backorder routes
router.post('/:id/backorder', protect, authorize('vendor'), createBackorder);
router.get('/backorders/all', protect, getBackorders);

// Recurring order routes
router.post('/recurring/create', protect, authorize('buyer'), createRecurringOrder);
router.post('/recurring/process', protect, authorize('admin'), processRecurringOrders);
router.patch('/:id/recurring', protect, authorize('buyer'), updateRecurringOrder);
router.delete('/:id/recurring', protect, authorize('buyer'), cancelRecurringOrder);

// Fulfillment routes
router.post('/:id/fulfill', protect, authorize('vendor'), partialFulfillOrder);
router.get('/scheduled/list', protect, getOrdersByScheduledDate);

module.exports = router;
