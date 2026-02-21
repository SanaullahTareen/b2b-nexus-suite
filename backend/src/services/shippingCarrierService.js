const axios = require('axios');

/**
 * Shipping Carrier Integration Service
 * Supports FedEx, UPS, DHL, and USPS
 */

class ShippingCarrierService {
    constructor() {
        this.carriers = {
            fedex: {
                name: 'FedEx',
                apiUrl: process.env.FEDEX_API_URL || 'https://apis.fedex.com',
                apiKey: process.env.FEDEX_API_KEY,
                apiSecret: process.env.FEDEX_API_SECRET,
                accountNumber: process.env.FEDEX_ACCOUNT_NUMBER
            },
            ups: {
                name: 'UPS',
                apiUrl: process.env.UPS_API_URL || 'https://onlinetools.ups.com/api',
                apiKey: process.env.UPS_API_KEY,
                username: process.env.UPS_USERNAME,
                password: process.env.UPS_PASSWORD,
                accountNumber: process.env.UPS_ACCOUNT_NUMBER
            },
            dhl: {
                name: 'DHL',
                apiUrl: process.env.DHL_API_URL || 'https://api-eu.dhl.com',
                apiKey: process.env.DHL_API_KEY,
                apiSecret: process.env.DHL_API_SECRET
            },
            usps: {
                name: 'USPS',
                apiUrl: process.env.USPS_API_URL || 'https://secure.shippingapis.com/ShippingAPI.dll',
                userId: process.env.USPS_USER_ID
            }
        };
    }

    /**
     * Track shipment with any carrier
     */
    async trackShipment(carrier, trackingNumber) {
        try {
            switch (carrier.toLowerCase()) {
                case 'fedex':
                    return await this.trackFedEx(trackingNumber);
                case 'ups':
                    return await this.trackUPS(trackingNumber);
                case 'dhl':
                    return await this.trackDHL(trackingNumber);
                case 'usps':
                    return await this.trackUSPS(trackingNumber);
                default:
                    return this.mockTracking(carrier, trackingNumber);
            }
        } catch (error) {
            console.error(`Error tracking ${carrier} shipment:`, error.message);
            return this.mockTracking(carrier, trackingNumber);
        }
    }

    /**
     * Track FedEx shipment
     */
    async trackFedEx(trackingNumber) {
        const config = this.carriers.fedex;

        if (!config.apiKey) {
            console.warn('FedEx API not configured, using mock data');
            return this.mockTracking('FedEx', trackingNumber);
        }

        try {
            // Get OAuth token first
            const authResponse = await axios.post(`${config.apiUrl}/oauth/token`, {
                grant_type: 'client_credentials',
                client_id: config.apiKey,
                client_secret: config.apiSecret
            });

            const token = authResponse.data.access_token;

            // Track shipment
            const response = await axios.post(
                `${config.apiUrl}/track/v1/trackingnumbers`,
                {
                    trackingInfo: [{
                        trackingNumberInfo: {
                            trackingNumber
                        }
                    }],
                    includeDetailedScans: true
                },
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const trackingData = response.data.output.completeTrackResults[0]?.trackResults[0];

            return {
                carrier: 'FedEx',
                trackingNumber,
                status: this.normalizeFedExStatus(trackingData?.latestStatusDetail?.code),
                statusDescription: trackingData?.latestStatusDetail?.description,
                location: {
                    city: trackingData?.latestStatusDetail?.scanLocation?.city,
                    state: trackingData?.latestStatusDetail?.scanLocation?.stateOrProvinceCode,
                    country: trackingData?.latestStatusDetail?.scanLocation?.countryCode
                },
                estimatedDelivery: trackingData?.dateAndTimes?.find(d => d.type === 'ESTIMATED_DELIVERY')?.dateTime,
                actualDelivery: trackingData?.dateAndTimes?.find(d => d.type === 'ACTUAL_DELIVERY')?.dateTime,
                events: trackingData?.scanEvents?.map(event => ({
                    date: event.date,
                    description: event.eventDescription,
                    location: `${event.scanLocation?.city}, ${event.scanLocation?.stateOrProvinceCode}`
                })) || []
            };
        } catch (error) {
            console.error('FedEx API error:', error.response?.data || error.message);
            return this.mockTracking('FedEx', trackingNumber);
        }
    }

    /**
     * Track UPS shipment
     */
    async trackUPS(trackingNumber) {
        const config = this.carriers.ups;

        if (!config.apiKey) {
            console.warn('UPS API not configured, using mock data');
            return this.mockTracking('UPS', trackingNumber);
        }

        try {
            const response = await axios.get(
                `${config.apiUrl}/track/v1/details/${trackingNumber}`,
                {
                    headers: {
                        'Username': config.username,
                        'Password': config.password,
                        'AccessLicenseNumber': config.apiKey,
                        'Content-Type': 'application/json'
                    },
                    params: {
                        locale: 'en_US',
                        returnSignature: 'false'
                    }
                }
            );

            const trackingData = response.data.trackResponse?.shipment?.[0];
            const pkg = trackingData?.package?.[0];

            return {
                carrier: 'UPS',
                trackingNumber,
                status: this.normalizeUPSStatus(pkg?.currentStatus?.code),
                statusDescription: pkg?.currentStatus?.description,
                location: {
                    city: pkg?.currentStatus?.location?.address?.city,
                    state: pkg?.currentStatus?.location?.address?.stateProvince,
                    country: pkg?.currentStatus?.location?.address?.country
                },
                estimatedDelivery: pkg?.deliveryDate?.[0]?.date,
                actualDelivery: pkg?.deliveryTime?.endTime,
                events: pkg?.activity?.map(event => ({
                    date: event.date,
                    time: event.time,
                    description: event.status?.description,
                    location: `${event.location?.address?.city}, ${event.location?.address?.stateProvince}`
                })) || []
            };
        } catch (error) {
            console.error('UPS API error:', error.response?.data || error.message);
            return this.mockTracking('UPS', trackingNumber);
        }
    }

    /**
     * Track DHL shipment
     */
    async trackDHL(trackingNumber) {
        const config = this.carriers.dhl;

        if (!config.apiKey) {
            console.warn('DHL API not configured, using mock data');
            return this.mockTracking('DHL', trackingNumber);
        }

        try {
            const response = await axios.get(
                `${config.apiUrl}/track/shipments`,
                {
                    headers: {
                        'DHL-API-Key': config.apiKey,
                        'Content-Type': 'application/json'
                    },
                    params: {
                        trackingNumber
                    }
                }
            );

            const shipment = response.data.shipments?.[0];
            const latestEvent = shipment?.events?.[0];

            return {
                carrier: 'DHL',
                trackingNumber,
                status: this.normalizeDHLStatus(shipment?.status?.statusCode),
                statusDescription: shipment?.status?.status,
                location: {
                    city: latestEvent?.location?.address?.addressLocality,
                    country: latestEvent?.location?.address?.countryCode
                },
                estimatedDelivery: shipment?.estimatedDeliveryDate,
                actualDelivery: shipment?.status?.statusCode === 'delivered' ? latestEvent?.timestamp : null,
                events: shipment?.events?.map(event => ({
                    date: event.timestamp,
                    description: event.description,
                    location: event.location?.address?.addressLocality
                })) || []
            };
        } catch (error) {
            console.error('DHL API error:', error.response?.data || error.message);
            return this.mockTracking('DHL', trackingNumber);
        }
    }

    /**
     * Track USPS shipment
     */
    async trackUSPS(trackingNumber) {
        const config = this.carriers.usps;

        if (!config.userId) {
            console.warn('USPS API not configured, using mock data');
            return this.mockTracking('USPS', trackingNumber);
        }

        try {
            const xmlRequest = `
        <TrackFieldRequest USERID="${config.userId}">
          <TrackID ID="${trackingNumber}"></TrackID>
        </TrackFieldRequest>
      `;

            const response = await axios.get(config.apiUrl, {
                params: {
                    API: 'TrackV2',
                    XML: xmlRequest
                }
            });

            // Parse XML response (simplified - in production use xml2js)
            const statusMatch = response.data.match(/<Status>(.*?)<\/Status>/);
            const statusSummaryMatch = response.data.match(/<StatusSummary>(.*?)<\/StatusSummary>/);

            return {
                carrier: 'USPS',
                trackingNumber,
                status: this.normalizeUSPSStatus(statusMatch?.[1]),
                statusDescription: statusSummaryMatch?.[1],
                location: {},
                estimatedDelivery: null,
                actualDelivery: null,
                events: []
            };
        } catch (error) {
            console.error('USPS API error:', error.message);
            return this.mockTracking('USPS', trackingNumber);
        }
    }

    /**
     * Get shipping rates from multiple carriers
     */
    async getRates(origin, destination, package_details) {
        const rates = [];

        // Try to get rates from all configured carriers
        for (const [carrierCode, config] of Object.entries(this.carriers)) {
            if (config.apiKey || config.userId) {
                try {
                    const rate = await this.getCarrierRate(carrierCode, origin, destination, package_details);
                    rates.push(rate);
                } catch (error) {
                    console.error(`Error getting ${carrierCode} rates:`, error.message);
                }
            }
        }

        // If no carriers configured, return mock rates
        if (rates.length === 0) {
            return this.mockRates(origin, destination, package_details);
        }

        return rates.sort((a, b) => a.price - b.price);
    }

    /**
     * Get rate from specific carrier (simplified implementation)
     */
    async getCarrierRate(carrier, origin, destination, package_details) {
        // This would call the actual carrier API
        // For now, return calculated estimates
        return this.calculateEstimatedRate(carrier, origin, destination, package_details);
    }

    /**
     * Calculate estimated shipping rate
     */
    calculateEstimatedRate(carrier, origin, destination, package_details) {
        const baseRates = {
            fedex: { base: 15, perKg: 2.5, perKm: 0.001 },
            ups: { base: 14, perKg: 2.3, perKm: 0.0012 },
            dhl: { base: 18, perKg: 2.8, perKm: 0.0015 },
            usps: { base: 10, perKg: 1.8, perKm: 0.0008 }
        };

        const rate = baseRates[carrier.toLowerCase()] || baseRates.ups;
        const distance = this.calculateDistance(origin, destination);
        const weight = package_details.weight || 1;

        const price = rate.base + (weight * rate.perKg) + (distance * rate.perKm);
        const deliveryDays = carrier.toLowerCase() === 'usps' ? 5 : carrier.toLowerCase() === 'fedex' ? 2 : 3;

        return {
            carrier: this.carriers[carrier.toLowerCase()]?.name || carrier,
            service: 'Standard',
            price: Math.round(price * 100) / 100,
            currency: 'USD',
            estimatedDays: deliveryDays,
            estimatedDelivery: this.addBusinessDays(new Date(), deliveryDays)
        };
    }

    /**
     * Mock tracking data for demo/fallback
     */
    mockTracking(carrier, trackingNumber) {
        const statuses = ['in_transit', 'out_for_delivery', 'delivered'];
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

        return {
            carrier,
            trackingNumber,
            status: randomStatus,
            statusDescription: `Package is ${randomStatus.replace('_', ' ')}`,
            location: {
                city: 'Distribution Center',
                state: 'CA',
                country: 'US'
            },
            estimatedDelivery: this.addBusinessDays(new Date(), 2),
            actualDelivery: randomStatus === 'delivered' ? new Date() : null,
            events: [
                {
                    date: new Date(),
                    description: 'Package received at facility',
                    location: 'Los Angeles, CA'
                },
                {
                    date: this.addBusinessDays(new Date(), -1),
                    description: 'Picked up by carrier',
                    location: 'San Francisco, CA'
                }
            ],
            mock: true
        };
    }

    /**
     * Mock shipping rates for demo/fallback
     */
    mockRates(origin, destination, package_details) {
        return [
            {
                carrier: 'FedEx',
                service: 'Ground',
                price: 15.99,
                currency: 'USD',
                estimatedDays: 5,
                estimatedDelivery: this.addBusinessDays(new Date(), 5),
                mock: true
            },
            {
                carrier: 'UPS',
                service: 'Ground',
                price: 14.99,
                currency: 'USD',
                estimatedDays: 4,
                estimatedDelivery: this.addBusinessDays(new Date(), 4),
                mock: true
            },
            {
                carrier: 'FedEx',
                service: '2-Day',
                price: 25.99,
                currency: 'USD',
                estimatedDays: 2,
                estimatedDelivery: this.addBusinessDays(new Date(), 2),
                mock: true
            },
            {
                carrier: 'USPS',
                service: 'Priority Mail',
                price: 12.99,
                currency: 'USD',
                estimatedDays: 3,
                estimatedDelivery: this.addBusinessDays(new Date(), 3),
                mock: true
            }
        ];
    }

    // Status normalization methods
    normalizeFedExStatus(code) {
        const statusMap = {
            'OC': 'processing',
            'PU': 'picked_up',
            'IT': 'in_transit',
            'OD': 'out_for_delivery',
            'DL': 'delivered',
            'DE': 'exception',
            'CA': 'cancelled'
        };
        return statusMap[code] || 'unknown';
    }

    normalizeUPSStatus(code) {
        const statusMap = {
            'M': 'processing',
            'P': 'picked_up',
            'I': 'in_transit',
            'X': 'out_for_delivery',
            'D': 'delivered',
            'RS': 'exception'
        };
        return statusMap[code] || 'unknown';
    }

    normalizeDHLStatus(code) {
        const statusMap = {
            'pre-transit': 'processing',
            'transit': 'in_transit',
            'delivered': 'delivered',
            'failure': 'exception'
        };
        return statusMap[code] || 'unknown';
    }

    normalizeUSPSStatus(status) {
        if (!status) return 'unknown';
        const lower = status.toLowerCase();
        if (lower.includes('delivered')) return 'delivered';
        if (lower.includes('out for delivery')) return 'out_for_delivery';
        if (lower.includes('transit') || lower.includes('arrived')) return 'in_transit';
        if (lower.includes('accepted')) return 'picked_up';
        return 'unknown';
    }

    // Helper methods
    calculateDistance(origin, destination) {
        // Simplified distance calculation (in km)
        // In production, use actual geocoding and distance calculation
        return Math.random() * 1000 + 100;
    }

    addBusinessDays(date, days) {
        const result = new Date(date);
        let addedDays = 0;

        while (addedDays < days) {
            result.setDate(result.getDate() + 1);
            // Skip weekends
            if (result.getDay() !== 0 && result.getDay() !== 6) {
                addedDays++;
            }
        }

        return result;
    }
}

// Create singleton instance
const shippingCarrierService = new ShippingCarrierService();

module.exports = shippingCarrierService;
