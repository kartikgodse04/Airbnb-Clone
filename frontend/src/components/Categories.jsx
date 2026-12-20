
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
    LayoutGrid,
    House,
    Building2,
    Mountain,
    Waves,
    Trees,
    Tent,
    Castle,
    SlidersHorizontal
} from 'lucide-react';

import FilterModal from './FilterModal';

import '../styles/Categories.css';

const categories = [
    { name: 'All', icon: LayoutGrid },
    { name: 'Villa', icon: House },
    { name: 'Apartment', icon: Building2 },
    { name: 'Mountain', icon: Mountain },
    { name: 'Beach', icon: Waves },
    { name: 'Cabin', icon: Trees },
    { name: 'Camping', icon: Tent },
    { name: 'Luxury', icon: Castle }
];

function Categories({ selectedCategory, onSelect }) {
    const [filterOpen, setFilterOpen] = useState(false);

    const [searchParams] = useSearchParams();

    const activeFilterCount =
        Number(searchParams.has('minPrice') ||
            searchParams.has('maxPrice')) +
        Number(selectedCategory !== 'All');

    return (
        <>
            <div className="categories-container">

                {/* Category List */}
                <div className="categories">

                    {categories.map((category) => {
                        const Icon = category.icon;

                        return (
                            <button
                                key={category.name}
                                type="button"
                                aria-pressed={
                                    selectedCategory === category.name
                                }
                                className={`category-item ${
                                    selectedCategory === category.name
                                        ? 'active'
                                        : ''
                                }`}
                                onClick={() => onSelect(category.name)}
                            >
                                <Icon
                                    size={27}
                                    strokeWidth={1.7}
                                />

                                <span>{category.name}</span>

                            </button>
                        );
                    })}

                </div>

                {/* Filters Button */}
                <div className="category-filter-wrapper">

                    <button
                        type="button"
                        className={`category-filter-button ${
                            activeFilterCount > 0
                                ? 'filter-active'
                                : ''
                        }`}
                        onClick={() => setFilterOpen(true)}
                        aria-label="Open property filters"
                        aria-haspopup="dialog"
                    >
                        <SlidersHorizontal size={19} />

                        <span>Filters</span>

                        {activeFilterCount > 0 && (
                            <span className="category-filter-count">
                                {activeFilterCount}
                            </span>
                        )}

                    </button>

                </div>

            </div>

            {/* Filter Modal */}
            {filterOpen && (
                <FilterModal
                    onClose={() => setFilterOpen(false)}
                />
            )}
        </>
    );
}

export default Categories;
