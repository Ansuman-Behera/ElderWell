const ServiceArea = require('../models/ServiceArea');
const Center = require('../models/Center');
const { SESSION_MODES } = require('../models/Service');

const validateHybridBooking = async ({
  service,
  slot,
  sessionMode,
  homeAddress,
  centerId,
  paymentMethod,
}) => {
  const mode = String(sessionMode || '').toUpperCase().trim();
  if (!SESSION_MODES.includes(mode)) {
    const err = new Error('Please select a valid session mode (HOME, CENTER, or ONLINE).');
    err.statusCode = 400;
    throw err;
  }

  const allowedModes = service.availableModes?.length ? service.availableModes : ['ONLINE'];
  if (!allowedModes.includes(mode)) {
    const err = new Error(`${mode} mode is not available for "${service.name}".`);
    err.statusCode = 400;
    throw err;
  }

  if (slot.sessionMode !== mode) {
    const err = new Error(`Selected time slot is for ${slot.sessionMode}, not ${mode}.`);
    err.statusCode = 400;
    throw err;
  }

  // Enforce Payment Eligibility on backend
  if (mode === 'ONLINE' && paymentMethod === 'COD') {
    const err = new Error('Cash on Delivery (COD) is not available for ONLINE sessions. Please pay online via Razorpay.');
    err.statusCode = 400;
    throw err;
  }

  let validatedHomeAddress = undefined;
  let validatedCenterId = null;
  let centerDetails = undefined;

  if (mode === 'HOME') {
    const pinCode = String(homeAddress?.pinCode || '').trim();
    const addressLine = String(homeAddress?.addressLine || '').trim();

    if (!/^\d{6}$/.test(pinCode)) {
      const err = new Error('Please enter a valid 6-digit Indian PIN code for Home Visit.');
      err.statusCode = 400;
      throw err;
    }

    if (addressLine.length < 5) {
      const err = new Error('Please enter your complete street/house address for Home Visit.');
      err.statusCode = 400;
      throw err;
    }

    const area = await ServiceArea.findOne({
      pinCode,
      isActive: true,
      homeVisitAvailable: true,
    });

    if (!area) {
      const err = new Error(
        `Home Visit is currently unavailable for PIN code ${pinCode}. Please select Center Visit or Online Session.`
      );
      err.statusCode = 400;
      throw err;
    }

    validatedHomeAddress = {
      addressLine,
      city: String(homeAddress?.city || area.city).trim(),
      state: String(homeAddress?.state || area.state).trim(),
      pinCode,
    };
  }

  if (mode === 'CENTER') {
    if (!centerId) {
      const err = new Error('Please select a wellness center for Center Visit.');
      err.statusCode = 400;
      throw err;
    }

    const center = await Center.findOne({ _id: centerId, isActive: true });
    if (!center) {
      const err = new Error('Selected wellness center is unavailable or inactive.');
      err.statusCode = 404;
      throw err;
    }

    if (!slot.center || slot.center.toString() !== center._id.toString()) {
      const err = new Error('Selected slot does not belong to the chosen wellness center.');
      err.statusCode = 400;
      throw err;
    }

    validatedCenterId = center._id;
    centerDetails = {
      name: center.name,
      address: center.address,
      city: center.city,
      pinCode: center.pinCode,
    };
  }

  return {
    sessionMode: mode,
    homeAddress: validatedHomeAddress,
    center: validatedCenterId,
    centerDetails,
  };
};

module.exports = validateHybridBooking;