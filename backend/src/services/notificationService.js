const nodemailer = require('nodemailer');
const Notification = require('../models/Notification');

// Email transporter
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// @desc Send email notification
const sendEmail = async ({ to, subject, html, text }) => {
    try {
        await transporter.sendMail({
            from: process.env.EMAIL_FROM || 'noreply@b2bplatform.com',
            to,
            subject,
            html,
            text,
        });
        return { success: true };
    } catch (error) {
        console.error('Email sending failed:', error);
        return { success: false, error };
    }
};

// @desc Create in-app notification
const createNotification = async ({ user, title, message, type, relatedId, relatedModel }) => {
    try {
        const notification = await Notification.create({
            user,
            title,
            message,
            type,
            relatedId,
            relatedModel,
        });
        return notification;
    } catch (error) {
        console.error('Notification creation failed:', error);
        return null;
    }
};

// @desc Send order confirmation
const sendOrderConfirmation = async (order, user) => {
    const html = `
        <h1>Order Confirmation</h1>
        <p>Dear ${user.name},</p>
        <p>Your order has been confirmed!</p>
        <h3>Order Details:</h3>
        <ul>
            <li>Order ID: ${order._id}</li>
            <li>Total Amount: $${order.totalAmount}</li>
            <li>Status: ${order.status}</li>
        </ul>
        <p>Thank you for your purchase!</p>
    `;

    await sendEmail({
        to: user.email,
        subject: 'Order Confirmation',
        html,
    });

    await createNotification({
        user: user._id,
        title: 'Order Confirmed',
        message: `Your order #${order._id} has been confirmed`,
        type: 'order',
        relatedId: order._id,
        relatedModel: 'Order',
    });
};

// @desc Send shipment notification
const sendShipmentNotification = async (order, user) => {
    const html = `
        <h1>Order Shipped</h1>
        <p>Dear ${user.name},</p>
        <p>Your order has been shipped!</p>
        <h3>Tracking Information:</h3>
        <ul>
            <li>Order ID: ${order._id}</li>
            <li>Carrier: ${order.shippingDetails.carrier}</li>
            <li>Tracking Number: ${order.shippingDetails.trackingNumber}</li>
        </ul>
        <p>Estimated delivery: ${order.shippingDetails.estimatedDelivery}</p>
    `;

    await sendEmail({
        to: user.email,
        subject: 'Order Shipped',
        html,
    });

    await createNotification({
        user: user._id,
        title: 'Order Shipped',
        message: `Your order #${order._id} has been shipped`,
        type: 'shipping',
        relatedId: order._id,
        relatedModel: 'Order',
    });
};

// @desc Send quote received notification
const sendQuoteNotification = async (quote, buyer) => {
    const html = `
        <h1>New Quote Received</h1>
        <p>Dear ${buyer.name},</p>
        <p>You have received a new quote for your RFQ!</p>
        <h3>Quote Details:</h3>
        <ul>
            <li>Quote ID: ${quote._id}</li>
            <li>Total Cost: $${quote.pricing.totalCost}</li>
        </ul>
        <p>Please log in to review the quote.</p>
    `;

    await sendEmail({
        to: buyer.email,
        subject: 'New Quote Received',
        html,
    });

    await createNotification({
        user: buyer._id,
        title: 'New Quote Received',
        message: `You received a new quote for your RFQ`,
        type: 'quote',
        relatedId: quote._id,
        relatedModel: 'Quote',
    });
};

// @desc Send low stock alert
const sendLowStockAlert = async (product, vendor) => {
    const html = `
        <h1>Low Stock Alert</h1>
        <p>Dear ${vendor.name},</p>
        <p>Your product "${product.name}" is running low on stock.</p>
        <h3>Stock Details:</h3>
        <ul>
            <li>Product: ${product.name}</li>
            <li>Current Stock: ${product.stock}</li>
            <li>Threshold: ${product.lowStockThreshold}</li>
        </ul>
        <p>Please restock soon to avoid stockouts.</p>
    `;

    await sendEmail({
        to: vendor.email,
        subject: 'Low Stock Alert',
        html,
    });

    await createNotification({
        user: vendor._id,
        title: 'Low Stock Alert',
        message: `Product "${product.name}" is running low on stock`,
        type: 'system',
        relatedId: product._id,
        relatedModel: 'Product',
    });
};

// @desc Send payment confirmation
const sendPaymentConfirmation = async (payment, user, order) => {
    const html = `
        <h1>Payment Confirmed</h1>
        <p>Dear ${user.name},</p>
        <p>Your payment has been confirmed!</p>
        <h3>Payment Details:</h3>
        <ul>
            <li>Order ID: ${order._id}</li>
            <li>Amount Paid: $${payment.amount + payment.taxAmount}</li>
            <li>Payment Method: ${payment.paymentMethod}</li>
            <li>Transaction ID: ${payment.transactionId}</li>
        </ul>
        <p>Thank you for your payment!</p>
    `;

    await sendEmail({
        to: user.email,
        subject: 'Payment Confirmed',
        html,
    });

    await createNotification({
        user: user._id,
        title: 'Payment Confirmed',
        message: `Your payment for order #${order._id} has been confirmed`,
        type: 'payment',
        relatedId: payment._id,
        relatedModel: 'Payment',
    });
};

module.exports = {
    sendEmail,
    createNotification,
    sendOrderConfirmation,
    sendShipmentNotification,
    sendQuoteNotification,
    sendLowStockAlert,
    sendPaymentConfirmation,
};
