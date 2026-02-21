# Advanced Search & Filters - Configuration Guide

## Overview
The Advanced Search system supports multiple search backends with a unified API interface.

## Supported Search Providers

### 1. MongoDB (Default)
Native MongoDB text search with aggregation-based facets.

**Configuration:**
```bash
SEARCH_PROVIDER=mongodb
```

**Features:**
- Text search with scoring
- Faceted filtering
- Geospatial search
- No additional infrastructure required

### 2. Elasticsearch
High-performance full-text search with advanced features.

**Installation:**
```bash
npm install @elastic/elasticsearch
```

**Configuration:**
```bash
SEARCH_PROVIDER=elasticsearch
ELASTICSEARCH_HOST=http://localhost:9200
ELASTICSEARCH_INDEX=b2b_search
```

**Features:**
- Fuzzy matching (typo tolerance)
- Multi-field search with boosting
- Advanced aggregations
- Real-time indexing
- Synonym support

**Docker Setup:**
```bash
docker run -d \
  --name elasticsearch \
  -p 9200:9200 \
  -p 9300:9300 \
  -e "discovery.type=single-node" \
  -e "xpack.security.enabled=false" \
  elasticsearch:8.11.0
```

### 3. Algolia
Managed search-as-a-service with instant results.

**Installation:**
```bash
npm install algoliasearch
```

**Configuration:**
```bash
SEARCH_PROVIDER=algolia
ALGOLIA_APP_ID=your_app_id
ALGOLIA_API_KEY=your_api_key
ALGOLIA_INDEX=b2b_products
```

**Features:**
- Ultra-fast search (<10ms)
- Typo tolerance built-in
- Advanced ranking
- Analytics dashboard
- CDN-distributed

**Setup:**
1. Sign up at https://www.algolia.com
2. Create an application
3. Get your API credentials
4. Configure indices

### 4. MeiliSearch
Open-source, self-hosted search engine.

**Installation:**
```bash
npm install meilisearch
```

**Configuration:**
```bash
SEARCH_PROVIDER=meilisearch
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=your_master_key
```

**Features:**
- Easy to deploy
- Typo tolerance
- Fast search
- Minimal configuration
- REST API

**Docker Setup:**
```bash
docker run -d \
  --name meilisearch \
  -p 7700:7700 \
  -e MEILI_MASTER_KEY=your_master_key \
  getmeili/meilisearch:latest
```

## Search Features

### 1. Full-Text Search
Search across product names, descriptions, and content.

```javascript
GET /api/search?q=wireless+headphones
```

### 2. Faceted Filtering
Filter by category, brand, vendor, price, rating, etc.

```javascript
GET /api/search?q=laptop&category=Electronics&minPrice=500&maxPrice=2000
```

### 3. Autocomplete
Real-time suggestions as user types.

```javascript
GET /api/search/autocomplete?q=wire
```

### 4. Synonym Support
Expand searches with synonyms (e.g., "laptop" → "notebook").

```javascript
POST /api/search/synonyms
{
  "term": "laptop",
  "synonyms": ["notebook", "portable computer"],
  "type": "synonym"
}
```

### 5. Saved Searches
Users can save searches and get alerts.

```javascript
POST /api/search/saved
{
  "name": "Electronics under $500",
  "query": "electronics",
  "filters": { "maxPrice": 500 },
  "alertEnabled": true
}
```

### 6. Search Analytics
Track popular searches, zero-result queries, and CTR.

```javascript
GET /api/search/analytics?startDate=2025-01-01&endDate=2025-12-31
```

### 7. Geospatial Search
Find products/vendors within a radius.

```javascript
GET /api/search?q=supplier&location=40.7128,-74.0060&radius=50
```

## Indexing Products

### Automatic Indexing
Products are automatically indexed when created/updated.

### Manual Indexing
```javascript
POST /api/search/index
{
  "entityType": "product",
  "entityId": "507f1f77bcf86cd799439011",
  "data": {
    "title": "Wireless Headphones",
    "description": "Premium noise-cancelling headphones",
    "category": "Electronics",
    "brand": "AudioPro",
    "price": 299.99,
    "tags": ["wireless", "bluetooth", "noise-cancelling"]
  }
}
```

### Bulk Indexing
```javascript
const searchService = require('./utils/searchService');

// Index all products
const products = await Product.find();
for (const product of products) {
  await searchService.indexEntity('product', product._id, {
    title: product.name,
    description: product.description,
    category: product.category,
    brand: product.brand,
    price: product.price,
    tags: product.tags,
    stock: product.stock
  });
}
```

## Search Query Examples

### Basic Search
```bash
curl "http://localhost:5000/api/search?q=laptop"
```

### Filtered Search
```bash
curl "http://localhost:5000/api/search?q=laptop&category=Electronics&minPrice=500&maxPrice=2000&minRating=4"
```

### Autocomplete
```bash
curl "http://localhost:5000/api/search/autocomplete?q=wire"
```

### Get Facets
```bash
curl "http://localhost:5000/api/search/facets?type=product"
```

### Search History
```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:5000/api/search/history"
```

### Popular Searches
```bash
curl "http://localhost:5000/api/search/popular?limit=10"
```

## Performance Optimization

### MongoDB Indexes
Ensure proper indexes exist:
```javascript
db.searchindexes.createIndex({ title: "text", description: "text", content: "text" });
db.searchindexes.createIndex({ "facets.category": 1 });
db.searchindexes.createIndex({ "numericFields.price": 1 });
db.searchindexes.createIndex({ "location.coordinates": "2dsphere" });
```

### Elasticsearch Mapping
```json
{
  "mappings": {
    "properties": {
      "title": { "type": "text", "boost": 3 },
      "description": { "type": "text", "boost": 2 },
      "content": { "type": "text" },
      "category": { "type": "keyword" },
      "price": { "type": "float" },
      "location": { "type": "geo_point" }
    }
  }
}
```

### Caching
Use Redis for caching popular searches:
```javascript
const cachedResults = await redis.get(`search:${query}`);
if (cachedResults) {
  return JSON.parse(cachedResults);
}
```

## Best Practices

1. **Index Management**
   - Re-index nightly for consistency
   - Remove deleted items promptly
   - Update boost scores based on popularity

2. **Search Quality**
   - Maintain synonym dictionary
   - Monitor zero-result searches
   - A/B test ranking algorithms

3. **Performance**
   - Implement pagination (limit 20-50 per page)
   - Use CDN for static facets
   - Cache frequent searches

4. **Analytics**
   - Track search-to-conversion rate
   - Monitor query performance
   - Identify trending searches

## Troubleshooting

### No Results Found
1. Check if products are indexed: `db.searchindexes.count()`
2. Verify text indexes exist: `db.searchindexes.getIndexes()`
3. Test with simple query first

### Slow Searches
1. Add appropriate indexes
2. Reduce facet calculations
3. Consider external search service
4. Implement caching

### Synonyms Not Working
1. Check synonym is active: `db.searchsynonyms.find({ isActive: true })`
2. Verify synonym format
3. Clear search cache

## Migration Guide

### From MongoDB to Elasticsearch
1. Install Elasticsearch client
2. Update `SEARCH_PROVIDER=elasticsearch`
3. Run bulk indexing script
4. Test searches
5. Monitor performance

### From Elasticsearch to Algolia
1. Export data from Elasticsearch
2. Transform to Algolia format
3. Bulk upload to Algolia
4. Update configuration
5. Switch provider

## API Reference

See `/backend/src/routes/searchRoutes.js` for complete endpoint documentation.
