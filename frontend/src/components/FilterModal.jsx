
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
    X,
    House,
    Building2,
    Mountain,
    Waves,
    Trees,
    Tent,
    Castle,
    LayoutGrid,
    SlidersHorizontal
} from 'lucide-react';

import '../styles/FilterModal.css';

const propertyTypes = [
    { name: 'All', icon: LayoutGrid },
    { name: 'Villa', icon: House },
    { name: 'Apartment', icon: Building2 },
    { name: 'Mountain', icon: Mountain },
    { name: 'Beach', icon: Waves },
    { name: 'Cabin', icon: Trees },
    { name: 'Camping', icon: Tent },
    { name: 'Luxury', icon: Castle }
];

function FilterModal({ onClose }) {
    const [searchParams, setSearchParams] = useSearchParams();

    const [minPrice, setMinPrice] = useState(
        searchParams.get('minPrice') || ''
    );

    const [maxPrice, setMaxPrice] = useState(
        searchParams.get('maxPrice') || ''
    );

    const [category, setCategory] = useState(
        searchParams.get('category') || 'All'
    );

    const [error, setError] = useState('');

    // Apply selected filters
    const handleApplyFilters = (event) => {
        event.preventDefault();
        setError('');

        if (
            (minPrice !== '' &&
                (!Number.isFinite(Number(minPrice)) ||
                    Number(minPrice) < 0)) ||
            (maxPrice !== '' &&
                (!Number.isFinite(Number(maxPrice)) ||
                    Number(maxPrice) < 0))
        ) {
            setError('Please enter a valid price range.');
            return;
        }

        if (
            minPrice !== '' &&
            maxPrice !== '' &&
            Number(minPrice) > Number(maxPrice)
        ) {
            setError('Minimum price cannot exceed maximum price.');
            return;
        }

        const params = new URLSearchParams(searchParams);

        params.delete('minPrice');
        params.delete('maxPrice');
        params.delete('category');

        if (minPrice !== '') {
            params.set('minPrice', minPrice);
        }

        if (maxPrice !== '') {
            params.set('maxPrice', maxPrice);
        }

        if (category !== 'All') {
            params.set('category', category);
        }

        setSearchParams(params);
        onClose();
    };

    // Reset price and property type
    const handleClearFilters = () => {
        setMinPrice('');
        setMaxPrice('');
        setCategory('All');
        setError('');
    };

    return (
        <div
            className="filter-modal-overlay"
            onClick={onClose}
        >

            <div
                className="filter-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="filter-modal-title"
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                        onClose();
                    }
                }}
            >

                {/* Modal Header */}
                <div className="filter-modal-header">

                    <button
                        type="button"
                        className="filter-close-button"
                        onClick={onClose}
                        aria-label="Close filters"
                        autoFocus
                    >
                        <X size={22} />
                    </button>

                    <h2 id="filter-modal-title">Filters</h2>

                    <SlidersHorizontal size={21} />

                </div>

                <form
                    className="filter-modal-form"
                    onSubmit={handleApplyFilters}
                >

                    <div className="filter-modal-content">

                        {/* Price Range */}
                        <section className="filter-section">

                            <h3>Price range</h3>

                            <p>Nightly prices in Indian Rupees</p>

                            <div className="filter-price-grid">

                                <div className="filter-price-field">

                                    <label htmlFor="filter-min-price">
                                        Minimum price
                                    </label>

                                    <div className="filter-price-input">

                                        <span>₹</span>

                                        <input
                                            id="filter-min-price"
                                            type="number"
                                            min="0"
                                            step="1"
                                            placeholder="0"
                                            value={minPrice}
                                            onChange={(event) => {
                                                setMinPrice(event.target.value);
                                                setError('');
                                            }}
                                        />

                                    </div>

                                </div>

                                <span className="filter-price-divider">
                                    —
                                </span>

                                <div className="filter-price-field">

                                    <label htmlFor="filter-max-price">
                                        Maximum price
                                    </label>

                                    <div className="filter-price-input">

                                        <span>₹</span>

                                        <input
                                            id="filter-max-price"
                                            type="number"
                                            min="0"
                                            step="1"
                                            placeholder="Any price"
                                            value={maxPrice}
                                            onChange={(event) => {
                                                setMaxPrice(event.target.value);
                                                setError('');
                                            }}
                                        />

                                    </div>

                                </div>

                            </div>

                            {/* Quick Price Options */}
                            <div className="filter-quick-prices">

                                <button
                                    type="button"
                                    onClick={() => {
                                        setMinPrice('0');
                                        setMaxPrice('3000');
                                        setError('');
                                    }}
                                >
                                    Under ₹3,000
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setMinPrice('3000');
                                        setMaxPrice('6000');
                                        setError('');
                                    }}
                                >
                                    ₹3,000 – ₹6,000
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setMinPrice('6000');
                                        setMaxPrice('');
                                        setError('');
                                    }}
                                >
                                    ₹6,000+
                                </button>

                            </div>

                        </section>

                        {/* Property Types */}
                        <section className="filter-section">

                            <h3>Property type</h3>

                            <p>Choose your preferred type of stay</p>

                            <div className="filter-type-grid">

                                {propertyTypes.map((type) => {
                                    const Icon = type.icon;

                                    return (
                                        <button
                                            key={type.name}
                                            type="button"
                                            aria-pressed={category === type.name}
                                            className={`filter-type-card ${
                                                category === type.name
                                                    ? 'selected'
                                                    : ''
                                            }`}
                                            onClick={() =>
                                                setCategory(type.name)
                                            }
                                        >
                                            <Icon size={27} strokeWidth={1.7} />

                                            <span>{type.name}</span>

                                        </button>
                                    );
                                })}

                            </div>

                        </section>

                        {error && (
                            <div className="filter-error" role="alert">
                                {error}
                            </div>
                        )}

                    </div>

                    {/* Modal Footer */}
                    <div className="filter-modal-footer">

                        <button
                            type="button"
                            className="filter-clear-button"
                            onClick={handleClearFilters}
                        >
                            Clear all
                        </button>

                        <button
                            type="submit"
                            className="filter-apply-button"
                        >
                            Show properties
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}

export default FilterModal;
