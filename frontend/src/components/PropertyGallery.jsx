import { useEffect, useRef, useState } from 'react';

import {
    X,
    ChevronLeft,
    ChevronRight,
    Grid3X3,
    ImageOff
} from 'lucide-react';

import { getImageUrl } from '../utils/imageUrl';

import '../styles/PropertyGallery.css';

function PropertyGallery({ images = [], title = 'Property' }) {
    const photos = Array.isArray(images)
        ? images.filter(image =>
            typeof image === 'string' && image.trim()
        )
        : [];

    const total = photos.length;

    const [activeIndex, setActiveIndex] = useState(0);

    const dialogRef = useRef(null);

    const openGallery = (index = 0) => {
        setActiveIndex(index);

        if (!dialogRef.current.open) {
            dialogRef.current.showModal();
        }
    };

    const closeGallery = () => {
        dialogRef.current?.close();
    };

    const previousImage = () => {
        setActiveIndex(previous =>
            (previous - 1 + total) % total
        );
    };

    const nextImage = () => {
        setActiveIndex(previous =>
            (previous + 1) % total
        );
    };

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog || total === 0) {
            return;
        }

        const handleKeyboard = (event) => {
            if (!dialog.open) return;

            if (event.key === 'ArrowLeft') {
                event.preventDefault();

                setActiveIndex(previous =>
                    (previous - 1 + total) % total
                );
            }

            if (event.key === 'ArrowRight') {
                event.preventDefault();

                setActiveIndex(previous =>
                    (previous + 1) % total
                );
            }
        };

        window.addEventListener(
            'keydown',
            handleKeyboard
        );

        return () => {
            window.removeEventListener(
                'keydown',
                handleKeyboard
            );
        };

    }, [total]);

    if (total === 0) {
        return (
            <div className="gallery-empty">
                <ImageOff size={48} />

                <p>No property photos available</p>
            </div>
        );
    }

    const currentIndex = Math.min(
        activeIndex,
        total - 1
    );

    return (
        <section className="property-gallery">

            <div
                className={
                    `gallery-grid gallery-count-${Math.min(total, 5)}`
                }
            >

                {photos.slice(0, 5).map((image, index) => (

                    <button
                        type="button"
                        className={`gallery-photo gallery-photo-${index}`}
                        key={`${image}-${index}`}
                        onClick={() => openGallery(index)}
                        aria-label={`View photo ${index + 1}`}
                    >
                        <img
                            src={getImageUrl(image)}
                            alt={`${title} - Photo ${index + 1}`}
                            loading={index === 0 ? 'eager' : 'lazy'}
                        />
                    </button>

                ))}

            </div>

            <button
                type="button"
                className="gallery-show-all"
                onClick={() => openGallery(0)}
            >
                <Grid3X3 size={18} />

                Show all {total} photos
            </button>

            <dialog
                ref={dialogRef}
                className="gallery-viewer"
                aria-label={`${title} photo gallery`}
            >

                <header className="gallery-viewer-header">

                    <button
                        type="button"
                        className="gallery-close"
                        onClick={closeGallery}
                        aria-label="Close gallery"
                    >
                        <X size={25} />
                    </button>

                    <span className="gallery-counter">
                        {currentIndex + 1} / {total}
                    </span>

                    <span className="gallery-viewer-title">
                        {title}
                    </span>

                </header>

                <div className="gallery-viewer-content">

                    {total > 1 && (
                        <button
                            type="button"
                            className="gallery-nav gallery-prev"
                            onClick={previousImage}
                            aria-label="Previous photo"
                        >
                            <ChevronLeft size={30} />
                        </button>
                    )}

                    <img
                        className="gallery-full-image"
                        src={getImageUrl(photos[currentIndex])}
                        alt={`${title} - Photo ${currentIndex + 1}`}
                    />

                    {total > 1 && (
                        <button
                            type="button"
                            className="gallery-nav gallery-next"
                            onClick={nextImage}
                            aria-label="Next photo"
                        >
                            <ChevronRight size={30} />
                        </button>
                    )}

                </div>

                {total > 1 && (
                    <div className="gallery-thumbnails">

                        {photos.map((image, index) => (

                            <button
                                type="button"
                                key={`${image}-${index}`}
                                className={
                                    `gallery-thumbnail ${
                                        currentIndex === index
                                            ? 'active'
                                            : ''
                                    }`
                                }
                                onClick={() =>
                                    setActiveIndex(index)
                                }
                                aria-label={`View photo ${index + 1}`}
                                aria-pressed={currentIndex === index}
                            >
                                <img
                                    src={getImageUrl(image)}
                                    alt={`Thumbnail ${index + 1}`}
                                />
                            </button>

                        ))}

                    </div>
                )}

            </dialog>

        </section>
    );
}

export default PropertyGallery;