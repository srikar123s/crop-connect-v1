const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const {
    sendOrderNotification,
    retryPendingNotifications
} = require('../services/whatsappNotifications');

// Endpoint to send WhatsApp message
router.post('/send-whatsapp', async (req, res) => {
    try {
        const { orderId } = req.body;
        const order = orderId
            ? await Order.findOne({ orderId })
            : null;

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        const result = await sendOrderNotification(order);
        res.status(result.success ? 200 : 202).json({
            success: result.success,
            message: result.success ? 'Message sent' : 'Message queued for retry',
            notificationStatus: order.notificationStatus,
            sid: result.sid
        });
    } catch (error) {
        console.error('Error processing WhatsApp notification:', error);
        res.status(500).json({ success: false, message: 'Failed to process WhatsApp notification' });
    }
});

router.post('/retry-pending', async (req, res) => {
    try {
        const result = await retryPendingNotifications();
        res.status(200).json({ success: true, ...result });
    } catch (error) {
        console.error('Error retrying pending WhatsApp notifications:', error);
        res.status(500).json({ success: false, message: 'Failed to retry pending notifications' });
    }
});



module.exports = router;