const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { OAuth2Client } = require('google-auth-library');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Signup route
router.post('/signup', async (req, res) => {
    const { username, email, password, confirmPassword, method } = req.body;

    if (password !== confirmPassword) {
        return res.status(400).json({ error: 'Passwords do not match' });
    }

    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({ username, email, password: hashedPassword, method: 'google' });
        await user.save();

        res.status(201).json({ message: 'User created successfully' });
    } catch (error) {
        console.error('Error during signup:', error); // Log the error details
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});


// Login route
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '1h' });

        res.status(200).json({ token: token, user: user.email });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

router.post('/google', async (req, res) => {
    try {
        const { token } = req.body;
        if (!token) {
            return res.status(400).json({ error: 'Google credential is required' });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID
        });
        const payload = ticket.getPayload();
        if (!payload?.email) {
            return res.status(401).json({ error: 'Unable to verify Google account' });
        }

        const { name, email } = payload;
        let user = await User.findOne({ email });
        if (!user) {
            user = await new User({
                username: name || email,
                email,
                password: token,
                method: 'google'
            }).save();
        }

        const jwt_token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '1h' });
        return res.status(200).json({ token: jwt_token, user: email });
    } catch (error) {
        console.error('Google login verification failed:', error.message);
        return res.status(401).json({ error: 'Invalid Google credential' });
    }
})

module.exports = router;
