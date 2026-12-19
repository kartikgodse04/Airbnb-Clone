const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

// Add new property
const createProperty = async (req, res) => {
    try {
        if (req.user.role !== 'host') {
            return res.status(403).json({
                message: 'Only hosts can add properties'
            });
        }

        const {
            title,
            description,
            location,
            price,
            category,
            images,
            amenities,
            maxGuests,
            bedrooms,
            bathrooms
        } = req.body;

        const property = await Property.create({
            title,
            description,
            location,
            price,
            category,
            images,
            amenities,
            maxGuests,
            bedrooms,
            bathrooms,
            host: req.user.id
        });

        res.status(201).json({
            message: 'Property added successfully',
            property
        });

    } catch (error) {
        res.status(
            error.name === 'ValidationError' ? 400 : 500
        ).json({
            message: 'Failed to add property'
        });
    }
};

// Get all properties with search and filters
const getProperties = async (req, res) => {
    try {
        const {
            location,
            category,
            minPrice,
            maxPrice,
            guests
        } = req.query;

        const filter = {
            isAvailable: true
        };

        if (location) {
            if (typeof location !== 'string') {
                return res.status(400).json({
                    message: 'Invalid location'
                });
            }

            const safeLocation = location.replace(
                /[.*+?^${}()|[\]\\]/g, '\\$&'
            );

            filter.location = {
                $regex: safeLocation,
                $options: 'i'
            };
        }

        if (category) {
            if (typeof category !== 'string') {
                return res.status(400).json({
                    message: 'Invalid category'
                });
            }

            filter.category = category;
        }

        for (const value of [minPrice, maxPrice, guests]) {
            if (
                value !== undefined &&
                (
                    typeof value !== 'string' ||
                    value.trim() === '' ||
                    !Number.isFinite(Number(value)) ||
                    Number(value) < 0
                )
            ) {
                return res.status(400).json({
                    message: 'Invalid filter value'
                });
            }
        }

        if (
            minPrice &&
            maxPrice &&
            Number(minPrice) > Number(maxPrice)
        ) {
            return res.status(400).json({
                message: 'Invalid price range'
            });
        }

        if (minPrice || maxPrice) {
            filter.price = {};

            if (minPrice) {
                filter.price.$gte = Number(minPrice);
            }

            if (maxPrice) {
                filter.price.$lte = Number(maxPrice);
            }
        }

        if (guests) {
            if (
                !Number.isInteger(Number(guests)) ||
                Number(guests) < 1
            ) {
                return res.status(400).json({
                    message: 'Invalid guest count'
                });
            }

            filter.maxGuests = {
                $gte: Number(guests)
            };
        }

        const properties = await Property.find(filter)
            .populate('host', 'name');

        res.status(200).json(properties);

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch properties'
        });
    }
};

// Get single property
const getPropertyById = async (req, res) => {
    try {
        const property = await Property.findById(
            req.params.id
        ).populate('host', 'name');

        if (!property) {
            return res.status(404).json({
                message: 'Property not found'
            });
        }

        res.status(200).json(property);

    } catch (error) {
        res.status(
            error.name === 'CastError' ? 400 : 500
        ).json({
            message: 'Failed to fetch property'
        });
    }
};

// Update property
const updateProperty = async (req, res) => {
    try {
        const property = await Property.findById(
            req.params.id
        );

        if (!property) {
            return res.status(404).json({
                message: 'Property not found'
            });
        }

        if (
            req.user.role !== 'host' ||
            property.host.toString() !== req.user.id
        ) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        const allowedFields = [
            'title',
            'description',
            'location',
            'price',
            'category',
            'images',
            'amenities',
            'maxGuests',
            'bedrooms',
            'bathrooms',
            'isAvailable'
        ];

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                property[field] = req.body[field];
            }
        });

        await property.save();

        res.status(200).json({
            message: 'Property updated successfully',
            property
        });

    } catch (error) {
        res.status(
            ['ValidationError', 'CastError']
                .includes(error.name)
                ? 400 : 500
        ).json({
            message: 'Failed to update property'
        });
    }
};

// Delete property
const deleteProperty = async (req, res) => {
    try {
        const property = await Property.findById(
            req.params.id
        );

        if (!property) {
            return res.status(404).json({
                message: 'Property not found'
            });
        }

        if (
            req.user.role !== 'host' ||
            property.host.toString() !== req.user.id
        ) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        // Check existing bookings
        const existingBooking = await Booking.exists({
            property: property._id
        });

        if (existingBooking) {
            return res.status(409).json({
                message:
                    'Cannot delete a property with booking history. Mark it as unavailable instead.'
            });
        }

        // Check existing reviews
        const existingReview = await Review.exists({
            property: property._id
        });

        if (existingReview) {
            return res.status(409).json({
                message:
                    'Cannot delete a property with existing reviews. Mark it as unavailable instead.'
            });
        }

        await property.deleteOne();

        res.status(200).json({
            message: 'Property deleted successfully'
        });

    } catch (error) {
        res.status(
            error.name === 'CastError' ? 400 : 500
        ).json({
            message: 'Failed to delete property'
        });
    }
};

module.exports = {
    createProperty,
    getProperties,
    getPropertyById,
    updateProperty,
    deleteProperty
};