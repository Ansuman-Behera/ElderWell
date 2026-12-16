const Slot = require('../models/Slot');
const { Service } = require('../models/Service');
const { getIstNow } = require('../validators/inputValidators');

const DEFAULT_WINDOWS = [
  { startTime: '09:00', endTime: '09:45' },
  { startTime: '11:00', endTime: '11:45' },
  { startTime: '16:00', endTime: '16:45' },
];

const addDaysToDateStr = (baseDateStr, offsetDays) => {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return dt.toISOString().slice(0, 10);
};

// Ensures each active service has real MongoDB slots for Today + next 4 days (5 days total)
// Never overwrites dates where Admin already created/deactivated slots.
const ensureUpcomingSlots = async (serviceId = null, daysAhead = 5) => {
  const todayIst = getIstNow(0).dateStr;
  const targetDates = Array.from({ length: daysAhead }, (_, i) =>
    addDaysToDateStr(todayIst, i)
  );

  const serviceFilter = { isActive: true };
  if (serviceId) serviceFilter._id = serviceId;

  const services = await Service.find(serviceFilter).select('_id').lean();
  if (services.length === 0) return;

  const existing = await Slot.find({
    service: { $in: services.map((s) => s._id) },
    date: { $in: targetDates },
  })
    .select('service date')
    .lean();

  const existingPairs = new Set(
    existing.map((e) => `${e.service.toString()}_${e.date}`)
  );

  const toInsert = [];
  for (const svc of services) {
    for (const d of targetDates) {
      if (!existingPairs.has(`${svc._id.toString()}_${d}`)) {
        for (const win of DEFAULT_WINDOWS) {
          toInsert.push({
            service: svc._id,
            date: d,
            startTime: win.startTime,
            endTime: win.endTime,
            capacity: 3,
            bookedCount: 0,
            isActive: true,
          });
        }
      }
    }
  }

  if (toInsert.length > 0) {
    await Slot.insertMany(toInsert);
  }
};

module.exports = ensureUpcomingSlots;