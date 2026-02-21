// Swagger/OpenAPI configuration
const swaggerJsDoc = require('swagger-jsdoc');

const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'B2B Platform API',
            version: '1.0.0',
            description: 'Comprehensive B2B E-commerce Platform API Documentation',
            contact: {
                name: 'API Support',
                email: 'support@b2bplatform.com',
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT',
            },
        },
        servers: [
            {
                url: 'http://localhost:5000',
                description: 'Development server',
            },
            {
                url: 'https://api.b2bplatform.com',
                description: 'Production server',
            },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                },
            },
            schemas: {
                User: {
                    type: 'object',
                    properties: {
                        _id: { type: 'string' },
                        name: { type: 'string' },
                        email: { type: 'string' },
                        role: { type: 'string', enum: ['admin', 'vendor', 'buyer'] },
                        phone: { type: 'string' },
                        companyName: { type: 'string' },
                        createdAt: { type: 'string', format: 'date-time' },
                    },
                },
                Product: {
                    type: 'object',
                    properties: {
                        _id: { type: 'string' },
                        name: { type: 'string' },
                        description: { type: 'string' },
                        category: { type: 'string' },
                        images: { type: 'array', items: { type: 'string' } },
                        video: { type: 'string' },
                        priceTiers: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    minQuantity: { type: 'number' },
                                    maxQuantity: { type: 'number' },
                                    price: { type: 'number' },
                                },
                            },
                        },
                        stock: { type: 'number' },
                        moq: { type: 'number' },
                        vendor: { type: 'string' },
                        createdAt: { type: 'string', format: 'date-time' },
                    },
                },
                Order: {
                    type: 'object',
                    properties: {
                        _id: { type: 'string' },
                        orderNumber: { type: 'string' },
                        buyer: { type: 'string' },
                        vendor: { type: 'string' },
                        items: { type: 'array' },
                        totalAmount: { type: 'number' },
                        status: { type: 'string' },
                        paymentStatus: { type: 'string' },
                        createdAt: { type: 'string', format: 'date-time' },
                    },
                },
                Error: {
                    type: 'object',
                    properties: {
                        message: { type: 'string' },
                        error: { type: 'string' },
                    },
                },
            },
        },
        security: [{ bearerAuth: [] }],
    },
    apis: ['./src/routes/*.js'], // Path to API routes
};

const swaggerSpec = swaggerJsDoc(swaggerOptions);

module.exports = swaggerSpec;
