const { redisPassword, redisURL, sourceURL } = require('./info');
const axios = require('axios');
// Secure endpoint to proxy the sensitive script
app.get('/secure-script.js', async (req, res) => {
    try {
        const response = await axios.get(sourceURL);
        res.set('Content-Type', 'application/javascript');
        res.send(response.data);
    } catch (error) {
        res.status(500).send('// Error loading script');
    }
});

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const redis = require('redis');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static('public'));

const redisClient = redis.createClient({
    url: redisURL,
    password: redisPassword
});

redisClient.on('error', (err) => console.log('Redis Client Error', err));

redisClient.connect();

const serverRedis = redisClient.duplicate();
const { v4: uuidv4 } = require('uuid');

serverRedis.connect().then(() => {
    const channels = ['vegetables', 'fruits', 'breads'];

    channels.forEach((channel) => {
        serverRedis.subscribe(channel, async (message) => {
            const item = JSON.parse(message);
            const itemId = uuidv4();
            await redisClient.hSet(`item:${itemId}`, item);

            const itemWithId = { ...item, id: itemId };
            wss.clients.forEach((client) => {
                if (client.readyState === WebSocket.OPEN) {
                    client.send(JSON.stringify({ channel, message: JSON.stringify(itemWithId) }));
                }
            });
        });
    });
});

wss.on('connection', (ws) => {
    ws.on('message', async (message) => {
        const { type, items } = JSON.parse(message);
        if (type === 'checkout') {
            let totalCost = 0;
            for (const itemId of items) {
                const itemData = await redisClient.hGetAll(`item:${itemId}`);
                totalCost += parseFloat(itemData.price || 0);
            }
            ws.send(JSON.stringify({ type: 'checkoutResponse', totalCost }));
        }
    });
});

server.listen(3000, () => {
    console.log('Server is running on port: 3000');
});
