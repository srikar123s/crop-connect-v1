const mongoose = require('mongoose');

const connectDB = async () => {
    const mongoUri = process.env.MONGO_URI?.trim();
    if (!mongoUri) {
        throw new Error('Set MONGO_URI in crop-connect-be/.env.');
    }

    await mongoose.connect(mongoUri);
    console.log('MongoDB connected');
};

module.exports = connectDB;
