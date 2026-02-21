const twilio = require('twilio');

class SMSService {
    constructor() {
        this.client = null;
        this.fromNumber = process.env.TWILIO_PHONE_NUMBER;

        // Initialize Twilio client if credentials are available
        if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
            this.client = twilio(
                process.env.TWILIO_ACCOUNT_SID,
                process.env.TWILIO_AUTH_TOKEN
            );
            console.log('✅ Twilio SMS Service initialized');
        } else {
            console.warn('⚠️ Twilio credentials not found. SMS notifications will be logged only.');
        }
    }

    /**
     * Send SMS message
     */
    async sendSMS(to, message) {
        try {
            // Validate phone number format
            if (!to || !to.match(/^\+?[1-9]\d{1,14}$/)) {
                throw new Error('Invalid phone number format. Use E.164 format (e.g., +1234567890)');
            }

            // If Twilio is not configured, just log
            if (!this.client) {
                console.log(`📱 [SMS SIMULATION] To: ${to}, Message: ${message.substring(0, 50)}...`);
                return { success: true, simulated: true };
            }

            const result = await this.client.messages.create({
                body: message,
                from: this.fromNumber,
                to: to
            });

            console.log(`✅ SMS sent to ${to}, SID: ${result.sid}`);
            return {
                success: true,
                sid: result.sid,
                status: result.status
            };
        } catch (error) {
            console.error(`❌ Failed to send SMS to ${to}:`, error.message);
            throw error;
        }
    }

    /**
     * Send order confirmation SMS
     */
    async sendOrderConfirmationSMS(phone, orderNumber, totalAmount, currency) {
        const message = `Your order ${orderNumber} has been confirmed! Total: ${currency} ${totalAmount}. Track your order at ${process.env.FRONTEND_URL}/orders/${orderNumber}`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send order shipped SMS
     */
    async sendOrderShippedSMS(phone, orderNumber, trackingNumber) {
        const message = `Great news! Your order ${orderNumber} has been shipped. Tracking number: ${trackingNumber}. Track at ${process.env.FRONTEND_URL}/orders/${orderNumber}`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send order delivered SMS
     */
    async sendOrderDeliveredSMS(phone, orderNumber) {
        const message = `Your order ${orderNumber} has been delivered! Hope you enjoy your purchase. Rate your experience at ${process.env.FRONTEND_URL}/orders/${orderNumber}/review`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send payment confirmation SMS
     */
    async sendPaymentConfirmationSMS(phone, orderNumber, amount, currency, paymentMethod) {
        const message = `Payment received! ${currency} ${amount} via ${paymentMethod} for order ${orderNumber}. Thank you for your business!`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send payment failed SMS
     */
    async sendPaymentFailedSMS(phone, orderNumber, amount, currency) {
        const message = `Payment of ${currency} ${amount} for order ${orderNumber} failed. Please update your payment method at ${process.env.FRONTEND_URL}/orders/${orderNumber}/payment`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send RFQ received SMS (to vendor)
     */
    async sendRFQReceivedSMS(phone, rfqNumber, productName) {
        const message = `New quote request ${rfqNumber} for ${productName}. Respond at ${process.env.FRONTEND_URL}/vendor/rfqs/${rfqNumber}`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send quote received SMS (to buyer)
     */
    async sendQuoteReceivedSMS(phone, rfqNumber, vendorName, amount, currency) {
        const message = `${vendorName} sent you a quote for RFQ ${rfqNumber}: ${currency} ${amount}. View at ${process.env.FRONTEND_URL}/rfqs/${rfqNumber}`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send low stock alert SMS (to vendor)
     */
    async sendLowStockAlertSMS(phone, productName, currentStock, threshold) {
        const message = `⚠️ Low stock alert! ${productName} is down to ${currentStock} units (threshold: ${threshold}). Restock soon!`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send order cancelled SMS
     */
    async sendOrderCancelledSMS(phone, orderNumber, reason) {
        const message = `Your order ${orderNumber} has been cancelled. Reason: ${reason}. Refund will be processed within 5-7 business days.`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send return approved SMS
     */
    async sendReturnApprovedSMS(phone, returnNumber, orderNumber) {
        const message = `Your return request ${returnNumber} for order ${orderNumber} has been approved. Ship the items back for a full refund.`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send 2FA code SMS
     */
    async send2FASMS(phone, code) {
        const message = `Your verification code is: ${code}. Valid for 10 minutes. Do not share this code with anyone.`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send password reset SMS
     */
    async sendPasswordResetSMS(phone, code) {
        const message = `Your password reset code is: ${code}. Valid for 1 hour. If you didn't request this, please ignore.`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send bulk SMS (for marketing campaigns)
     */
    async sendBulkSMS(phoneNumbers, message) {
        const results = [];
        for (const phone of phoneNumbers) {
            try {
                const result = await this.sendSMS(phone, message);
                results.push({ phone, success: true, ...result });
            } catch (error) {
                results.push({ phone, success: false, error: error.message });
            }
            // Add delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        return results;
    }

    /**
     * Send shipment delayed SMS
     */
    async sendShipmentDelayedSMS(phone, orderNumber, newEstimatedDate) {
        const message = `Update on order ${orderNumber}: Shipment is delayed. New estimated delivery: ${newEstimatedDate}. We apologize for the inconvenience.`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send vendor verification SMS
     */
    async sendVendorVerificationSMS(phone, vendorName) {
        const message = `Congratulations ${vendorName}! Your vendor account has been verified. Start listing products at ${process.env.FRONTEND_URL}/vendor/products`;
        return this.sendSMS(phone, message);
    }

    /**
     * Send support ticket update SMS
     */
    async sendSupportTicketUpdateSMS(phone, ticketNumber, status) {
        const message = `Your support ticket ${ticketNumber} has been updated to: ${status}. View details at ${process.env.FRONTEND_URL}/support/tickets/${ticketNumber}`;
        return this.sendSMS(phone, message);
    }
}

// Create singleton instance
const smsService = new SMSService();

module.exports = smsService;
