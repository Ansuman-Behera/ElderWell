const { Service } = require('../models/Service');
const Slot = require('../models/Slot');
const { getTodayDateStr } = require('../validators/inputValidators');

const buildLocalReliableReply = (message, services, slots) => {
  const q = message.toLowerCase();

  if (q.includes('emergency') || q.includes('chest pain') || q.includes('bleeding') || q.includes('faint')) {
    return {
      reply:
        'If this is a medical emergency, please call 108 or 112 immediately or visit the nearest hospital. ElderWell offers preventive wellness sessions, not emergency treatment.',
      suggestions: ['View all services', 'Contact helpline'],
    };
  }

  // Specific condition / category matching using live MongoDB services
  const findByCategory = (cat) => services.filter((s) => s.category === cat);

  if (q.includes('knee') || q.includes('joint') || q.includes('back') || q.includes('arthritis') || q.includes('pain') || q.includes('physio')) {
    const matched = findByCategory('Physiotherapy');
    if (matched.length > 0) {
      const s = matched[0];
      return {
        reply: `For joint or mobility discomfort, we recommend "${s.name}" (${s.duration} mins, ₹${s.price}). It focuses on reducing stiffness, improving balance, and safe daily movement.`,
        suggestions: ['Check available slots', 'How do I book?', 'Payment & COD options'],
      };
    }
  }

  if (q.includes('yoga') || q.includes('breathe') || q.includes('sleep') || q.includes('meditat') || q.includes('relax')) {
    const matched = findByCategory('Yoga and Meditation');
    if (matched.length > 0) {
      const s = matched[0];
      return {
        reply: `For flexibility, breathing, and peaceful sleep, try "${s.name}" (${s.duration} mins, ₹${s.price}). It is gentle and safe without straining knees.`,
        suggestions: ['Check available slots', 'How do I book?'],
      };
    }
  }

  if (q.includes('diet') || q.includes('food') || q.includes('meal') || q.includes('sugar') || q.includes('diabetes') || q.includes('heart') || q.includes('nutrition')) {
    const matched = findByCategory('Nutrition Consultation');
    if (matched.length > 0) {
      const s = matched[0];
      return {
        reply: `Our "${s.name}" (${s.duration} mins, ₹${s.price}) provides a personalized meal plan for heart health, blood sugar balance, and bone strength.`,
        suggestions: ['Check available slots', 'How do I book?'],
      };
    }
  }

  if (q.includes('memory') || q.includes('stress') || q.includes('lonely') || q.includes('mental') || q.includes('anxiety')) {
    const matched = findByCategory('Mental Wellness Support');
    if (matched.length > 0) {
      const s = matched[0];
      return {
        reply: `Our "${s.name}" (${s.duration} mins, ₹${s.price}) offers compassionate emotional support, mindfulness, and gentle memory exercises.`,
        suggestions: ['Check available slots', 'How do I book?'],
      };
    }
  }

  if (q.includes('fit') || q.includes('strength') || q.includes('balance') || q.includes('exercise') || q.includes('walk')) {
    const matched = findByCategory('Senior Fitness');
    if (matched.length > 0) {
      const s = matched[0];
      return {
        reply: `To build safe stamina and prevent falls, we offer "${s.name}" (${s.duration} mins, ₹${s.price}).`,
        suggestions: ['Check available slots', 'How do I book?'],
      };
    }
  }

  if (q.includes('cheap') || q.includes('lowest') || q.includes('affordable') || q.includes('budget')) {
    const sorted = [...services].sort((a, b) => a.price - b.price);
    if (sorted.length > 0) {
      const s = sorted[0];
      return {
        reply: `Our most affordable wellness session is "${s.name}" (${s.category}) at ₹${s.price} for ${s.duration} minutes.`,
        suggestions: ['View all services', 'Check available slots'],
      };
    }
  }

  if (q.includes('service') || q.includes('list') || q.includes('price') || q.includes('cost') || q.includes('offer')) {
    if (services.length === 0) {
      return {
        reply: 'No active wellness services are listed right now.',
        suggestions: ['Contact helpline'],
      };
    }
    const summary = services
      .map((s) => `• ${s.name} — ₹${s.price} (${s.duration} mins)`)
      .join('\n');
    return {
      reply: `Here are our active ElderWell services:\n${summary}`,
      suggestions: ['Check available slots', 'Payment & COD options', 'How do I book?'],
    };
  }

  if (q.includes('slot') || q.includes('time') || q.includes('available') || q.includes('today') || q.includes('tomorrow') || q.includes('schedule')) {
    if (slots.length === 0) {
      return {
        reply: 'No open appointment slots are available right now. Please check back later.',
        suggestions: ['View all services', 'Contact helpline'],
      };
    }
    const sample = slots
      .slice(0, 5)
      .map(
        (sl) =>
          `• ${sl.service?.name || 'Service'}: ${sl.date} (${sl.startTime}-${sl.endTime}), ${
            sl.capacity - sl.bookedCount
          } spots left`
      )
      .join('\n');
    return {
      reply: `Upcoming open appointment slots:\n${sample}`,
      suggestions: ['How do I book?', 'Payment & COD options'],
    };
  }

  if (q.includes('pay') || q.includes('cod') || q.includes('cash') || q.includes('razorpay') || q.includes('upi') || q.includes('refund')) {
    return {
      reply:
        'You can pay via Cash on Delivery (COD) at your session, or Pay Online through Razorpay (UPI, Card, Netbanking). Cancelled prepaid bookings automatically trigger a refund.',
      suggestions: ['How to cancel?', 'Check available slots'],
    };
  }

  if (q.includes('cancel') || q.includes('reschedule')) {
    return {
      reply:
        'Open your Dashboard → Upcoming Bookings and click "Cancel Booking". Your slot becomes available immediately and any prepaid amount is queued for refund.',
      suggestions: ['Payment & COD options', 'View all services'],
    };
  }

  if (q.includes('book') || q.includes('appointment') || q.includes('how')) {
    return {
      reply:
        'To book: 1) Sign in to ElderWell, 2) Choose a wellness service and pick a date & time slot, 3) Confirm with Cash on Delivery or Online Payment.',
      suggestions: ['View all services', 'Check available slots'],
    };
  }

  if (q.includes('contact') || q.includes('help') || q.includes('phone') || q.includes('support')) {
    return {
      reply:
        'Call our Senior Care Helpline at +91 1800-200-4500 (Mon–Sat, 8 AM–8 PM) or email care@elderwell.in.',
      suggestions: ['View all services', 'How do I book?'],
    };
  }

  return {
    reply: `I heard "${message}". I can help you compare our ${services.length} wellness services (physiotherapy, yoga, nutrition, fitness), check open appointment slots, or explain COD & online payments. What would you like to check?`,
    suggestions: ['View all services', 'Check available slots', 'Joint pain help', 'Payment & COD options'],
  };
};

// POST /api/chat
const chatWithAssistant = async (req, res, next) => {
  try {
    const { message, history = [] } = req.body;
    const cleaned = String(message || '').trim();

    if (!cleaned) {
      res.status(400);
      return next(new Error('Please enter or speak a question.'));
    }

    if (cleaned.length > 600) {
      res.status(400);
      return next(new Error('Message is too long. Please keep questions under 600 characters.'));
    }

    const today = getTodayDateStr();
    const [services, slots] = await Promise.all([
      Service.find({ isActive: true }).select('name category price duration').lean(),
      Slot.find({
        isActive: true,
        date: { $gte: today },
        $expr: { $lt: ['$bookedCount', '$capacity'] },
      })
        .populate('service', 'name')
        .sort({ date: 1, startTime: 1 })
        .limit(12)
        .lean(),
    ]);

    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    if (geminiKey) {
      try {
        const servicesContext = services
          .map((s) => `- ${s.name} (${s.category}): ₹${s.price}, ${s.duration} mins`)
          .join('\n');

        const slotsContext = slots
          .slice(0, 8)
          .map(
            (sl) =>
              `- ${sl.service?.name || 'Service'} on ${sl.date} (${sl.startTime}-${sl.endTime}), ${
                sl.capacity - sl.bookedCount
              } spots left`
          )
          .join('\n');

        const systemInstruction = `You are the ElderWell Care Assistant for senior citizens and their families.
Keep answers warm, simple, clear, and concise (under 100 words).
Never diagnose diseases or prescribe medicines; for emergencies advise calling 108/112.
Only quote services, prices, and slots from the live data below:

ACTIVE SERVICES:
${servicesContext || 'None listed right now.'}

UPCOMING OPEN SLOTS:
${slotsContext || 'No open slots right now.'}

PLATFORM FEATURES:
- Cash on Delivery (COD) and Razorpay Online Payment supported.
- Cancel anytime from Dashboard -> Upcoming Bookings.
- Helpline: +91 1800-200-4500 | care@elderwell.in.`;

        const recentTurns = Array.isArray(history)
          ? history.slice(-6).map((h) => ({
              role: h.sender === 'user' ? 'user' : 'model',
              parts: [{ text: String(h.text || '').slice(0, 400) }],
            }))
          : [];

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [...recentTurns, { role: 'user', parts: [{ text: cleaned }] }],
              generationConfig: { temperature: 0.4, maxOutputTokens: 250 },
            }),
          }
        );

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const aiText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (aiText) {
            return res.status(200).json({
              success: true,
              source: 'gemini',
              reply: aiText,
              suggestions: ['View all services', 'Check available slots', 'How do I book?'],
            });
          }
        }
      } catch (aiErr) {
        console.warn('Gemini fallback triggered:', aiErr.message);
      }
    }

    const fallback = buildLocalReliableReply(cleaned, services, slots);
    return res.status(200).json({
      success: true,
      source: 'assistant',
      reply: fallback.reply,
      suggestions: fallback.suggestions,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { chatWithAssistant };