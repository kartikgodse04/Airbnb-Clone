import { useState } from 'react';
import { ImageOff, Users, BedDouble } from 'lucide-react';
import { Link } from 'react-router-dom';

import '../styles/PropertyCard.css';

function PropertyCard({ property }) {
    const [imageError, setImageError] = useState(false);

    const image = property.images?.[0];

    return (
        <Link
            to={`/property/${property._id}`}
            className="property-card-link"
        >
            <article className="property-card">

                <div className="property-image">

                    {image && !imageError ? (
                        <img
                            src={image}
                            alt={property.title}
                            onError={() => setImageError(true)}
                            loading="lazy"
                        />
                    ) : (
                        <div className="image-placeholder">
                            <ImageOff size={38} />
                            <span>Image unavailable</span>
                        </div>
                    )}

                    <span className="property-badge">
                        {property.category}
                    </span>

                </div>

                <div className="property-info">

                    <h3>{property.title}</h3>

                    <p className="property-location">
                        {property.location}
                    </p>

                    <div className="property-features">

                        <span>
                            <Users size={16} />
                            {property.maxGuests} guests
                        </span>

                        <span>
                            <BedDouble size={16} />
                            {property.bedrooms} bedrooms
                        </span>

                    </div>

                    <p className="property-price">
                        <strong>
                            ₹{Number(property.price).toLocaleString('en-IN')}
                        </strong>
                        {' '}night
                    </p>

                </div>

            </article>
        </Link>
    );
}

export default PropertyCard;