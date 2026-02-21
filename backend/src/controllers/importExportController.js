// Import/Export controller for bulk operations
const Product = require('../models/Product');
const XLSX = require('xlsx');
const csv = require('csv-parser');
const { Readable } = require('stream');
const { webhookService } = require('../models/Webhook');

// Export products to CSV/Excel
exports.exportProducts = async (req, res) => {
    try {
        const { format = 'csv', vendorId } = req.query;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Build query based on role
        let query = {};
        if (userRole === 'vendor') {
            query.vendor = userId;
        } else if (vendorId && userRole === 'admin') {
            query.vendor = vendorId;
        }

        const products = await Product.find(query)
            .populate('vendor', 'name companyName')
            .lean();

        // Transform data for export
        const exportData = products.map(product => ({
            'Product ID': product._id,
            'Name': product.name,
            'Description': product.description,
            'Category': product.category,
            'SKU': product.sku,
            'Brand': product.brand,
            'Stock': product.stock,
            'MOQ': product.moq,
            'Price Tiers': product.priceTiers.map(tier =>
                `${tier.minQuantity}-${tier.maxQuantity || '∞'}: $${tier.price}`
            ).join('; '),
            'Status': product.status,
            'Featured': product.isFeatured ? 'Yes' : 'No',
            'Average Rating': product.averageRating,
            'Total Reviews': product.totalReviews,
            'Vendor': product.vendor?.companyName || product.vendor?.name,
            'Created At': product.createdAt,
        }));

        if (format === 'excel' || format === 'xlsx') {
            // Create Excel workbook
            const worksheet = XLSX.utils.json_to_sheet(exportData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');

            // Generate buffer
            const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', 'attachment; filename=products.xlsx');
            res.send(buffer);
        } else {
            // CSV format
            const worksheet = XLSX.utils.json_to_sheet(exportData);
            const csv = XLSX.utils.sheet_to_csv(worksheet);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=products.csv');
            res.send(csv);
        }
    } catch (error) {
        console.error('Export products error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Import products from CSV/Excel
exports.importProducts = async (req, res) => {
    try {
        const { file, format = 'csv' } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;

        if (userRole !== 'vendor' && userRole !== 'admin') {
            return res.status(403).json({ message: 'Only vendors and admins can import products' });
        }

        if (!file) {
            return res.status(400).json({ message: 'No file provided' });
        }

        let products = [];

        if (format === 'excel' || format === 'xlsx') {
            // Parse Excel file
            const buffer = Buffer.from(file, 'base64');
            const workbook = XLSX.read(buffer, { type: 'buffer' });
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            products = XLSX.utils.sheet_to_json(sheet);
        } else {
            // Parse CSV file
            const buffer = Buffer.from(file, 'base64');
            const stream = Readable.from(buffer);

            await new Promise((resolve, reject) => {
                stream
                    .pipe(csv())
                    .on('data', (row) => products.push(row))
                    .on('end', resolve)
                    .on('error', reject);
            });
        }

        // Validate and transform data
        const results = {
            success: 0,
            failed: 0,
            errors: [],
        };

        for (const row of products) {
            try {
                // Parse price tiers
                const priceTiers = row['Price Tiers']
                    ? row['Price Tiers'].split(';').map(tier => {
                        const [range, price] = tier.split(':');
                        const [minQuantity, maxQuantity] = range.split('-');
                        return {
                            minQuantity: parseInt(minQuantity),
                            maxQuantity: maxQuantity === '∞' ? null : parseInt(maxQuantity),
                            price: parseFloat(price.replace('$', '')),
                        };
                    })
                    : [];

                const productData = {
                    name: row['Name'],
                    description: row['Description'],
                    category: row['Category'],
                    sku: row['SKU'],
                    brand: row['Brand'],
                    stock: parseInt(row['Stock']),
                    moq: parseInt(row['MOQ']),
                    priceTiers,
                    vendor: userRole === 'vendor' ? userId : row['Vendor ID'],
                    status: row['Status'] || 'pending',
                    isFeatured: row['Featured']?.toLowerCase() === 'yes',
                };

                // If Product ID exists, update; otherwise create
                if (row['Product ID']) {
                    await Product.findByIdAndUpdate(row['Product ID'], productData);
                } else {
                    await Product.create(productData);
                }

                results.success++;
            } catch (error) {
                results.failed++;
                results.errors.push({
                    row: row['Name'] || 'Unknown',
                    error: error.message,
                });
            }
        }

        res.json({
            message: 'Import completed',
            results,
        });
    } catch (error) {
        console.error('Import products error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Download sample template
exports.downloadTemplate = async (req, res) => {
    try {
        const { format = 'csv' } = req.query;

        const sampleData = [
            {
                'Product ID': '',
                'Name': 'Sample Product',
                'Description': 'Product description here',
                'Category': 'Electronics',
                'SKU': 'SKU-001',
                'Brand': 'Brand Name',
                'Stock': 100,
                'MOQ': 10,
                'Price Tiers': '1-50: $10; 51-100: $9; 101-500: $8',
                'Status': 'pending',
                'Featured': 'No',
            }
        ];

        if (format === 'excel' || format === 'xlsx') {
            const worksheet = XLSX.utils.json_to_sheet(sampleData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');

            const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', 'attachment; filename=product-template.xlsx');
            res.send(buffer);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(sampleData);
            const csv = XLSX.utils.sheet_to_csv(worksheet);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=product-template.csv');
            res.send(csv);
        }
    } catch (error) {
        console.error('Download template error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Export orders
exports.exportOrders = async (req, res) => {
    try {
        const Order = require('../models/Order');
        const { format = 'csv', startDate, endDate } = req.query;
        const userId = req.user.id;
        const userRole = req.user.role;

        let query = {};

        if (userRole === 'vendor') {
            query.vendor = userId;
        } else if (userRole === 'buyer') {
            query.buyer = userId;
        }

        if (startDate && endDate) {
            query.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate),
            };
        }

        const orders = await Order.find(query)
            .populate('buyer', 'name companyName')
            .populate('vendor', 'name companyName')
            .lean();

        const exportData = orders.map(order => ({
            'Order Number': order.orderNumber,
            'Buyer': order.buyer?.companyName || order.buyer?.name,
            'Vendor': order.vendor?.companyName || order.vendor?.name,
            'Total Amount': order.totalAmount,
            'Status': order.status,
            'Payment Status': order.paymentStatus,
            'Payment Method': order.paymentMethod,
            'Items Count': order.items.length,
            'Created At': order.createdAt,
            'Delivery Date': order.deliveryDate,
        }));

        if (format === 'excel' || format === 'xlsx') {
            const worksheet = XLSX.utils.json_to_sheet(exportData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Orders');

            const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', 'attachment; filename=orders.xlsx');
            res.send(buffer);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(exportData);
            const csv = XLSX.utils.sheet_to_csv(worksheet);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=orders.csv');
            res.send(csv);
        }
    } catch (error) {
        console.error('Export orders error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Export customers (Admin only)
exports.exportCustomers = async (req, res) => {
    try {
        const { format = 'csv' } = req.query;
        const User = require('../models/User');

        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin access required' });
        }

        const customers = await User.find({ role: 'buyer' }).select('-password -resetPasswordToken').lean();
        const exportData = customers.map(customer => ({
            'Customer ID': customer._id,
            'Name': customer.name,
            'Email': customer.email,
            'Phone': customer.phone,
            'Company': customer.companyName,
            'Verified': customer.isVerified ? 'Yes' : 'No',
            'Created At': customer.createdAt
        }));

        if (format === 'excel' || format === 'xlsx') {
            const worksheet = XLSX.utils.json_to_sheet(exportData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers');
            const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', 'attachment; filename=customers.xlsx');
            res.send(buffer);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(exportData);
            const csv = XLSX.utils.sheet_to_csv(worksheet);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=customers.csv');
            res.send(csv);
        }
    } catch (error) {
        console.error('Export customers error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
