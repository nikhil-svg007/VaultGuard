const { redisClient } = require('../config/redis');

const rateLimiter = async (req, res, next) => {
  // Redis bypassed for local development without Redis installed
  next();
};

module.exports = rateLimiter;
