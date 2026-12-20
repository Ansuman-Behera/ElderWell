const Slot = require('../models/Slot');
const { Service } = require('../models/Service');
const Center = require('../models/Center');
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

// Ensures rolling 5-day slots exist for each active service's configured modes (and active centers for CENTER mode)
const ensureUpcomingSlots = async (serviceId = null, daysAhead = 5) => {
  const todayIst = getIstNow(0).dateStr;
  const targetDates = Array.from({ length: daysAhead }, (_, i) =>
    addDaysToDateStr(todayIst, i)
  );

  const serviceFilter = { isActive: true };
  if (serviceId) serviceFilter._id = serviceId;

  const [services, centers, existing] = await Promise.all([
    Service.find(serviceFilter).select('_id availableModes').lean(),
    Center.find({ isActive: true }).select('_id').lean(),
    Slot.find({
      ...(serviceId ? { service: serviceId } : {}),
      date: { $in: targetDates },
    })
      .select('service sessionMode center date')
      .lean(),
  ]);

  if (services.length === 0) return;

  const existingKeys = new Set(
    existing.map(
      (e) =>
        `${e.service.toString()}_${e.sessionMode || 'ONLINE'}_${
          e.center ? e.center.toString() : 'none'
        }_${e.date}`
    )
  );

  const toInsert = [];
  for (const svc of services) {
    const modes = svc.availableModes?.length ? svc.availableModes : ['ONLINE'];
    for (const mode of modes) {
      if (mode === 'CENTER') {
        for (const c of centers) {
          for (const d of targetDates) {
            const key = `${svc._id.toString()}_CENTER_${c._id.toString()}_${d}`;
            if (!existingKeys.has(key)) {
              for (const win of DEFAULT_WINDOWS) {
                toInsert.push({
                  service: svc._id,
                  sessionMode: 'CENTER',
                  center: c._id,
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
      } else {
        for (const d of targetDates) {
          const key = `${svc._id.toString()}_${mode}_none_${d}`;
          if (!existingKeys.has(key)) {
            for (const win of DEFAULT_WINDOWS) {
              toInsert.push({
                service: svc._id,
                sessionMode: mode,
                center: null,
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
    }
  }

  if (toInsert.length > 0) {
    await Slot.insertMany(toInsert);
  }
};

module.exports = ensureUpcomingSlots;