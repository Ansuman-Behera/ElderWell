const { Service, SERVICE_CATEGORIES, SESSION_MODES } = require('../models/Service');
const Slot = require('../models/Slot');
const ensureUpcomingSlots = require('../utils/ensureUpcomingSlots');
const { getFutureSlotCondition } = require('../validators/inputValidators');

const getServices = async (req, res, next) => {
  try {
    const { search, category, mode, sort, includeInactive } = req.query;
    const filter = {};

    if (includeInactive !== 'true') filter.isActive = true;
    if (category && category !== 'ALL') filter.category = category;
    if (mode && SESSION_MODES.includes(mode)) filter.availableModes = mode;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') sortOption = { price: 1 };
    if (sort === 'price_desc') sortOption = { price: -1 };

    const services = await Service.find(filter).sort(sortOption);

    res.status(200).json({
      success: true,
      count: services.length,
      categories: SERVICE_CATEGORIES,
      sessionModes: SESSION_MODES,
      services,
    });
  } catch (error) {
    next(error);
  }
};

const getServiceById = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      res.status(404);
      return next(new Error('Wellness service not found'));
    }

    if (service.isActive) await ensureUpcomingSlots(service._id, 5);

    const availableSlots = await Slot.find({
      service: service._id,
      isActive: true,
      $expr: { $lt: ['$bookedCount', '$capacity'] },
      ...getFutureSlotCondition(),
    })
      .populate('center', 'name city pinCode')
      .sort({ date: 1, startTime: 1 });

    res.status(200).json({
      success: true,
      service,
      availableSlots,
    });
  } catch (error) {
    next(error);
  }
};

const parseAvailableModes = (input) => {
  if (!Array.isArray(input)) return null;
  const cleaned = [...new Set(input.map((m) => String(m).toUpperCase().trim()))].filter((m) =>
    SESSION_MODES.includes(m)
  );
  return cleaned.length > 0 ? cleaned : null;
};

const createService = async (req, res, next) => {
  try {
    const {
      name,
      description,
      benefits,
      category,
      availableModes,
      image,
      price,
      duration,
      isActive,
    } = req.body;

    if (!name || !description || !category || price === undefined || !duration) {
      res.status(400);
      return next(new Error('Name, description, category, price, and duration are required'));
    }

    const validModes = parseAvailableModes(availableModes) || ['ONLINE'];

    const parsedBenefits = Array.isArray(benefits)
      ? benefits.map((b) => String(b).trim()).filter(Boolean)
      : typeof benefits === 'string'
      ? benefits.split('\n').map((b) => b.trim()).filter(Boolean)
      : [];

    const service = await Service.create({
      name: name.trim(),
      description: description.trim(),
      benefits: parsedBenefits,
      category,
      availableModes: validModes,
      image: image?.trim() || undefined,
      price: Number(price),
      duration: Number(duration),
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({
      success: true,
      message: 'Wellness service created successfully',
      service,
    });
  } catch (error) {
    next(error);
  }
};

const updateService = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      res.status(404);
      return next(new Error('Wellness service not found'));
    }

    const {
      name,
      description,
      benefits,
      category,
      availableModes,
      image,
      price,
      duration,
      isActive,
    } = req.body;

    if (name !== undefined) service.name = name.trim();
    if (description !== undefined) service.description = description.trim();
    if (category !== undefined) service.category = category;
    if (image !== undefined && image.trim()) service.image = image.trim();
    if (price !== undefined) service.price = Number(price);
    if (duration !== undefined) service.duration = Number(duration);
    if (isActive !== undefined) service.isActive = Boolean(isActive);

    if (availableModes !== undefined) {
      const parsedModes = parseAvailableModes(availableModes);
      if (!parsedModes) {
        res.status(400);
        return next(new Error('At least one valid session mode (HOME, CENTER, ONLINE) is required'));
      }
      service.availableModes = parsedModes;
    }

    if (benefits !== undefined) {
      service.benefits = Array.isArray(benefits)
        ? benefits.map((b) => String(b).trim()).filter(Boolean)
        : String(benefits).split('\n').map((b) => b.trim()).filter(Boolean);
    }

    await service.save();

    res.status(200).json({
      success: true,
      message: 'Wellness service updated successfully',
      service,
    });
  } catch (error) {
    next(error);
  }
};

const deleteService = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      res.status(404);
      return next(new Error('Wellness service not found'));
    }

    service.isActive = false;
    await service.save();

    res.status(200).json({
      success: true,
      message: 'Wellness service deactivated successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getServices, getServiceById, createService, updateService, deleteService };