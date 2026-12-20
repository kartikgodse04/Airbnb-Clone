
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import Categories from '../components/Categories';
import PropertyCard from '../components/PropertyCard';
import api from '../services/api';

function Home() {
    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [searchParams, setSearchParams] = useSearchParams();

    const selectedCategory = searchParams.get('category') || 'All';
    const searchQuery = searchParams.toString();

    const handleCategorySelect = (category) => {
        const params = new URLSearchParams(searchParams);

        if (category === 'All') {
            params.delete('category');
        } else {
            params.set('category', category);
        }

        setSearchParams(params);
    };

    useEffect(() => {
        let active = true;

        const fetchProperties = async () => {
            try {
                setLoading(true);
                setError('');

                const params = Object.fromEntries(
                    new URLSearchParams(searchQuery)
                );

                const response = await api.get('/properties', {
                    params
                });

                const data = Array.isArray(response.data)
                    ? response.data
                    : response.data.properties;

                if (!Array.isArray(data)) {
                    throw new Error('Unexpected API response');
                }

                if (active) {
                    setProperties(data);
                }

            } catch (error) {
                console.error(error);

                if (active) {
                    setError(
                        error.response?.data?.message ||
                        'Unable to load properties. Please try again.'
                    );
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchProperties();

        return () => {
            active = false;
        };

    }, [searchQuery]);

    const hasFilters = searchQuery.length > 0;

    return (
        <>
            <Categories
                selectedCategory={selectedCategory}
                onSelect={handleCategorySelect}
            />

            <main className="home-page">

                <div className="home-heading">

                    <h1>
                        {searchParams.get('location')
                            ? `Stays in ${searchParams.get('location')}`
                            : 'Find your perfect stay'}
                    </h1>

                    <p>
                        Discover beautiful homes, villas
                        and unique stays around the world.
                    </p>

                    {hasFilters && !loading && !error && (
                        <p>
                            {properties.length}{' '}
                            {properties.length === 1
                                ? 'property found'
                                : 'properties found'}
                        </p>
                    )}

                </div>

                {loading ? (
                    <div className="status-message">
                        Loading properties...
                    </div>
                ) : error ? (
                    <div className="status-message error-message">
                        {error}
                    </div>
                ) : properties.length === 0 ? (
                    <div className="status-message">
                        <h3>No properties found</h3>

                        <p>
                            Try changing your destination,
                            dates or guest count.
                        </p>

                        <button
                            type="button"
                            className="searchbar-submit"
                            style={{ margin: '20px auto' }}
                            onClick={() => setSearchParams({})}
                        >
                            Clear all filters
                        </button>
                    </div>
                ) : (
                    <div className="property-grid">

                        {properties.map((property) => (
                            <PropertyCard
                                key={property._id}
                                property={property}
                            />
                        ))}

                    </div>
                )}

            </main>
        </>
    );
}

export default Home;
