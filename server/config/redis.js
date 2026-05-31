const { createClient } = require('redis');

// Initialize Redis client
const redisClient = createClient({
  url: process.env.REDIS_URL
});

redisClient.on('error', (err) => console.log('Redis Client Error', err));

// Connect to Redis
const connectRedis = async () => {
  console.log('Redis bypassed for local development');
};

module.exports = { redisClient, connectRedis };
