import { useEffect, useState } from 'react';

import Categories from '../components/Categories';
import PropertyCard from '../components/PropertyCard';
import api from '../services/api';

function Home() {
    const [properties, setProperties] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;

        const fetchProperties = async () => {
            try {
                setLoading(true);
                setError('');

                const params = {};

                if (selectedCategory !== 'All') {
                    params.category = selectedCategory;
                }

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
                    setError('Unable to load properties. Please try again.');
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

    }, [selectedCategory]);

    return (
        <>
            <Categories
                selectedCategory={selectedCategory}
                onSelect={setSelectedCategory}
            />

            <main className="home-page">

                <div className="home-heading">
                    <h1>Find your perfect stay</h1>

                    <p>
                        Discover beautiful homes, villas
                        and unique stays around the world.
                    </p>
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
                        No properties found.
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