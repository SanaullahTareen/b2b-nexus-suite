// SEO utility functions for generating meta tags
const generateProductSchema = (product) => {
    return {
        "@context": "https://schema.org/",
        "@type": "Product",
        "name": product.name,
        "image": product.images,
        "description": product.description,
        "sku": product.sku || product._id,
        "brand": {
            "@type": "Brand",
            "name": product.brand
        },
        "offers": {
            "@type": "AggregateOffer",
            "lowPrice": product.priceTiers[0]?.price || 0,
            "highPrice": product.priceTiers[product.priceTiers.length - 1]?.price || 0,
            "priceCurrency": "USD",
            "availability": product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
        },
        "aggregateRating": product.averageRating > 0 ? {
            "@type": "AggregateRating",
            "ratingValue": product.averageRating,
            "reviewCount": product.totalReviews
        } : undefined
    };
};

const generateOrganizationSchema = () => {
    return {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "B2B Platform",
        "url": process.env.FRONTEND_URL,
        "logo": `${process.env.FRONTEND_URL}/logo.png`,
        "sameAs": [
            "https://www.facebook.com/yourpage",
            "https://www.twitter.com/yourpage",
            "https://www.linkedin.com/company/yourpage"
        ]
    };
};

const generateBreadcrumbSchema = (breadcrumbs) => {
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": breadcrumbs.map((crumb, index) => ({
            "@type": "ListItem",
            "position": index + 1,
            "name": crumb.name,
            "item": crumb.url
        }))
    };
};

const generateMetaTags = ({ title, description, keywords, image, url }) => {
    return {
        title: title || 'B2B Platform - Wholesale Marketplace',
        meta: [
            { name: 'description', content: description || 'Connect with verified wholesale suppliers and buyers' },
            { name: 'keywords', content: keywords || 'B2B, wholesale, suppliers, bulk orders' },
            { property: 'og:title', content: title },
            { property: 'og:description', content: description },
            { property: 'og:image', content: image || `${process.env.FRONTEND_URL}/og-image.png` },
            { property: 'og:url', content: url || process.env.FRONTEND_URL },
            { property: 'og:type', content: 'website' },
            { name: 'twitter:card', content: 'summary_large_image' },
            { name: 'twitter:title', content: title },
            { name: 'twitter:description', content: description },
            { name: 'twitter:image', content: image },
            { name: 'robots', content: 'index, follow' },
            { name: 'googlebot', content: 'index, follow' },
        ]
    };
};

const generateSitemap = async (Product, baseUrl) => {
    const products = await Product.find({ status: 'approved' }).select('_id updatedAt').lean();
    
    const urls = [
        { url: '/', changefreq: 'daily', priority: 1.0 },
        { url: '/shop', changefreq: 'daily', priority: 0.9 },
        { url: '/about', changefreq: 'monthly', priority: 0.5 },
        { url: '/contact', changefreq: 'monthly', priority: 0.5 },
    ];

    products.forEach(product => {
        urls.push({
            url: `/products/${product._id}`,
            lastmod: product.updatedAt,
            changefreq: 'weekly',
            priority: 0.8
        });
    });

    let sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n';
    sitemap += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

    urls.forEach(item => {
        sitemap += '  <url>\n';
        sitemap += `    <loc>${baseUrl}${item.url}</loc>\n`;
        if (item.lastmod) sitemap += `    <lastmod>${item.lastmod.toISOString()}</lastmod>\n`;
        if (item.changefreq) sitemap += `    <changefreq>${item.changefreq}</changefreq>\n`;
        if (item.priority) sitemap += `    <priority>${item.priority}</priority>\n`;
        sitemap += '  </url>\n';
    });

    sitemap += '</urlset>';

    return sitemap;
};

const generateRobotsTxt = (baseUrl) => {
    return `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/
Disallow: /checkout/
Disallow: /account/

Sitemap: ${baseUrl}/sitemap.xml`;
};

module.exports = {
    generateProductSchema,
    generateOrganizationSchema,
    generateBreadcrumbSchema,
    generateMetaTags,
    generateSitemap,
    generateRobotsTxt,
};
