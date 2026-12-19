import {
    LayoutGrid,
    House,
    Building2,
    Mountain,
    Waves,
    Trees,
    Tent,
    Castle
} from 'lucide-react';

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
    return (
        <div className="categories">
            {categories.map((category) => {
                const Icon = category.icon;

                return (
                    <button
                        key={category.name}
                        className={`category-item ${
                            selectedCategory === category.name
                                ? 'active'
                                : ''
                        }`}
                        onClick={() => onSelect(category.name)}
                    >
                        <Icon size={27} strokeWidth={1.7} />
                        <span>{category.name}</span>
                    </button>
                );
            })}
        </div>
    );
}

export default Categories;