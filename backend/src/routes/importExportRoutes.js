// Import/Export routes
const express = require('express');
const router = express.Router();
const importExportController = require('../controllers/importExportController');
const { protect } = require('../middleware/authMiddleware');

/**
 * @swagger
 * /api/import-export/products/export:
 *   get:
 *     summary: Export products to CSV or Excel
 *     tags: [Import/Export]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [csv, excel, xlsx]
 *         description: Export format
 *       - in: query
 *         name: vendorId
 *         schema:
 *           type: string
 *         description: Filter by vendor (admin only)
 *     responses:
 *       200:
 *         description: File download
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 */
router.get('/products/export', protect, importExportController.exportProducts);

/**
 * @swagger
 * /api/import-export/products/import:
 *   post:
 *     summary: Import products from CSV or Excel
 *     tags: [Import/Export]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 description: Base64 encoded file content
 *               format:
 *                 type: string
 *                 enum: [csv, excel, xlsx]
 *     responses:
 *       200:
 *         description: Import results
 */
router.post('/products/import', protect, importExportController.importProducts);

/**
 * @swagger
 * /api/import-export/products/template:
 *   get:
 *     summary: Download product import template
 *     tags: [Import/Export]
 *     parameters:
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [csv, excel, xlsx]
 *         description: Template format
 *     responses:
 *       200:
 *         description: Template file download
 */
router.get('/products/template', importExportController.downloadTemplate);

/**
 * @swagger
 * /api/import-export/orders/export:
 *   get:
 *     summary: Export orders to CSV or Excel
 *     tags: [Import/Export]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [csv, excel, xlsx]
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: File download
 */
router.get('/orders/export', protect, importExportController.exportOrders);

module.exports = router;
