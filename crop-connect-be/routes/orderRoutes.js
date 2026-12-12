const express = require('express');
const Order = require('../models/Order');
const { sendOrderNotification } = require('../services/whatsappNotifications');
const router = express.Router();

router.post('/', async (req, res) => {
    try {
        const phoneDigits = String(req.body.phoneNumber || '').replace(/\D/g, '');
        const localPhoneNumber = phoneDigits.startsWith('91') && phoneDigits.length === 12
            ? phoneDigits.slice(2)
            : phoneDigits;

        if (!/^[0-9]{10}$/.test(localPhoneNumber)) {
            return res.status(400).json({ message: 'A valid 10-digit mobile number is required' });
        }

        const order = new Order({
            ...req.body,
            phoneNumber: localPhoneNumber,
            orderStatus: 'confirmed',
            notificationStatus: req.body.phoneNumber ? 'pending' : 'not_required'
        });
        const savedOrder = await order.save();

        if (savedOrder.phoneNumber) {
            sendOrderNotification(savedOrder).catch((error) => {
                console.error(`WhatsApp notification failed for order ${savedOrder.orderId}:`, error.message);
            });
        }

        res.status(201).json({
            order: savedOrder,
            notification: {
                status: savedOrder.notificationStatus
            }
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

module.exports = router;

