const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

const { validateImages } = require('../utils/validateImages');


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


        // Validate property images

        const imageError = await validateImages(images);

        if (imageError) {
            return res.status(400).json({
                message: imageError
            });
        }


        // Create property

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

        console.error(
            'Create property error:',
            error.message
        );

        const isValidationError = [
            'ValidationError',
            'CastError'
        ].includes(error.name);

        res.status(isValidationError ? 400 : 500).json({
            message: isValidationError
                ? error.message
                : 'Failed to add property'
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
            guests,
            checkIn,
            checkOut
        } = req.query;

        const filter = {
            isAvailable: true
        };


        // Location filter

        if (location) {

            if (typeof location !== 'string') {
                return res.status(400).json({
                    message: 'Invalid location'
                });
            }

            const safeLocation = location.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            );

            filter.location = {
                $regex: safeLocation,
                $options: 'i'
            };

        }


        // Category filter

        if (category) {

            if (typeof category !== 'string') {
                return res.status(400).json({
                    message: 'Invalid category'
                });
            }

            if (category.toLowerCase() !== 'all') {
                filter.category = category;
            }

        }


        // Validate numeric filters

        for (const value of [
            minPrice,
            maxPrice,
            guests
        ]) {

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


        // Validate price range

        if (
            minPrice !== undefined &&
            maxPrice !== undefined &&
            Number(minPrice) > Number(maxPrice)
        ) {

            return res.status(400).json({
                message: 'Invalid price range'
            });

        }


        // Price filter

        if (
            minPrice !== undefined ||
            maxPrice !== undefined
        ) {

            filter.price = {};

            if (minPrice !== undefined) {
                filter.price.$gte = Number(minPrice);
            }

            if (maxPrice !== undefined) {
                filter.price.$lte = Number(maxPrice);
            }

        }


        // Guest capacity filter

        if (guests !== undefined) {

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


        // Date availability filter

        if (
            checkIn !== undefined ||
            checkOut !== undefined
        ) {

            const datePattern = /^\d{4}-\d{2}-\d{2}$/;

            if (
                typeof checkIn !== 'string' ||
                typeof checkOut !== 'string' ||
                !datePattern.test(checkIn) ||
                !datePattern.test(checkOut)
            ) {

                return res.status(400).json({
                    message:
                        'Valid check-in and check-out dates are required'
                });

            }

            const startDate = new Date(checkIn);
            const endDate = new Date(checkOut);


            // Validate selected dates

            if (
                Number.isNaN(startDate.getTime()) ||
                Number.isNaN(endDate.getTime()) ||
                startDate.toISOString().slice(0, 10) !== checkIn ||
                endDate.toISOString().slice(0, 10) !== checkOut
            ) {

                return res.status(400).json({
                    message: 'Invalid dates'
                });

            }


            // Get today's date

            const today = new Date();

            today.setUTCHours(0, 0, 0, 0);


            // Prevent past check-in dates

            if (startDate < today) {

                return res.status(400).json({
                    message: 'Check-in cannot be in the past'
                });

            }


            // Validate checkout date

            if (endDate <= startDate) {

                return res.status(400).json({
                    message: 'Check-out must be after check-in'
                });

            }


            // Find properties already booked

            const bookedPropertyIds = await Booking.distinct(
                'property',
                {
                    status: {
                        $in: ['pending', 'confirmed']
                    },

                    checkIn: {
                        $lt: endDate
                    },

                    checkOut: {
                        $gt: startDate
                    }
                }
            );


            // Exclude already booked properties

            filter._id = {
                $nin: bookedPropertyIds
            };

        }


        // Fetch matching properties

        const properties = await Property.find(filter)
            .populate('host', 'name')
            .sort({ createdAt: -1 });

        res.status(200).json(properties);

    } catch (error) {

        console.error(
            'Property search error:',
            error.message
        );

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

        console.error(
            'Get property error:',
            error.message
        );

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


        // Check property exists

        if (!property) {

            return res.status(404).json({
                message: 'Property not found'
            });

        }


        // Verify host ownership

        if (
            req.user.role !== 'host' ||
            property.host.toString() !== String(req.user.id)
        ) {

            return res.status(403).json({
                message: 'Access denied'
            });

        }


        // Validate updated images

        if (req.body.images !== undefined) {

            const imageError = await validateImages(
                req.body.images
            );

            if (imageError) {

                return res.status(400).json({
                    message: imageError
                });

            }

        }


        // Allowed property fields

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


        // Update allowed fields only

        allowedFields.forEach(field => {

            if (req.body[field] !== undefined) {
                property[field] = req.body[field];
            }

        });


        // Save updated property

        await property.save();

        res.status(200).json({
            message: 'Property updated successfully',
            property
        });

    } catch (error) {

        console.error(
            'Update property error:',
            error.message
        );

        const isValidationError = [
            'ValidationError',
            'CastError'
        ].includes(error.name);

        res.status(isValidationError ? 400 : 500).json({
            message: isValidationError
                ? error.message
                : 'Failed to update property'
        });

    }
};


// Delete property

const deleteProperty = async (req, res) => {
    try {

        const property = await Property.findById(
            req.params.id
        );


        // Check property exists

        if (!property) {

            return res.status(404).json({
                message: 'Property not found'
            });

        }


        // Verify host ownership

        if (
            req.user.role !== 'host' ||
            property.host.toString() !== String(req.user.id)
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


        // Delete property

        await property.deleteOne();

        res.status(200).json({
            message: 'Property deleted successfully'
        });

    } catch (error) {

        console.error(
            'Delete property error:',
            error.message
        );

        res.status(
            error.name === 'CastError' ? 400 : 500
        ).json({
            message: 'Failed to delete property'
        });

    }
};


// Export controllers

module.exports = {
    createProperty,
    getProperties,
    getPropertyById,
    updateProperty,
    deleteProperty
};