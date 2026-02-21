# Integration & API Features Implementation

## Table of Contents
1. [REST API Documentation](#rest-api-documentation)
2. [Webhook System](#webhook-system)
3. [Import/Export Functionality](#importexport-functionality)
4. [Third-Party Integrations](#third-party-integrations)

---

## REST API Documentation

### Swagger/OpenAPI Integration

**Location**: `backend/src/config/swagger.js`

**Access**: Navigate to `http://localhost:5000/api-docs` to view interactive API documentation

**Features**:
- Complete API reference with request/response schemas
- Try-it-out functionality for testing endpoints
- Authentication support with JWT Bearer tokens
- Organized by tags (Auth, Products, Orders, Payments, etc.)

**Schemas Defined**:
- User
- Product
- Order
- Payment
- Webhook
- Error responses

**Security**: All protected routes require Bearer token authentication

### API Endpoints Overview

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token

#### Products
- `GET /api/products` - List all products
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create product (vendor)
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

#### Import/Export
- `GET /api/import-export/products/export` - Export products (CSV/Excel)
- `POST /api/import-export/products/import` - Import products (CSV/Excel)
- `GET /api/import-export/products/template` - Download template
- `GET /api/import-export/orders/export` - Export orders

---

## Webhook System

### Overview
Webhooks allow external systems to receive real-time notifications when events occur in your B2B platform.

**Location**: `backend/src/models/Webhook.js`, `backend/src/controllers/webhookController.js`

### Supported Events

```javascript
[
  'order.created',
  'order.updated',
  'order.cancelled',
  'order.completed',
  'payment.success',
  'payment.failed',
  'product.created',
  'product.updated',
  'product.deleted',
  'shipment.created',
  'shipment.updated',
  'shipment.delivered',
  'rfq.created',
  'rfq.responded',
  'quote.created',
  'quote.accepted',
  'quote.rejected',
  'user.registered',
  'vendor.verified',
]
```

### Webhook Management API

#### Create Webhook
```http
POST /api/webhooks
Authorization: Bearer {token}

{
  "name": "Order Notifications",
  "url": "https://your-server.com/webhooks/orders",
  "events": ["order.created", "order.updated"]
}

Response:
{
  "message": "Webhook created successfully",
  "webhook": {...},
  "secret": "generated-secret-key-store-this-safely"
}
```

#### List Webhooks
```http
GET /api/webhooks
Authorization: Bearer {token}
```

#### Update Webhook
```http
PUT /api/webhooks/:id
Authorization: Bearer {token}

{
  "isActive": false
}
```

#### Delete Webhook
```http
DELETE /api/webhooks/:id
Authorization: Bearer {token}
```

#### Toggle Active Status
```http
PATCH /api/webhooks/:id/toggle
Authorization: Bearer {token}
```

#### View Webhook Logs
```http
GET /api/webhooks/:id/logs?page=1&limit=50
Authorization: Bearer {token}
```

#### Test Webhook
```http
POST /api/webhooks/:id/test
Authorization: Bearer {token}
```

#### Regenerate Secret
```http
POST /api/webhooks/:id/regenerate-secret
Authorization: Bearer {token}
```

### Webhook Payload Format

```javascript
{
  "event": "order.created",
  "payload": {
    // Event-specific data
    "orderId": "123",
    "orderNumber": "ORD-2024-0001",
    "totalAmount": 5000,
    // ... other fields
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Webhook Signature Verification

All webhook requests include an `X-Webhook-Signature` header containing an HMAC SHA256 signature.

**Verify in your endpoint**:

```javascript
const crypto = require('crypto');

function verifyWebhookSignature(payload, signature, secret) {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');
    
  return signature === expectedSignature;
}
```

### Retry Logic

- **Automatic Retries**: Failed webhooks are retried up to 3 times
- **Exponential Backoff**: Delays increase exponentially (2^n seconds)
- **Logging**: All attempts are logged in `WebhookLog` collection

### Triggering Webhooks

**In your controllers**:

```javascript
const { webhookService } = require('../models/Webhook');

// After creating an order
await webhookService.trigger('order.created', {
  orderId: order._id,
  orderNumber: order.orderNumber,
  buyer: order.buyer,
  totalAmount: order.totalAmount,
});
```

---

## Import/Export Functionality

### Product Import

**Location**: `backend/src/controllers/importExportController.js`

#### Export Products
```http
GET /api/import-export/products/export?format=csv
GET /api/import-export/products/export?format=xlsx
Authorization: Bearer {token}
```

**Exported Fields**:
- Product ID
- Name
- Description
- Category
- SKU
- Brand
- Stock
- MOQ
- Price Tiers (formatted: "1-50: $10; 51-100: $9")
- Status
- Featured
- Average Rating
- Total Reviews
- Vendor
- Created At

#### Download Template
```http
GET /api/import-export/products/template?format=csv
GET /api/import-export/products/template?format=xlsx
```

Downloads a sample template with proper formatting for importing products.

#### Import Products
```http
POST /api/import-export/products/import
Authorization: Bearer {token}

{
  "file": "base64-encoded-file-content",
  "format": "csv" // or "xlsx"
}

Response:
{
  "message": "Import completed",
  "results": {
    "success": 45,
    "failed": 2,
    "errors": [
      {
        "row": "Product Name",
        "error": "Missing required field: SKU"
      }
    ]
  }
}
```

**Import Behavior**:
- If `Product ID` exists in CSV: **Updates** existing product
- If `Product ID` is empty: **Creates** new product
- Validates all fields before import
- Returns detailed error messages for failed rows

### Order Export

```http
GET /api/import-export/orders/export?format=csv&startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer {token}
```

**Exported Fields**:
- Order Number
- Buyer
- Vendor
- Total Amount
- Status
- Payment Status
- Payment Method
- Items Count
- Created At
- Delivery Date

---

## Third-Party Integrations

### Payment Gateways

#### Stripe
**Location**: `backend/src/controllers/paymentController.js`

```javascript
// Create payment intent
POST /api/payments/create-intent

{
  "orderId": "order-id",
  "currency": "USD"
}

// Confirm payment
POST /api/payments/confirm

{
  "paymentIntentId": "pi_xxxxx",
  "orderId": "order-id"
}
```

**Environment Variables Required**:
```
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
```

#### COD (Cash on Delivery)
```javascript
POST /api/payments/cod

{
  "orderId": "order-id"
}
```

#### Payment Terms (Net 30/60/90)
```javascript
POST /api/payments/payment-terms

{
  "orderId": "order-id",
  "paymentTerms": "net_30" // or net_60, net_90
}
```

### Email Service (Nodemailer)

**Location**: `backend/src/services/notificationService.js`

**Environment Variables Required**:
```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

**Available Email Notifications**:
- Order confirmation
- Shipment tracking
- Quote notifications
- Low stock alerts
- Payment confirmations
- Email verification
- Password reset

### SMS Integration (Placeholder)

**Location**: `backend/src/services/notificationService.js`

Ready for integration with Twilio, SNS, or other SMS providers.

```javascript
// Add to notificationService.js:
const twilio = require('twilio');
const client = twilio(accountSid, authToken);

await client.messages.create({
  body: 'Your order has been shipped!',
  from: '+1234567890',
  to: user.phone
});
```

### Shipping Providers (Ready for Integration)

**Location**: `backend/src/controllers/shippingController.js`

**Prepared for**:
- FedEx API
- UPS API
- DHL API
- USPS API

Current implementation includes:
- Shipping cost calculation (base + per kg)
- Multiple shipping methods
- Address management
- Tracking number storage

**To integrate real tracking**:
```javascript
// Add to shipmentController.js
const axios = require('axios');

async function getTrackingInfo(trackingNumber, carrier) {
  const response = await axios.get(
    `https://api.${carrier}.com/tracking/${trackingNumber}`,
    {
      headers: {
        'Authorization': `Bearer ${process.env.CARRIER_API_KEY}`
      }
    }
  );
  return response.data;
}
```

### ERP/Accounting Software Integration

**Webhook-based approach** (recommended):
1. Create webhook in your B2B platform
2. Point it to your ERP system
3. Listen for events: `order.created`, `payment.success`
4. Process in your ERP accordingly

**Direct API approach**:
```javascript
// Add to orderController.js after order creation
const erpResponse = await axios.post(
  process.env.ERP_API_URL,
  {
    orderNumber: order.orderNumber,
    customer: buyer,
    items: order.items,
    total: order.totalAmount,
  },
  {
    headers: {
      'Authorization': `Bearer ${process.env.ERP_API_KEY}`
    }
  }
);
```

---

## API Rate Limiting (Recommended)

**Install**:
```bash
npm install express-rate-limit
```

**Add to server.js**:
```javascript
const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

app.use('/api/', apiLimiter);
```

---

## API Security Best Practices

1. **Always use HTTPS in production**
2. **Validate webhook signatures**
3. **Store secrets in environment variables**
4. **Implement rate limiting**
5. **Use API keys for third-party access**
6. **Log all API requests for auditing**
7. **Sanitize user inputs**
8. **Use CORS properly**

---

## Testing Webhooks Locally

**Use ngrok to expose local server**:

```bash
# Install ngrok
npm install -g ngrok

# Expose port 5000
ngrok http 5000

# Use the ngrok URL as webhook endpoint
# Example: https://abc123.ngrok.io/webhooks/orders
```

---

## Monitoring & Debugging

### View Webhook Logs
```http
GET /api/webhooks/:id/logs?page=1&limit=50
```

### Check API Documentation
Visit: `http://localhost:5000/api-docs`

### Enable Debug Logging
```javascript
// In .env
NODE_ENV=development
DEBUG=true
```

---

## Dependencies Added

### Backend
```json
{
  "swagger-jsdoc": "^6.2.8",
  "swagger-ui-express": "^5.0.0",
  "axios": "^1.6.0",
  "xlsx": "^0.18.5",
  "csv-parser": "^3.0.0"
}
```

### Frontend
```json
{
  "next": "^14.0.0",
  "react": "^18.2.0"
}
```

---

## Next Steps

1. **Install dependencies**:
   ```bash
   cd backend
   npm install swagger-jsdoc swagger-ui-express axios xlsx csv-parser
   ```

2. **Set environment variables** in `.env`

3. **Start server**:
   ```bash
   npm start
   ```

4. **Access API docs**:
   ```
   http://localhost:5000/api-docs
   ```

5. **Create your first webhook**:
   - Login to get JWT token
   - POST to `/api/webhooks` with your endpoint URL
   - Store the returned secret safely

6. **Test import/export**:
   - Download template from `/api/import-export/products/template`
   - Fill with your product data
   - Import via `/api/import-export/products/import`

---

## Support

For issues or questions:
- Check API docs: `/api-docs`
- View webhook logs: `/api/webhooks/:id/logs`
- Enable debug mode in `.env`
