# Performance & SEO Features Implementation

## Table of Contents
1. [SEO Optimization](#seo-optimization)
2. [Image Optimization](#image-optimization)
3. [Lazy Loading](#lazy-loading)
4. [Caching Strategy](#caching-strategy)
5. [Performance Monitoring](#performance-monitoring)
6. [CDN Integration](#cdn-integration)

---

## SEO Optimization

### Meta Tags Component

**Location**: `frontend/src/components/SEO.tsx`

**Usage in any page**:
```tsx
import SEO from '@/components/SEO';

export default function ProductPage() {
  return (
    <>
      <SEO
        title="Premium Wholesale Products | B2B Platform"
        description="Browse thousands of wholesale products from verified suppliers"
        keywords="wholesale, bulk orders, B2B, suppliers"
        image="/products/featured-product.jpg"
        url="/products"
        type="website"
      />
      {/* Your page content */}
    </>
  );
}
```

**Features**:
- ✅ Primary meta tags (title, description, keywords)
- ✅ Open Graph tags (Facebook)
- ✅ Twitter Card tags
- ✅ Canonical URLs
- ✅ Robots meta tags
- ✅ Favicon links
- ✅ Language and viewport settings

### Structured Data (Schema.org)

**Product Schema Example**:
```tsx
import SEO from '@/components/SEO';

const productSchema = {
  "@context": "https://schema.org/",
  "@type": "Product",
  "name": product.name,
  "image": product.images,
  "description": product.description,
  "sku": product.sku,
  "brand": {
    "@type": "Brand",
    "name": product.brand
  },
  "offers": {
    "@type": "AggregateOffer",
    "lowPrice": product.priceTiers[0]?.price,
    "priceCurrency": "USD",
    "availability": product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": product.averageRating,
    "reviewCount": product.totalReviews
  }
};

<SEO
  title={product.name}
  description={product.description}
  structuredData={productSchema}
/>
```

**Available Schemas** (Backend Utils):
- `generateProductSchema()` - Product listings
- `generateOrganizationSchema()` - Company info
- `generateBreadcrumbSchema()` - Navigation breadcrumbs

### Breadcrumb Component

**Location**: `frontend/src/components/Breadcrumb.tsx`

**Usage**:
```tsx
import Breadcrumb from '@/components/Breadcrumb';

<Breadcrumb
  items={[
    { label: 'Shop', href: '/shop' },
    { label: 'Electronics', href: '/shop/electronics' },
    { label: 'Laptops', href: '/shop/electronics/laptops' },
  ]}
/>
```

**Benefits**:
- Improves navigation UX
- Provides structured data for search engines
- Shows user's current location
- Enhances SEO with breadcrumb schema

### Sitemap Generation

**Endpoint**: `GET http://localhost:5000/sitemap.xml`

**Auto-generated** with:
- All approved products
- Static pages (home, about, contact)
- Change frequency and priority tags
- Last modified dates

**Features**:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://yoursite.com/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://yoursite.com/products/123</loc>
    <lastmod>2024-01-15T10:30:00Z</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
```

**Submit to Google**:
```
Google Search Console → Sitemaps → Add sitemap URL
https://yoursite.com/sitemap.xml
```

### Robots.txt

**Endpoint**: `GET http://localhost:5000/robots.txt`

**Generated content**:
```
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/
Disallow: /checkout/
Disallow: /account/

Sitemap: https://yoursite.com/sitemap.xml
```

### Next.js Configuration for SEO

**Update `next.config.mjs`**:
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Image optimization
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    domains: ['localhost', 'your-cdn-domain.com'],
  },
  
  // Compression
  compress: true,
  
  // Generate robots.txt and sitemap
  async rewrites() {
    return [
      {
        source: '/sitemap.xml',
        destination: 'http://localhost:5000/sitemap.xml',
      },
      {
        source: '/robots.txt',
        destination: 'http://localhost:5000/robots.txt',
      },
    ];
  },
};

export default nextConfig;
```

---

## Image Optimization

### Backend Image Optimizer

**Location**: `backend/src/utils/imageOptimizer.js`

**Features**:
- Resize images to multiple sizes
- Convert to WebP format
- Compress with quality control
- Generate responsive image sets

**Usage in controller**:
```javascript
const { optimizeImage, generateResponsiveImages } = require('../utils/imageOptimizer');

// Single image optimization
await optimizeImage(
  './uploads/original.jpg',
  './uploads/optimized.webp',
  {
    width: 800,
    quality: 80,
    format: 'webp'
  }
);

// Generate multiple sizes
await generateResponsiveImages(
  './uploads/product.jpg',
  './uploads/product',
  'product-123'
);
// Creates: product-123-sm.webp, product-123-md.webp, product-123-lg.webp, product-123-xl.webp
```

**Dependencies**:
```bash
npm install sharp
```

### Frontend Lazy Image Component

**Location**: `frontend/src/components/LazyImage.tsx`

**Features**:
- Intersection Observer for viewport detection
- Automatic loading when image enters viewport
- Blur placeholder while loading
- Smooth fade-in transition
- Optimized Next.js Image component

**Usage**:
```tsx
import LazyImage from '@/components/LazyImage';

<LazyImage
  src="/products/laptop.jpg"
  alt="High-performance laptop"
  width={800}
  height={600}
  quality={80}
  priority={false} // Set true for above-the-fold images
  objectFit="cover"
/>
```

**Responsive Images**:
```tsx
<LazyImage
  src="/products/laptop.jpg"
  alt="Laptop"
  width={800}
  height={600}
  className="w-full h-auto"
/>
```

### Image Format Recommendations

| Use Case | Format | Quality | Notes |
|----------|--------|---------|-------|
| Product thumbnails | WebP | 70-75 | Small file size |
| Product main images | WebP | 80-85 | Good balance |
| Hero images | WebP | 85-90 | High quality |
| Product zoom | WebP | 90-95 | Maximum quality |
| Logos/Icons | PNG | 100 | Transparency needed |

---

## Lazy Loading

### Image Lazy Loading

**Built into LazyImage component**:
- Loads images 50px before entering viewport
- Prevents loading of off-screen images
- Reduces initial page load time
- Improves Core Web Vitals (LCP)

### Component Lazy Loading

**Dynamic imports in Next.js**:
```tsx
import dynamic from 'next/dynamic';

const HeavyComponent = dynamic(() => import('@/components/HeavyComponent'), {
  loading: () => <div>Loading...</div>,
  ssr: false, // Disable server-side rendering if needed
});

export default function Page() {
  return (
    <div>
      <HeavyComponent />
    </div>
  );
}
```

### Route-based Code Splitting

**Automatic in Next.js** - each page is a separate bundle:
```
/shop → shop.js (only loads when visiting /shop)
/products → products.js (only loads when visiting /products)
```

---

## Caching Strategy

### Backend Cache Service

**Location**: `backend/src/utils/cacheService.js`

**Features**:
- In-memory caching with TTL
- Cache middleware for GET requests
- Pattern-based cache invalidation

**Usage in routes**:
```javascript
const cacheService = require('../utils/cacheService');

// Cache product list for 5 minutes
router.get('/products', 
  cacheService.cacheMiddleware(300000),
  productController.getProducts
);
```

**Manual caching**:
```javascript
// Set cache
cacheService.set('product_123', productData, 3600000); // 1 hour

// Get cache
const cached = cacheService.get('product_123');

// Invalidate cache
cacheService.invalidatePattern('product'); // Clears all product-related cache
```

### Redis Integration (Recommended for Production)

**Install Redis**:
```bash
npm install redis
```

**Update cacheService.js**:
```javascript
const redis = require('redis');
const client = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
});

client.connect();

class RedisCache {
  async set(key, value, ttl = 3600) {
    await client.setEx(key, ttl, JSON.stringify(value));
  }

  async get(key) {
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
  }

  async invalidate(pattern) {
    const keys = await client.keys(`*${pattern}*`);
    if (keys.length) await client.del(keys);
  }
}
```

### HTTP Cache Headers

**Add to Express routes**:
```javascript
// Cache static content
app.use('/static', express.static('public', {
  maxAge: '1y', // Cache for 1 year
  immutable: true,
}));

// Set cache headers for API responses
router.get('/products', (req, res) => {
  res.set('Cache-Control', 'public, max-age=300'); // 5 minutes
  // ... send response
});
```

### Browser Caching

**Service Worker** (for PWA):
```javascript
// public/service-worker.js
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open('v1').then((cache) => {
      return cache.addAll([
        '/',
        '/styles.css',
        '/script.js',
        '/logo.png',
      ]);
    })
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});
```

---

## Performance Monitoring

### Web Vitals Tracking

**Location**: `frontend/src/lib/performance.ts`

**Usage in `_app.tsx`**:
```tsx
import { reportWebVitals } from '@/lib/performance';

export function reportWebVitals(metric: any) {
  // Send to analytics
  reportWebVitals(metric);
}
```

**Metrics Tracked**:
- **FCP** (First Contentful Paint): < 1.8s
- **LCP** (Largest Contentful Paint): < 2.5s
- **FID** (First Input Delay): < 100ms
- **CLS** (Cumulative Layout Shift): < 0.1
- **TTFB** (Time to First Byte): < 600ms

### Performance Monitoring Hook

**Usage**:
```tsx
import { usePerformanceMonitoring, analyzeResourceTiming } from '@/lib/performance';

export default function App() {
  usePerformanceMonitoring(); // Automatically monitors performance
  
  useEffect(() => {
    // Analyze resources after page load
    setTimeout(() => {
      analyzeResourceTiming();
    }, 3000);
  }, []);
  
  return <YourApp />;
}
```

### Cache Hit Rate Monitoring

```tsx
import { CacheMonitor } from '@/lib/performance';

// In your data fetching function
const cachedData = getCachedData(key);
if (cachedData) {
  CacheMonitor.recordHit();
  return cachedData;
} else {
  CacheMonitor.recordMiss();
  const freshData = await fetchData();
  setCachedData(key, freshData);
  return freshData;
}

// View stats
console.log(CacheMonitor.getStats());
// Output: { hits: 85, misses: 15, total: 100, hitRate: "85.00%" }
```

---

## CDN Integration

### Cloudflare Setup

1. **Sign up** at https://cloudflare.com
2. **Add your domain**
3. **Update nameservers** at your domain registrar
4. **Enable caching** in Cloudflare dashboard

**Page Rules** (recommended):
```
URL: yoursite.com/static/*
Settings:
- Cache Level: Cache Everything
- Edge Cache TTL: 1 month

URL: yoursite.com/api/*
Settings:
- Cache Level: Bypass
```

### AWS CloudFront Setup

1. **Create S3 bucket** for static assets
2. **Create CloudFront distribution**
3. **Update image domains** in Next.js config:

```javascript
// next.config.mjs
module.exports = {
  images: {
    domains: ['your-cdn.cloudfront.net'],
  },
};
```

4. **Upload assets to S3**:
```bash
aws s3 sync ./public s3://your-bucket-name --acl public-read
```

### Image CDN Usage

**In your components**:
```tsx
const CDN_URL = process.env.NEXT_PUBLIC_CDN_URL;

<LazyImage
  src={`${CDN_URL}/products/${product.id}.webp`}
  alt={product.name}
  width={800}
  height={600}
/>
```

---

## Performance Checklist

### Critical Optimizations
- [x] Image optimization (WebP, compression)
- [x] Lazy loading for images
- [x] Code splitting (automatic in Next.js)
- [x] Caching strategy (in-memory/Redis)
- [x] Minification (automatic in production)
- [x] Compression (gzip/brotli)

### SEO Optimizations
- [x] Meta tags on all pages
- [x] Structured data (Schema.org)
- [x] Sitemap generation
- [x] Robots.txt
- [x] Breadcrumbs
- [x] Canonical URLs
- [x] Alt text for images

### Advanced Optimizations
- [ ] CDN integration
- [ ] Redis caching
- [ ] Database query optimization
- [ ] API response compression
- [ ] HTTP/2 or HTTP/3
- [ ] Service Worker (PWA)
- [ ] Prefetching/Preloading critical resources

---

## Testing Performance

### Lighthouse Audit

```bash
npm install -g lighthouse

lighthouse http://localhost:3000 --view
```

**Target Scores**:
- Performance: > 90
- Accessibility: > 90
- Best Practices: > 90
- SEO: > 90

### WebPageTest

Visit: https://www.webpagetest.org
Enter your URL and analyze:
- Load time
- First byte time
- Speed index
- Largest contentful paint

### Google PageSpeed Insights

Visit: https://pagespeed.web.dev
Analyze both mobile and desktop performance.

---

## Production Deployment Checklist

### Environment Variables
```
NODE_ENV=production
FRONTEND_URL=https://yoursite.com
REDIS_HOST=your-redis-host
REDIS_PORT=6379
CDN_URL=https://cdn.yoursite.com
```

### Build Optimization
```bash
# Frontend
cd frontend
npm run build
npm start

# Backend
cd backend
NODE_ENV=production npm start
```

### Nginx Configuration (Recommended)

```nginx
server {
    listen 80;
    server_name yoursite.com;
    
    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
    
    # Cache static assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|webp)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Proxy API requests
    location /api {
        proxy_pass http://localhost:5000;
        proxy_cache my_cache;
        proxy_cache_valid 200 5m;
    }
    
    # Frontend
    location / {
        proxy_pass http://localhost:3000;
    }
}
```

---

## Dependencies

### Backend
```bash
npm install sharp redis compression
```

### Frontend
```bash
npm install next@latest react@latest
```

---

## Support & Resources

- [Next.js Performance](https://nextjs.org/docs/advanced-features/measuring-performance)
- [Web.dev - Web Vitals](https://web.dev/vitals/)
- [Google Search Console](https://search.google.com/search-console)
- [Schema.org Documentation](https://schema.org/)

---

## Monitoring in Production

**Recommended Tools**:
- Google Analytics 4
- Sentry (error tracking)
- New Relic (APM)
- DataDog (infrastructure monitoring)
- Cloudflare Analytics
