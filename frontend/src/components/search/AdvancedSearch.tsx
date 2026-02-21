'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Filter, X, SlidersHorizontal, TrendingUp, Clock, Bookmark } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface SearchFilters {
    category?: string;
    brand?: string;
    vendor?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    tags?: string[];
}

interface SearchResult {
    entityId: string;
    entityType: string;
    title: string;
    description: string;
    facets: {
        category?: string;
        brand?: string;
        vendor?: string;
        tags?: string[];
    };
    numericFields: {
        price?: number;
        rating?: number;
    };
}

interface Facets {
    categories: { value: string; count: number }[];
    brands: { value: string; count: number }[];
    priceRanges: { _id: number; count: number }[];
}

export default function AdvancedSearch() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [facets, setFacets] = useState<Facets | null>(null);
    const [filters, setFilters] = useState<SearchFilters>({});
    const [showFilters, setShowFilters] = useState(false);
    const [loading, setLoading] = useState(false);
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [popularSearches, setPopularSearches] = useState<{ query: string; count: number }[]>([]);
    const [searchHistory, setSearchHistory] = useState<string[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Fetch popular searches on mount
    useEffect(() => {
        fetchPopularSearches();
        fetchSearchHistory();
    }, []);

    const fetchPopularSearches = async () => {
        try {
            const response = await fetch('/api/search/popular');
            const data = await response.json();
            setPopularSearches(data);
        } catch (error) {
            console.error('Failed to fetch popular searches:', error);
        }
    };

    const fetchSearchHistory = async () => {
        try {
            const response = await fetch('/api/search/history', {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                }
            });
            const data = await response.json();
            setSearchHistory(data.map((h: any) => h.query).slice(0, 5));
        } catch (error) {
            console.error('Failed to fetch search history:', error);
        }
    };

    // Debounced autocomplete
    useEffect(() => {
        if (query.length >= 2) {
            const timer = setTimeout(() => {
                fetchAutocomplete(query);
            }, 300);
            return () => clearTimeout(timer);
        } else {
            setSuggestions([]);
        }
    }, [query]);

    const fetchAutocomplete = async (q: string) => {
        try {
            const response = await fetch(`/api/search/autocomplete?q=${encodeURIComponent(q)}`);
            const data = await response.json();
            setSuggestions(data.map((s: any) => s.text));
            setShowSuggestions(true);
        } catch (error) {
            console.error('Autocomplete failed:', error);
        }
    };

    const performSearch = async (searchQuery?: string, newFilters?: SearchFilters, newPage: number = 1) => {
        const q = searchQuery ?? query;
        const f = newFilters ?? filters;

        if (!q.trim() && Object.keys(f).length === 0) return;

        setLoading(true);
        setShowSuggestions(false);

        try {
            const params = new URLSearchParams({
                q,
                page: newPage.toString(),
                limit: '20'
            });

            // Add filters
            if (f.category) params.append('category', f.category);
            if (f.brand) params.append('brand', f.brand);
            if (f.vendor) params.append('vendor', f.vendor);
            if (f.minPrice) params.append('minPrice', f.minPrice.toString());
            if (f.maxPrice) params.append('maxPrice', f.maxPrice.toString());
            if (f.minRating) params.append('minRating', f.minRating.toString());
            if (f.tags) f.tags.forEach(tag => params.append('tags', tag));

            const response = await fetch(`/api/search?${params}`);
            const data = await response.json();

            setResults(data.results);
            setFacets(data.facets);
            setTotalPages(data.pages);
            setPage(newPage);
        } catch (error) {
            console.error('Search failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        performSearch();
    };

    const handleSuggestionClick = (suggestion: string) => {
        setQuery(suggestion);
        setShowSuggestions(false);
        performSearch(suggestion);
    };

    const handleFilterChange = (key: keyof SearchFilters, value: any) => {
        const newFilters = { ...filters, [key]: value };
        setFilters(newFilters);
        performSearch(undefined, newFilters);
    };

    const removeFilter = (key: keyof SearchFilters) => {
        const newFilters = { ...filters };
        delete newFilters[key];
        setFilters(newFilters);
        performSearch(undefined, newFilters);
    };

    const clearAllFilters = () => {
        setFilters({});
        performSearch(undefined, {});
    };

    const trackClick = async (result: SearchResult, position: number) => {
        try {
            await fetch('/api/search/track-click', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    query,
                    entityType: result.entityType,
                    entityId: result.entityId,
                    position
                })
            });
        } catch (error) {
            console.error('Failed to track click:', error);
        }
    };

    const saveSearch = async () => {
        try {
            const name = prompt('Enter a name for this search:');
            if (!name) return;

            await fetch('/api/search/saved', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    name,
                    query,
                    filters,
                    entityType: 'product'
                })
            });

            alert('Search saved successfully!');
        } catch (error) {
            console.error('Failed to save search:', error);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* Search Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-6 bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">
                        Advanced Search
                    </h1>

                    {/* Search Bar */}
                    <form onSubmit={handleSearch} className="relative">
                        <div className="flex gap-2">
                            <div className="flex-1 relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <Input
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Search products, orders, vendors..."
                                    className="pl-10 pr-4 h-12 text-lg"
                                    onFocus={() => query.length >= 2 && setShowSuggestions(true)}
                                />

                                {/* Autocomplete Suggestions */}
                                {showSuggestions && suggestions.length > 0 && (
                                    <div className="absolute z-50 w-full mt-1 bg-white rounded-lg shadow-lg border border-gray-200 max-h-60 overflow-y-auto">
                                        {suggestions.map((suggestion, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => handleSuggestionClick(suggestion)}
                                                className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2"
                                            >
                                                <Search className="w-4 h-4 text-gray-400" />
                                                <span>{suggestion}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <Button
                                type="submit"
                                className="h-12 px-6 bg-gradient-to-r from-[#667eea] to-[#764ba2] hover:opacity-90"
                                disabled={loading}
                            >
                                {loading ? 'Searching...' : 'Search'}
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                className="h-12 px-4"
                                onClick={() => setShowFilters(!showFilters)}
                            >
                                <SlidersHorizontal className="w-5 h-5" />
                            </Button>

                            {query && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="h-12 px-4"
                                    onClick={saveSearch}
                                >
                                    <Bookmark className="w-5 h-5" />
                                </Button>
                            )}
                        </div>
                    </form>

                    {/* Active Filters */}
                    {Object.keys(filters).length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {filters.category && (
                                <div className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                                    <span>Category: {filters.category}</span>
                                    <button onClick={() => removeFilter('category')}>
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                            {filters.brand && (
                                <div className="flex items-center gap-2 bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm">
                                    <span>Brand: {filters.brand}</span>
                                    <button onClick={() => removeFilter('brand')}>
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                            {filters.minPrice && (
                                <div className="flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                                    <span>Min: ${filters.minPrice}</span>
                                    <button onClick={() => removeFilter('minPrice')}>
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                            {filters.maxPrice && (
                                <div className="flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                                    <span>Max: ${filters.maxPrice}</span>
                                    <button onClick={() => removeFilter('maxPrice')}>
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearAllFilters}
                                className="text-red-600 hover:text-red-700"
                            >
                                Clear all
                            </Button>
                        </div>
                    )}
                </div>

                {/* Popular & Recent Searches */}
                {results.length === 0 && !loading && (
                    <div className="grid md:grid-cols-2 gap-6 mb-8">
                        {/* Popular Searches */}
                        <div className="bg-white rounded-lg shadow-sm p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <TrendingUp className="w-5 h-5 text-[#667eea]" />
                                <h3 className="font-semibold">Popular Searches</h3>
                            </div>
                            <div className="space-y-2">
                                {popularSearches.map((search, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => {
                                            setQuery(search.query);
                                            performSearch(search.query);
                                        }}
                                        className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-lg flex items-center justify-between"
                                    >
                                        <span>{search.query}</span>
                                        <span className="text-sm text-gray-500">{search.count} searches</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Recent Searches */}
                        <div className="bg-white rounded-lg shadow-sm p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <Clock className="w-5 h-5 text-[#764ba2]" />
                                <h3 className="font-semibold">Recent Searches</h3>
                            </div>
                            <div className="space-y-2">
                                {searchHistory.map((search, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => {
                                            setQuery(search);
                                            performSearch(search);
                                        }}
                                        className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-lg"
                                    >
                                        {search}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Main Content */}
                <div className="grid md:grid-cols-4 gap-6">
                    {/* Filters Sidebar */}
                    {showFilters && facets && (
                        <div className="md:col-span-1 bg-white rounded-lg shadow-sm p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="font-semibold flex items-center gap-2">
                                    <Filter className="w-5 h-5" />
                                    Filters
                                </h3>
                            </div>

                            {/* Categories */}
                            {facets.categories && facets.categories.length > 0 && (
                                <div className="mb-6">
                                    <h4 className="font-medium mb-3">Category</h4>
                                    <div className="space-y-2">
                                        {facets.categories.slice(0, 10).map((cat) => (
                                            <button
                                                key={cat.value}
                                                onClick={() => handleFilterChange('category', cat.value)}
                                                className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 flex items-center justify-between ${filters.category === cat.value ? 'bg-blue-50 text-blue-700' : ''
                                                    }`}
                                            >
                                                <span>{cat.value}</span>
                                                <span className="text-sm text-gray-500">({cat.count})</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Brands */}
                            {facets.brands && facets.brands.length > 0 && (
                                <div className="mb-6">
                                    <h4 className="font-medium mb-3">Brand</h4>
                                    <div className="space-y-2">
                                        {facets.brands.slice(0, 10).map((brand) => (
                                            <button
                                                key={brand.value}
                                                onClick={() => handleFilterChange('brand', brand.value)}
                                                className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 flex items-center justify-between ${filters.brand === brand.value ? 'bg-purple-50 text-purple-700' : ''
                                                    }`}
                                            >
                                                <span>{brand.value}</span>
                                                <span className="text-sm text-gray-500">({brand.count})</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Price Range */}
                            <div className="mb-6">
                                <h4 className="font-medium mb-3">Price Range</h4>
                                <div className="space-y-3">
                                    <Input
                                        type="number"
                                        placeholder="Min price"
                                        value={filters.minPrice || ''}
                                        onChange={(e) => handleFilterChange('minPrice', parseFloat(e.target.value))}
                                    />
                                    <Input
                                        type="number"
                                        placeholder="Max price"
                                        value={filters.maxPrice || ''}
                                        onChange={(e) => handleFilterChange('maxPrice', parseFloat(e.target.value))}
                                    />
                                </div>
                            </div>

                            {/* Rating */}
                            <div className="mb-6">
                                <h4 className="font-medium mb-3">Minimum Rating</h4>
                                <select
                                    value={filters.minRating || ''}
                                    onChange={(e) => handleFilterChange('minRating', parseFloat(e.target.value))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                >
                                    <option value="">Any</option>
                                    <option value="4">4+ Stars</option>
                                    <option value="3">3+ Stars</option>
                                    <option value="2">2+ Stars</option>
                                </select>
                            </div>
                        </div>
                    )}

                    {/* Results */}
                    <div className={showFilters && facets ? 'md:col-span-3' : 'md:col-span-4'}>
                        {loading ? (
                            <div className="text-center py-12">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#667eea] mx-auto"></div>
                                <p className="mt-4 text-gray-600">Searching...</p>
                            </div>
                        ) : results.length > 0 ? (
                            <>
                                <div className="mb-4 text-sm text-gray-600">
                                    Showing {results.length} results for "{query}"
                                </div>

                                <div className="space-y-4">
                                    {results.map((result, idx) => (
                                        <div
                                            key={result.entityId}
                                            className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow cursor-pointer"
                                            onClick={() => {
                                                trackClick(result, idx);
                                                window.location.href = `/${result.entityType}/${result.entityId}`;
                                            }}
                                        >
                                            <h3 className="text-lg font-semibold mb-2">{result.title}</h3>
                                            <p className="text-gray-600 mb-4">{result.description}</p>
                                            <div className="flex items-center gap-4 text-sm">
                                                {result.facets.category && (
                                                    <span className="text-gray-500">Category: {result.facets.category}</span>
                                                )}
                                                {result.numericFields.price && (
                                                    <span className="font-semibold text-[#667eea]">
                                                        ${result.numericFields.price}
                                                    </span>
                                                )}
                                                {result.numericFields.rating && (
                                                    <span className="text-yellow-600">★ {result.numericFields.rating}</span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex justify-center gap-2 mt-8">
                                        <Button
                                            variant="outline"
                                            disabled={page === 1}
                                            onClick={() => performSearch(undefined, undefined, page - 1)}
                                        >
                                            Previous
                                        </Button>
                                        <span className="px-4 py-2">
                                            Page {page} of {totalPages}
                                        </span>
                                        <Button
                                            variant="outline"
                                            disabled={page === totalPages}
                                            onClick={() => performSearch(undefined, undefined, page + 1)}
                                        >
                                            Next
                                        </Button>
                                    </div>
                                )}
                            </>
                        ) : query ? (
                            <div className="text-center py-12">
                                <p className="text-gray-600 mb-4">No results found for "{query}"</p>
                                <Button variant="outline" onClick={() => setQuery('')}>
                                    Clear search
                                </Button>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
}
