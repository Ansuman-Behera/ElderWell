const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { chatWithAssistant } = require('../controllers/chatController');

const chatLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many chat messages. Please wait a moment and try again.',
  },
});

router.post('/', chatLimiter, chatWithAssistant);

module.exports = router;