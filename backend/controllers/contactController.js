const ContactMessage = require('../models/ContactMessage');
const { sendAdminContactAlertEmail } = require('../services/emailService');
const { isValidName, isValidEmail, hasValidEmailMx } = require('../validators/inputValidators');

const submitContactForm = async (req, res, next) => {
  try {
    const { name, email, phone, subject, message, website } = req.body;

    if (website && String(website).trim().length > 0) {
      return res.status(200).json({
        success: true,
        message: 'Thank you for reaching out.',
      });
    }

    if (!name || !email || !subject || !message) {
      res.status(400);
      return next(new Error('Name, email, subject, and message are required'));
    }

    if (!isValidName(name)) {
      res.status(400);
      return next(new Error('Please enter a valid full name'));
    }

    if (!isValidEmail(email)) {
      res.status(400);
      return next(new Error('Please enter a valid, non-disposable email address'));
    }

    const mxValid = await hasValidEmailMx(email);
    if (!mxValid) {
      res.status(400);
      return next(new Error('Please enter an active email domain that can receive replies'));
    }

    if (String(message).trim().length < 10) {
      res.status(400);
      return next(new Error('Please enter a message of at least 10 characters'));
    }

    const savedMessage = await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim(),
      subject: subject.trim(),
      message: message.trim(),
    });

    sendAdminContactAlertEmail({ contactMessage: savedMessage });

    res.status(201).json({
      success: true,
      message: 'Thank you for reaching out. Our care team will contact you shortly.',
      contactMessage: savedMessage,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { submitContactForm };