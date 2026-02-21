const axios = require('axios');

/**
 * Middleware to verify Google reCAPTCHA v2/v3
 * Requires RECAPTCHA_SECRET_KEY in environment variables
 */
const verifyCaptcha = async (req, res, next) => {
    try {
        const { captchaToken } = req.body;

        // Skip in development if no secret key is set
        if (!process.env.RECAPTCHA_SECRET_KEY) {
            console.warn('⚠️ RECAPTCHA_SECRET_KEY not set, skipping captcha verification');
            return next();
        }

        if (!captchaToken) {
            return res.status(400).json({
                error: 'Captcha token is required'
            });
        }

        // Verify with Google
        const response = await axios.post(
            'https://www.google.com/recaptcha/api/siteverify',
            null,
            {
                params: {
                    secret: process.env.RECAPTCHA_SECRET_KEY,
                    response: captchaToken,
                    remoteip: req.ip
                }
            }
        );

        const { success, score, action } = response.data;

        // For reCAPTCHA v3, check score (0.0 - 1.0, higher is better)
        if (score !== undefined && score < 0.5) {
            return res.status(403).json({
                error: 'Captcha verification failed. Please try again.'
            });
        }

        // For reCAPTCHA v2, just check success
        if (!success) {
            return res.status(403).json({
                error: 'Captcha verification failed. Please try again.'
            });
        }

        // Log successful verification
        console.log(`✅ Captcha verified for ${req.ip}, score: ${score || 'N/A'}`);

        next();
    } catch (error) {
        console.error('Captcha verification error:', error.message);
        // In production, you might want to fail closed (reject the request)
        // For now, we'll fail open but log the error
        next();
    }
};

/**
 * Optional captcha middleware - only verifies if token is present
 */
const optionalCaptcha = async (req, res, next) => {
    if (req.body.captchaToken) {
        return verifyCaptcha(req, res, next);
    }
    next();
};

module.exports = {
    verifyCaptcha,
    optionalCaptcha
};
