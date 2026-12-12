const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    email: { type: String, required: true },
    orderId: {type:String, required:true},
    orderDate: {type:String, required:true},
    deliveryDate: {type:String, required:true},
    orderStatus: {type:String, required:true},
    orderItems: {type:Array, required:true},
    phoneNumber: { type: String, required: false },
    notificationStatus: {
        type: String,
        enum: ['not_required', 'pending', 'sent', 'failed'],
        default: 'pending'
    },
    notificationAttempts: { type: Number, default: 0 },
    notificationLastAttemptAt: { type: Date, required: false },
    notificationSentAt: { type: Date, required: false },
    notificationLastError: { type: String, required: false }

});

module.exports = mongoose.model('Order', orderSchema);
