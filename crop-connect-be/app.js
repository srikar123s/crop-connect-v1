const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const cors = require('cors');
const productRoutes = require('./routes/productRoutes');
const userRoutes =  require('./routes/auth');
const orderRoutes = require('./routes/orderRoutes');
const whatRoutes = require('./routes/whatRoutes');

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/products', productRoutes);
app.use('/api/auth',  userRoutes);
app.use('/api/orders',orderRoutes);
app.use('/api/twilio',whatRoutes);




module.exports = app;
