const ServiceArea = require('../models/ServiceArea');
const Center = require('../models/Center');

// GET /api/locations/check-pin/:pinCode (Public)
const checkPinServiceability = async (req, res, next) => {
  try {
    const pinCode = String(req.params.pinCode || '').trim();
    if (!/^\d{6}$/.test(pinCode)) {
      res.status(400);
      return next(new Error('Please enter a valid 6-digit Indian PIN code.'));
    }

    const area = await ServiceArea.findOne({ pinCode });

    if (!area || !area.isActive || !area.homeVisitAvailable) {
      return res.status(200).json({
        success: true,
        serviceable: false,
        pinCode,
        message: `Home Visit is not currently available for PIN code ${pinCode}. You may choose a Center Visit or Online Session instead.`,
      });
    }

    res.status(200).json({
      success: true,
      serviceable: true,
      pinCode: area.pinCode,
      area: {
        _id: area._id,
        pinCode: area.pinCode,
        city: area.city,
        state: area.state,
      },
      message: `Home Visit is available in ${area.city}, ${area.state} (${area.pinCode}).`,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/locations/centers (Public)
const getActiveCenters = async (req, res, next) => {
  try {
    const centers = await Center.find({ isActive: true }).sort({ city: 1, name: 1 });
    res.status(200).json({
      success: true,
      count: centers.length,
      centers,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/locations/admin/service-areas
const getAllServiceAreas = async (req, res, next) => {
  try {
    const areas = await ServiceArea.find().sort({ city: 1, pinCode: 1 });
    res.status(200).json({ success: true, count: areas.length, serviceAreas: areas });
  } catch (error) {
    next(error);
  }
};

// POST /api/locations/admin/service-areas
const createServiceArea = async (req, res, next) => {
  try {
    const { pinCode, city, state, homeVisitAvailable, isActive } = req.body;
    if (!pinCode || !city || !state) {
      res.status(400);
      return next(new Error('PIN code, city, and state are required'));
    }

    const area = await ServiceArea.create({
      pinCode: String(pinCode).trim(),
      city: city.trim(),
      state: state.trim(),
      homeVisitAvailable: homeVisitAvailable !== undefined ? Boolean(homeVisitAvailable) : true,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({
      success: true,
      message: 'Service area PIN code added successfully',
      serviceArea: area,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/locations/admin/service-areas/:id
const updateServiceArea = async (req, res, next) => {
  try {
    const area = await ServiceArea.findById(req.params.id);
    if (!area) {
      res.status(404);
      return next(new Error('Service area not found'));
    }

    const { pinCode, city, state, homeVisitAvailable, isActive } = req.body;
    if (pinCode !== undefined) area.pinCode = String(pinCode).trim();
    if (city !== undefined) area.city = city.trim();
    if (state !== undefined) area.state = state.trim();
    if (homeVisitAvailable !== undefined) area.homeVisitAvailable = Boolean(homeVisitAvailable);
    if (isActive !== undefined) area.isActive = Boolean(isActive);

    await area.save();
    res.status(200).json({
      success: true,
      message: 'Service area updated successfully',
      serviceArea: area,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/locations/admin/service-areas/:id
const deleteServiceArea = async (req, res, next) => {
  try {
    const area = await ServiceArea.findById(req.params.id);
    if (!area) {
      res.status(404);
      return next(new Error('Service area not found'));
    }
    area.isActive = false;
    await area.save();
    res.status(200).json({ success: true, message: 'Service area deactivated' });
  } catch (error) {
    next(error);
  }
};

// GET /api/locations/admin/centers
const getAllCentersAdmin = async (req, res, next) => {
  try {
    const centers = await Center.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: centers.length, centers });
  } catch (error) {
    next(error);
  }
};

// POST /api/locations/admin/centers
const createCenter = async (req, res, next) => {
  try {
    const { name, address, city, state, pinCode, phone, isActive } = req.body;
    if (!name || !address || !city || !state || !pinCode) {
      res.status(400);
      return next(new Error('Center name, address, city, state, and PIN code are required'));
    }

    const center = await Center.create({
      name: name.trim(),
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      pinCode: String(pinCode).trim(),
      phone: phone?.trim() || '',
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({
      success: true,
      message: 'Wellness center added successfully',
      center,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/locations/admin/centers/:id
const updateCenter = async (req, res, next) => {
  try {
    const center = await Center.findById(req.params.id);
    if (!center) {
      res.status(404);
      return next(new Error('Wellness center not found'));
    }

    const { name, address, city, state, pinCode, phone, isActive } = req.body;
    if (name !== undefined) center.name = name.trim();
    if (address !== undefined) center.address = address.trim();
    if (city !== undefined) center.city = city.trim();
    if (state !== undefined) center.state = state.trim();
    if (pinCode !== undefined) center.pinCode = String(pinCode).trim();
    if (phone !== undefined) center.phone = phone.trim();
    if (isActive !== undefined) center.isActive = Boolean(isActive);

    await center.save();
    res.status(200).json({
      success: true,
      message: 'Wellness center updated successfully',
      center,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/locations/admin/centers/:id
const deleteCenter = async (req, res, next) => {
  try {
    const center = await Center.findById(req.params.id);
    if (!center) {
      res.status(404);
      return next(new Error('Wellness center not found'));
    }
    center.isActive = false;
    await center.save();
    res.status(200).json({ success: true, message: 'Wellness center deactivated' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  checkPinServiceability,
  getActiveCenters,
  getAllServiceAreas,
  createServiceArea,
  updateServiceArea,
  deleteServiceArea,
  getAllCentersAdmin,
  createCenter,
  updateCenter,
  deleteCenter,
};