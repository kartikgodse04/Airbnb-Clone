
const mongoose = require('mongoose');
const Wishlist = require('../models/Wishlist');
const Property = require('../models/Property');


// Add property to wishlist
const addToWishlist = async (req, res) => {
    try {
        const { propertyId } = req.body;

        if (
            !propertyId ||
            !mongoose.isValidObjectId(propertyId)
        ) {
            return res.status(400).json({
                message: 'Valid property ID is required'
            });
        }

        const property = await Property.findOne({
            _id: propertyId,
            isAvailable: true
        });

        if (!property) {
            return res.status(404).json({
                message: 'Available property not found'
            });
        }

        const existingWishlist = await Wishlist.findOne({
            user: req.user.id,
            property: propertyId
        });

        if (existingWishlist) {
            return res.status(409).json({
                message: 'Property already exists in wishlist'
            });
        }

        const wishlist = await Wishlist.create({
            user: req.user.id,
            property: propertyId
        });

        return res.status(201).json({
            message: 'Property added to wishlist successfully',
            wishlist
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Property already exists in wishlist'
            });
        }

        console.error('Add wishlist error:', error);

        return res.status(500).json({
            message: 'Unable to add property to wishlist'
        });
    }
};


// Get logged-in user's wishlist
const getMyWishlist = async (req, res) => {
    try {

        const wishlist = await Wishlist.find({
            user: req.user.id
        })
        .populate({
            path: 'property',
            populate: {
                path: 'host',
                select: 'name'
            }
        })
        .sort({ createdAt: -1 });

        const validWishlist = wishlist.filter(
            item => item.property !== null
        );

        return res.status(200).json({
            total: validWishlist.length,
            wishlist: validWishlist
        });

    } catch (error) {

        console.error('Get wishlist error:', error);

        return res.status(500).json({
            message: 'Unable to fetch wishlist'
        });
    }
};


// Remove property from wishlist
const removeFromWishlist = async (req, res) => {
    try {

        const { propertyId } = req.params;

        if (!mongoose.isValidObjectId(propertyId)) {
            return res.status(400).json({
                message: 'Invalid property ID'
            });
        }

        const wishlist = await Wishlist.findOneAndDelete({
            user: req.user.id,
            property: propertyId
        });

        if (!wishlist) {
            return res.status(404).json({
                message: 'Property not found in your wishlist'
            });
        }

        return res.status(200).json({
            message: 'Property removed from wishlist successfully'
        });

    } catch (error) {

        console.error('Remove wishlist error:', error);

        return res.status(500).json({
            message: 'Unable to remove property from wishlist'
        });
    }
};


// Check whether property is saved
const checkWishlist = async (req, res) => {
    try {

        const { propertyId } = req.params;

        if (!mongoose.isValidObjectId(propertyId)) {
            return res.status(400).json({
                message: 'Invalid property ID'
            });
        }

        const wishlist = await Wishlist.exists({
            user: req.user.id,
            property: propertyId
        });

        return res.status(200).json({
            isSaved: Boolean(wishlist)
        });

    } catch (error) {

        console.error('Check wishlist error:', error);

        return res.status(500).json({
            message: 'Unable to check wishlist status'
        });
    }
};


module.exports = {
    addToWishlist,
    getMyWishlist,
    removeFromWishlist,
    checkWishlist
};
