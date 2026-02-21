const ActivityLog = require('../models/ActivityLog');

/**
 * Enhanced IP tracking and request logging middleware
 */
const ipTrackingMiddleware = async (req, res, next) => {
    // Extract IP address (handle proxy/load balancer scenarios)
    const ip = req.headers['x-forwarded-for'] ||
        req.headers['x-real-ip'] ||
        req.connection.remoteAddress ||
        req.socket.remoteAddress;

    // Extract user agent
    const userAgent = req.headers['user-agent'] || 'Unknown';

    // Store in request for later use
    req.clientIp = ip;
    req.clientUserAgent = userAgent;

    // Log suspicious patterns
    const suspiciousPatterns = [
        /sqlmap/i,
        /nikto/i,
        /nmap/i,
        /masscan/i,
        /acunetix/i,
        /../i, // Path traversal attempt
        /etc\/passwd/i,
        /<script>/i,
        /javascript:/i
    ];

    const requestUrl = req.originalUrl || req.url;
    const isSuspicious = suspiciousPatterns.some(pattern =>
        pattern.test(requestUrl) ||
        pattern.test(userAgent) ||
        (req.body && JSON.stringify(req.body).match(pattern))
    );

    if (isSuspicious) {
        console.warn(`⚠️ SUSPICIOUS REQUEST DETECTED from ${ip}:`, {
            url: requestUrl,
            method: req.method,
            userAgent: userAgent.substring(0, 100),
            body: req.body ? Object.keys(req.body) : []
        });

        // Log to database (non-blocking)
        if (req.user) {
            ActivityLog.create({
                userId: req.user._id,
                action: 'suspicious_request',
                description: `Suspicious request pattern detected: ${req.method} ${requestUrl}`,
                ipAddress: ip,
                userAgent: userAgent,
                metadata: {
                    method: req.method,
                    url: requestUrl,
                    headers: req.headers,
                    bodyKeys: req.body ? Object.keys(req.body) : []
                }
            }).catch(err => console.error('Failed to log suspicious activity:', err));
        }
    }

    next();
};

/**
 * Check if IP is blacklisted
 */
const checkBlacklist = (req, res, next) => {
    // In production, this would check against a database or Redis cache
    const blacklistedIPs = process.env.BLACKLISTED_IPS
        ? process.env.BLACKLISTED_IPS.split(',')
        : [];

    if (blacklistedIPs.includes(req.clientIp)) {
        return res.status(403).json({
            error: 'Access denied. Your IP has been blocked.'
        });
    }

    next();
};

/**
 * Whitelist middleware for admin endpoints
 */
const requireWhitelistedIP = (req, res, next) => {
    // Skip in development
    if (process.env.NODE_ENV !== 'production') {
        return next();
    }

    const whitelistedIPs = process.env.ADMIN_WHITELISTED_IPS
        ? process.env.ADMIN_WHITELISTED_IPS.split(',')
        : [];

    // If no whitelist is configured, allow all (backwards compatible)
    if (whitelistedIPs.length === 0) {
        return next();
    }

    if (!whitelistedIPs.includes(req.clientIp)) {
        console.warn(`⚠️ Non-whitelisted IP attempted admin access: ${req.clientIp}`);
        return res.status(403).json({
            error: 'Access denied. Admin access is restricted to specific IPs.'
        });
    }

    next();
};

module.exports = {
    ipTrackingMiddleware,
    checkBlacklist,
    requireWhitelistedIP
};
