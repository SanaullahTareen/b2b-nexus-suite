const { Anomaly, DetectionHistory, MLModelConfig } = require('../models/Anomaly');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Invoice = require('../models/Invoice');
const User = require('../models/User');

class AnomalyDetectionService {

    // Price Spike Detection
    async detectPriceSpike(productId, currentPrice) {
        try {
            const product = await Product.findById(productId);
            if (!product) return null;

            // Get historical prices (last 30 days)
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

            const historicalOrders = await Order.find({
                'items.product': productId,
                createdAt: { $gte: thirtyDaysAgo }
            }).select('items.unitPrice createdAt');

            const prices = [];
            historicalOrders.forEach(order => {
                order.items.forEach(item => {
                    if (item.product.toString() === productId.toString()) {
                        prices.push(item.unitPrice);
                    }
                });
            });

            if (prices.length === 0) return null;

            // Calculate statistics
            const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
            const variance = prices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / prices.length;
            const stdDev = Math.sqrt(variance);
            const deviation = ((currentPrice - mean) / mean) * 100;

            // Detect anomaly if price is more than 2 standard deviations away
            const threshold = 2;
            if (Math.abs(currentPrice - mean) > threshold * stdDev) {
                const anomaly = await Anomaly.create({
                    type: 'price_spike',
                    severity: deviation > 50 ? 'critical' : deviation > 30 ? 'high' : 'medium',
                    entityType: 'product',
                    entityId: productId,
                    title: `Price Spike Detected: ${product.name}`,
                    description: `Current price $${currentPrice} deviates ${deviation.toFixed(2)}% from historical average`,
                    detectedValue: currentPrice,
                    expectedValue: mean,
                    deviation: deviation,
                    confidence: 0.85,
                    mlModel: {
                        name: 'price_spike_detector',
                        version: '1.0.0',
                        features: ['historical_price', 'moving_average', 'standard_deviation']
                    },
                    impact: {
                        financial: Math.abs(currentPrice - mean),
                        operational: 'May indicate supply chain disruption',
                        reputational: 'Could affect customer trust'
                    },
                    indicators: [
                        {
                            key: 'price_deviation',
                            value: deviation,
                            threshold: 20,
                            breached: Math.abs(deviation) > 20
                        },
                        {
                            key: 'std_dev_multiplier',
                            value: Math.abs(currentPrice - mean) / stdDev,
                            threshold: 2,
                            breached: true
                        }
                    ],
                    recommendations: [
                        {
                            action: 'Review supplier pricing',
                            priority: 'high',
                            estimatedImpact: 'Prevent customer loss'
                        },
                        {
                            action: 'Check for market-wide price changes',
                            priority: 'medium',
                            estimatedImpact: 'Validate if anomaly is justified'
                        }
                    ]
                });

                // Record detection history
                await DetectionHistory.create({
                    anomalyType: 'price_spike',
                    entityType: 'product',
                    entityId: productId,
                    features: { mean, stdDev, currentPrice },
                    score: Math.abs(deviation),
                    threshold: 20,
                    triggered: true
                });

                return anomaly;
            }

            return null;
        } catch (error) {
            console.error('Price spike detection error:', error);
            throw error;
        }
    }

    // Fraud Detection
    async detectFraud(orderId) {
        try {
            const order = await Order.findById(orderId).populate('buyer supplier');
            if (!order) return null;

            const fraudIndicators = [];
            let fraudScore = 0;

            // Check 1: Unusual order volume
            const avgOrderValue = await Order.aggregate([
                { $match: { buyer: order.buyer._id, status: 'delivered' } },
                { $group: { _id: null, avgTotal: { $avg: '$total' } } }
            ]);

            if (avgOrderValue.length > 0) {
                const avg = avgOrderValue[0].avgTotal;
                if (order.total > avg * 3) {
                    fraudScore += 30;
                    fraudIndicators.push({
                        key: 'order_value',
                        value: order.total,
                        threshold: avg * 3,
                        breached: true
                    });
                }
            }

            // Check 2: New supplier with large order
            const supplierOrderCount = await Order.countDocuments({
                buyer: order.buyer._id,
                supplier: order.supplier._id,
                status: { $in: ['delivered', 'completed'] }
            });

            if (supplierOrderCount === 0 && order.total > 10000) {
                fraudScore += 25;
                fraudIndicators.push({
                    key: 'new_supplier_large_order',
                    value: supplierOrderCount,
                    threshold: 0,
                    breached: true
                });
            }

            // Check 3: Rapid consecutive orders
            const recentOrders = await Order.countDocuments({
                buyer: order.buyer._id,
                createdAt: { $gte: new Date(Date.now() - 3600000) } // last hour
            });

            if (recentOrders > 5) {
                fraudScore += 20;
                fraudIndicators.push({
                    key: 'rapid_orders',
                    value: recentOrders,
                    threshold: 5,
                    breached: true
                });
            }

            // Check 4: Unusual shipping address
            if (order.shippingAddress?.country !== order.buyer.address?.country) {
                fraudScore += 15;
                fraudIndicators.push({
                    key: 'address_mismatch',
                    value: true,
                    threshold: false,
                    breached: true
                });
            }

            // Check 5: Payment method risk
            if (order.paymentMethod === 'bank_transfer' && order.total > 50000) {
                fraudScore += 10;
                fraudIndicators.push({
                    key: 'high_value_wire_transfer',
                    value: order.total,
                    threshold: 50000,
                    breached: true
                });
            }

            // Create anomaly if fraud score exceeds threshold
            if (fraudScore >= 50) {
                const severity = fraudScore >= 80 ? 'critical' : fraudScore >= 65 ? 'high' : 'medium';

                const anomaly = await Anomaly.create({
                    type: 'fraud',
                    severity,
                    entityType: 'order',
                    entityId: orderId,
                    title: `Potential Fraud Detected: Order #${order.orderNumber}`,
                    description: `Fraud risk score: ${fraudScore}/100. Multiple suspicious indicators detected.`,
                    detectedValue: fraudScore,
                    expectedValue: 0,
                    deviation: fraudScore,
                    confidence: fraudScore / 100,
                    mlModel: {
                        name: 'fraud_detector',
                        version: '2.0.0',
                        features: ['order_value', 'supplier_history', 'order_frequency', 'address_validation', 'payment_method']
                    },
                    impact: {
                        financial: order.total,
                        operational: 'May require immediate order hold',
                        reputational: 'Potential chargebacks or disputes'
                    },
                    indicators: fraudIndicators,
                    recommendations: [
                        {
                            action: 'Hold order for manual review',
                            priority: 'critical',
                            estimatedImpact: 'Prevent fraudulent transaction'
                        },
                        {
                            action: 'Contact buyer for verification',
                            priority: 'high',
                            estimatedImpact: 'Confirm legitimacy'
                        },
                        {
                            action: 'Review payment method details',
                            priority: 'high',
                            estimatedImpact: 'Validate payment source'
                        }
                    ]
                });

                await DetectionHistory.create({
                    anomalyType: 'fraud',
                    entityType: 'order',
                    entityId: orderId,
                    features: { fraudScore, indicators: fraudIndicators.length },
                    score: fraudScore,
                    threshold: 50,
                    triggered: true
                });

                return anomaly;
            }

            return null;
        } catch (error) {
            console.error('Fraud detection error:', error);
            throw error;
        }
    }

    // Delivery Risk Prediction
    async predictDeliveryRisk(orderId) {
        try {
            const order = await Order.findById(orderId).populate('supplier');
            if (!order) return null;

            let riskScore = 0;
            const riskIndicators = [];

            // Factor 1: Supplier reliability
            const supplierOrders = await Order.find({
                supplier: order.supplier._id,
                status: { $in: ['delivered', 'delayed', 'cancelled'] }
            });

            if (supplierOrders.length > 0) {
                const delayedOrders = supplierOrders.filter(o => o.status === 'delayed').length;
                const delayRate = (delayedOrders / supplierOrders.length) * 100;

                if (delayRate > 20) {
                    riskScore += 30;
                    riskIndicators.push({
                        key: 'supplier_delay_rate',
                        value: delayRate,
                        threshold: 20,
                        breached: true
                    });
                }
            }

            // Factor 2: Order complexity
            if (order.items.length > 10) {
                riskScore += 15;
                riskIndicators.push({
                    key: 'order_complexity',
                    value: order.items.length,
                    threshold: 10,
                    breached: true
                });
            }

            // Factor 3: Delivery distance/international shipping
            if (order.shippingAddress?.country !== order.supplier.address?.country) {
                riskScore += 20;
                riskIndicators.push({
                    key: 'international_shipping',
                    value: true,
                    threshold: false,
                    breached: true
                });
            }

            // Factor 4: Seasonal demand
            const currentMonth = new Date().getMonth();
            const peakMonths = [10, 11, 0]; // Nov, Dec, Jan
            if (peakMonths.includes(currentMonth)) {
                riskScore += 15;
                riskIndicators.push({
                    key: 'peak_season',
                    value: currentMonth,
                    threshold: null,
                    breached: true
                });
            }

            // Factor 5: Stock availability
            const stockIssues = order.items.filter(item => item.quantity > 100).length;
            if (stockIssues > 0) {
                riskScore += 20;
                riskIndicators.push({
                    key: 'high_quantity_items',
                    value: stockIssues,
                    threshold: 0,
                    breached: true
                });
            }

            if (riskScore >= 40) {
                const severity = riskScore >= 70 ? 'high' : riskScore >= 50 ? 'medium' : 'low';

                const anomaly = await Anomaly.create({
                    type: 'delivery_risk',
                    severity,
                    entityType: 'order',
                    entityId: orderId,
                    title: `Delivery Risk Alert: Order #${order.orderNumber}`,
                    description: `Predicted delivery risk score: ${riskScore}/100`,
                    detectedValue: riskScore,
                    expectedValue: 20,
                    deviation: riskScore - 20,
                    confidence: 0.78,
                    mlModel: {
                        name: 'delivery_risk_predictor',
                        version: '1.5.0',
                        features: ['supplier_history', 'order_complexity', 'shipping_distance', 'seasonal_factors', 'stock_availability']
                    },
                    impact: {
                        financial: order.total * 0.1,
                        operational: 'May cause customer dissatisfaction',
                        reputational: 'Could impact vendor rating'
                    },
                    indicators: riskIndicators,
                    recommendations: [
                        {
                            action: 'Add buffer time to delivery estimate',
                            priority: 'high',
                            estimatedImpact: 'Set realistic expectations'
                        },
                        {
                            action: 'Enable proactive tracking notifications',
                            priority: 'medium',
                            estimatedImpact: 'Keep customer informed'
                        },
                        {
                            action: 'Consider backup suppliers',
                            priority: 'medium',
                            estimatedImpact: 'Mitigate risk'
                        }
                    ]
                });

                await DetectionHistory.create({
                    anomalyType: 'delivery_risk',
                    entityType: 'order',
                    entityId: orderId,
                    features: { riskScore, indicators: riskIndicators.length },
                    score: riskScore,
                    threshold: 40,
                    triggered: true
                });

                return anomaly;
            }

            return null;
        } catch (error) {
            console.error('Delivery risk prediction error:', error);
            throw error;
        }
    }

    // Volume Anomaly Detection
    async detectVolumeAnomaly(userId, orderTotal) {
        try {
            const user = await User.findById(userId);
            if (!user) return null;

            // Get historical order values
            const historicalOrders = await Order.find({
                buyer: userId,
                status: { $in: ['delivered', 'completed'] }
            }).select('total').sort({ createdAt: -1 }).limit(20);

            if (historicalOrders.length < 5) return null; // Not enough history

            const orderTotals = historicalOrders.map(o => o.total);
            const mean = orderTotals.reduce((a, b) => a + b, 0) / orderTotals.length;
            const stdDev = Math.sqrt(
                orderTotals.reduce((sum, total) => sum + Math.pow(total - mean, 2), 0) / orderTotals.length
            );

            const deviation = ((orderTotal - mean) / mean) * 100;

            if (Math.abs(orderTotal - mean) > 2.5 * stdDev) {
                const anomaly = await Anomaly.create({
                    type: 'volume_anomaly',
                    severity: Math.abs(deviation) > 100 ? 'high' : 'medium',
                    entityType: 'customer',
                    entityId: userId,
                    title: `Order Volume Anomaly: ${user.businessName}`,
                    description: `Order total $${orderTotal} is ${deviation.toFixed(2)}% different from average`,
                    detectedValue: orderTotal,
                    expectedValue: mean,
                    deviation,
                    confidence: 0.82,
                    mlModel: {
                        name: 'volume_anomaly_detector',
                        version: '1.0.0',
                        features: ['historical_orders', 'moving_average', 'z_score']
                    },
                    indicators: [
                        {
                            key: 'deviation_percentage',
                            value: Math.abs(deviation),
                            threshold: 50,
                            breached: Math.abs(deviation) > 50
                        }
                    ],
                    recommendations: [
                        {
                            action: 'Verify order legitimacy',
                            priority: 'medium',
                            estimatedImpact: 'Ensure genuine business need'
                        }
                    ]
                });

                return anomaly;
            }

            return null;
        } catch (error) {
            console.error('Volume anomaly detection error:', error);
            throw error;
        }
    }

    // Get all anomalies with filters
    async getAnomalies(filters = {}) {
        const query = {};

        if (filters.type) query.type = filters.type;
        if (filters.severity) query.severity = filters.severity;
        if (filters.status) query.status = filters.status;
        if (filters.entityType) query.entityType = filters.entityType;

        if (filters.startDate || filters.endDate) {
            query.createdAt = {};
            if (filters.startDate) query.createdAt.$gte = new Date(filters.startDate);
            if (filters.endDate) query.createdAt.$lte = new Date(filters.endDate);
        }

        return await Anomaly.find(query)
            .populate('investigation.assignedTo', 'name email')
            .sort({ createdAt: -1 })
            .limit(filters.limit || 100);
    }

    // Get anomaly statistics
    async getAnomalyStats(days = 30) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        const stats = await Anomaly.aggregate([
            { $match: { createdAt: { $gte: startDate } } },
            {
                $group: {
                    _id: '$type',
                    count: { $sum: 1 },
                    critical: { $sum: { $cond: [{ $eq: ['$severity', 'critical'] }, 1, 0] } },
                    high: { $sum: { $cond: [{ $eq: ['$severity', 'high'] }, 1, 0] } },
                    resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
                    avgConfidence: { $avg: '$confidence' }
                }
            }
        ]);

        return stats;
    }
}

module.exports = new AnomalyDetectionService();
