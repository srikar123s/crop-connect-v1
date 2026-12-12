const app = require('./app');
const connectDB = require('./config/db');
const { retryPendingNotifications } = require('./services/whatsappNotifications');
const PORT = process.env.PORT || 5000;

function startNotificationRetries() {
    console.log(`Server running on port ${PORT}`);

    setTimeout(() => {
        retryPendingNotifications().catch((error) => {
            console.error('Initial pending WhatsApp retry failed:', error.message);
        });
    }, 10000);

    setInterval(() => {
        retryPendingNotifications().catch((error) => {
            console.error('Pending WhatsApp retry failed:', error.message);
        });
    }, 5 * 60 * 1000);
}

async function start() {
    await connectDB();
    app.listen(PORT, startNotificationRetries);
}

start().catch((error) => {
    const message = error.message.replace(/mongodb(?:\+srv)?:\/\/[^\s'"]+/gi, '[connection string hidden]');
    console.error('Could not start the Crop Connect API.', message);
    process.exit(1);
});
