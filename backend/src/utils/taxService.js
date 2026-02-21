// Tax calculation service for B2B transactions

class TaxService {
    constructor() {
        // Tax rates by country/region
        this.taxRates = {
            US: {
                type: 'sales_tax',
                states: {
                    CA: 7.25,
                    NY: 8.52,
                    TX: 6.25,
                    // Add more states
                }
            },
            GB: {
                type: 'vat',
                standard: 20,
                reduced: 5,
                zero: 0
            },
            EU: {
                type: 'vat',
                countries: {
                    DE: 19,
                    FR: 20,
                    IT: 22,
                    ES: 21,
                    NL: 21
                }
            },
            IN: {
                type: 'gst',
                cgst: 9,
                sgst: 9,
                igst: 18
            }
        };
    }

    /**
     * Calculate tax for a transaction
     * @param {Object} params - Tax calculation parameters
         * @returns {Object} Tax breakdown
         */
    calculateTax(params) {
        const {
            sellerCountry,
            sellerState,
            buyerCountry,
            buyerState,
            amount,
            productCategory,
            isTaxExempt = false
        } = params;

        if (isTaxExempt) {
            return {
                taxType: 'exempt',
                taxRate: 0,
                taxAmount: 0,
                taxableAmount: amount,
                total: amount
            };
        }

        // US Sales Tax
        if (sellerCountry === 'US' && buyerCountry === 'US') {
            return this.calculateUSSalesTax(amount, buyerState);
        }

        // EU VAT
        if (this.isEUCountry(sellerCountry) && this.isEUCountry(buyerCountry)) {
            return this.calculateEUVAT(amount, sellerCountry, buyerCountry);
        }

        // UK VAT
        if (sellerCountry === 'GB' || buyerCountry === 'GB') {
            return this.calculateUKVAT(amount, productCategory);
        }

        // India GST
        if (sellerCountry === 'IN' && buyerCountry === 'IN') {
            return this.calculateIndiaGST(amount, sellerState, buyerState);
        }

        // Reverse charge mechanism (cross-border B2B)
        if (sellerCountry !== buyerCountry && this.requiresReverseCharge(sellerCountry, buyerCountry)) {
            return {
                taxType: 'reverse_charge',
                taxRate: 0,
                taxAmount: 0,
                taxableAmount: amount,
                total: amount,
                note: 'Buyer responsible for VAT under reverse charge'
            };
        }

        // Default: no tax
        return {
            taxType: 'none',
            taxRate: 0,
            taxAmount: 0,
            taxableAmount: amount,
            total: amount
        };
    }

    calculateUSSalesTax(amount, state) {
        const rate = this.taxRates.US.states[state] || 0;
        const taxAmount = amount * (rate / 100);

        return {
            taxType: 'sales_tax',
            taxRate: rate,
            taxAmount: parseFloat(taxAmount.toFixed(2)),
            taxableAmount: amount,
            total: parseFloat((amount + taxAmount).toFixed(2)),
            jurisdiction: state
        };
    }

    calculateEUVAT(amount, sellerCountry, buyerCountry) {
        // Intra-EU B2B with valid VAT number = reverse charge
        if (sellerCountry !== buyerCountry) {
            return {
                taxType: 'reverse_charge',
                taxRate: 0,
                taxAmount: 0,
                taxableAmount: amount,
                total: amount,
                note: 'Intra-EU B2B - reverse charge applies'
            };
        }

        // Domestic transaction
        const rate = this.taxRates.EU.countries[sellerCountry] || 20;
        const taxAmount = amount * (rate / 100);

        return {
            taxType: 'vat',
            taxRate: rate,
            taxAmount: parseFloat(taxAmount.toFixed(2)),
            taxableAmount: amount,
            total: parseFloat((amount + taxAmount).toFixed(2)),
            jurisdiction: sellerCountry
        };
    }

    calculateUKVAT(amount, productCategory) {
        let rate = this.taxRates.GB.standard;

        // Reduced rate categories
        if (['energy', 'children_car_seats'].includes(productCategory)) {
            rate = this.taxRates.GB.reduced;
        }

        // Zero rate categories
        if (['food', 'books', 'children_clothing'].includes(productCategory)) {
            rate = this.taxRates.GB.zero;
        }

        const taxAmount = amount * (rate / 100);

        return {
            taxType: 'vat',
            taxRate: rate,
            taxAmount: parseFloat(taxAmount.toFixed(2)),
            taxableAmount: amount,
            total: parseFloat((amount + taxAmount).toFixed(2)),
            jurisdiction: 'GB'
        };
    }

    calculateIndiaGST(amount, sellerState, buyerState) {
        if (sellerState === buyerState) {
            // Intra-state: CGST + SGST
            const cgst = amount * (this.taxRates.IN.cgst / 100);
            const sgst = amount * (this.taxRates.IN.sgst / 100);
            const totalTax = cgst + sgst;

            return {
                taxType: 'gst',
                taxRate: this.taxRates.IN.cgst + this.taxRates.IN.sgst,
                taxAmount: parseFloat(totalTax.toFixed(2)),
                taxableAmount: amount,
                total: parseFloat((amount + totalTax).toFixed(2)),
                breakdown: {
                    cgst: parseFloat(cgst.toFixed(2)),
                    sgst: parseFloat(sgst.toFixed(2))
                },
                jurisdiction: sellerState
            };
        } else {
            // Inter-state: IGST
            const igst = amount * (this.taxRates.IN.igst / 100);

            return {
                taxType: 'gst',
                taxRate: this.taxRates.IN.igst,
                taxAmount: parseFloat(igst.toFixed(2)),
                taxableAmount: amount,
                total: parseFloat((amount + igst).toFixed(2)),
                breakdown: {
                    igst: parseFloat(igst.toFixed(2))
                },
                jurisdiction: 'Interstate'
            };
        }
    }

    isEUCountry(country) {
        const euCountries = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
            'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
            'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];
        return euCountries.includes(country);
    }

    requiresReverseCharge(sellerCountry, buyerCountry) {
        // EU reverse charge for B2B transactions
        if (this.isEUCountry(sellerCountry) && this.isEUCountry(buyerCountry)) {
            return sellerCountry !== buyerCountry;
        }
        return false;
    }

    /**
     * Validate tax exemption certificate
     * @param {Object} certificate - Certificate details
     * @returns {Boolean} Valid or not
     */
    validateTaxExemption(certificate) {
        const { certificateNumber, expiryDate, jurisdiction } = certificate;

        // Check expiry
        if (expiryDate && new Date(expiryDate) < new Date()) {
            return {
                valid: false,
                reason: 'Certificate expired'
            };
        }

        // Validate format (simplified)
        if (!certificateNumber || certificateNumber.length < 5) {
            return {
                valid: false,
                reason: 'Invalid certificate number'
            };
        }

        // In production, integrate with tax authority APIs
        return {
            valid: true,
            certificateNumber,
            expiryDate,
            jurisdiction
        };
    }

    /**
     * Validate EU VAT number (VIES)
     * @param {String} vatNumber - VAT number to validate
     * @param {String} country - Country code
     * @returns {Object} Validation result
     */
    async validateEUVAT(vatNumber, country) {
        // In production, integrate with VIES API
        // https://ec.europa.eu/taxation_customs/vies/

        // Simplified validation
        const vatRegex = {
            DE: /^DE\d{9}$/,
            FR: /^FR[A-Z0-9]{2}\d{9}$/,
            GB: /^GB\d{9}$|^GB\d{12}$|^GBGD\d{3}$|^GBHA\d{3}$/,
            IT: /^IT\d{11}$/,
            ES: /^ES[A-Z0-9]\d{7}[A-Z0-9]$/
        };

        const regex = vatRegex[country];
        if (!regex || !regex.test(vatNumber)) {
            return {
                valid: false,
                reason: 'Invalid VAT format'
            };
        }

        return {
            valid: true,
            vatNumber,
            country,
            companyName: 'Company Name Here', // Would come from VIES
            address: 'Company Address Here'
        };
    }

    /**
     * Generate tax report for compliance
     * @param {Array} invoices - Invoices to report on
     * @param {Object} period - Reporting period
     * @returns {Object} Tax report
     */
    generateTaxReport(invoices, period) {
        const report = {
            period,
            summary: {
                totalSales: 0,
                totalTax: 0,
                exemptSales: 0
            },
            byTaxType: {},
            byJurisdiction: {}
        };

        invoices.forEach(invoice => {
            report.summary.totalSales += invoice.subtotal;
            report.summary.totalTax += invoice.totalTax;

            if (invoice.taxExempt) {
                report.summary.exemptSales += invoice.subtotal;
            }

            // Group by tax type
            invoice.taxDetails.forEach(tax => {
                if (!report.byTaxType[tax.taxType]) {
                    report.byTaxType[tax.taxType] = {
                        count: 0,
                        totalTaxable: 0,
                        totalTax: 0
                    };
                }
                report.byTaxType[tax.taxType].count++;
                report.byTaxType[tax.taxType].totalTaxable += tax.taxableAmount;
                report.byTaxType[tax.taxType].totalTax += tax.taxAmount;

                // Group by jurisdiction
                const jurisdiction = tax.jurisdiction || 'unknown';
                if (!report.byJurisdiction[jurisdiction]) {
                    report.byJurisdiction[jurisdiction] = {
                        count: 0,
                        totalTaxable: 0,
                        totalTax: 0
                    };
                }
                report.byJurisdiction[jurisdiction].count++;
                report.byJurisdiction[jurisdiction].totalTaxable += tax.taxableAmount;
                report.byJurisdiction[jurisdiction].totalTax += tax.taxAmount;
            });
        });

        return report;
    }
}

module.exports = new TaxService();
