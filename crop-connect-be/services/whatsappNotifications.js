const twilio = require('twilio');
const Order = require('../models/Order');

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromWhatsAppNumber = process.env.TWILIO_WHATSAPP_FROM || '+12544544109';

const client = accountSid && authToken ? twilio(accountSid, authToken) : null;

function normalizePhoneNumber(phoneNumber) {
    const digits = String(phoneNumber || '').replace(/\D/g, '');
    if (!digits) return null;
    return digits.startsWith('91') ? `+${digits}` : `+91${digits}`;
}

function buildMessage(order) {
    const itemsList = (order.orderItems || [])
        .map((item) => `${item.name} - ${item.quantity} x ${item.price}`)
        .join('\n');

    return [
        'Order confirmation from Crop Connect',
        `Order ID: ${order.orderId}`,
        `Expected Delivery Date: ${order.deliveryDate}`,
        '',
        'Items:',
        itemsList,
        '',
        'Thank you for your purchase!'
    ].join('\n');
}

async function sendOrderNotification(order) {
    const to = normalizePhoneNumber(order.phoneNumber);
    const attemptAt = new Date();

    if (!to) {
        order.notificationStatus = 'failed';
        order.notificationLastAttemptAt = attemptAt;
        order.notificationLastError = 'Phone number is missing';
        await order.save();
        return { success: false, error: order.notificationLastError };
    }

    if (!client) {
        order.notificationStatus = 'pending';
        order.notificationAttempts = (order.notificationAttempts || 0) + 1;
        order.notificationLastAttemptAt = attemptAt;
        order.notificationLastError = 'Twilio credentials are not configured';
        await order.save();
        return { success: false, error: order.notificationLastError };
    }

    try {
        const message = await client.messages.create({
            body: buildMessage(order),
            from: fromWhatsAppNumber,
            to
        });

        order.notificationStatus = 'sent';
        order.notificationAttempts = (order.notificationAttempts || 0) + 1;
        order.notificationLastAttemptAt = attemptAt;
        order.notificationSentAt = new Date();
        order.notificationLastError = undefined;
        await order.save();
        return { success: true, sid: message.sid };
    } catch (error) {
        order.notificationStatus = 'pending';
        order.notificationAttempts = (order.notificationAttempts || 0) + 1;
        order.notificationLastAttemptAt = attemptAt;
        order.notificationLastError = error.message || 'Twilio delivery failed';
        await order.save();
        return { success: false, error: order.notificationLastError };
    }
}

async function retryPendingNotifications(limit = 25) {
    const pendingOrders = await Order.find({
        notificationStatus: { $in: ['pending', 'failed'] },
        phoneNumber: { $exists: true, $ne: '' }
    }).limit(limit);

    let sent = 0;
    let failed = 0;

    for (const order of pendingOrders) {
        const result = await sendOrderNotification(order);
        if (result.success) sent += 1;
        else failed += 1;
    }

    return { sent, failed, pending: pendingOrders.length };
}

module.exports = {
    sendOrderNotification,
    retryPendingNotifications,
    normalizePhoneNumber,
    buildMessage
};
