export const FAQ_CATEGORIES = [
  {
    category: 'Account & Registration',
    items: [
      {
        id: 'create-account',
        question: 'How do I create an ElderWell account?',
        answer:
          'Click "Register" in the top navigation bar and enter your Full Name, a trusted Email Address (such as Gmail, Outlook, Yahoo, iCloud, Proton, or an institutional email), Phone Number, and a strong Password. We will send a 6-digit verification OTP to your email (valid for 5 minutes) to verify your account before activation.',
      },
      {
        id: 'login-account',
        question: 'How can I log in to my account?',
        answer:
          'Click "Sign In" and enter your registered email address and password. User accounts can also sign in using "Continue with Google" if configured. For security, administrator accounts sign in exclusively using email and password.',
      },
    ],
  },
  {
    category: 'Appointments & Booking',
    items: [
      {
        id: 'book-appointment',
        question: 'How do I book a wellness appointment?',
        answer:
          'Sign in to your account and open "Book Appointment" from your dashboard or click "Book Now" on any service. Select your wellness service, choose an available Session Mode (Home Visit, Center Visit, or Online Session), verify your 6-digit PIN code and address for Home Visits or select a Center for Center Visits, pick an open date and time slot, and confirm with an eligible payment method.',
      },
      {
        id: 'view-upcoming',
        question: 'How can I view my upcoming appointments?',
        answer:
          'Sign in and go to "My Dashboard" → "Upcoming Bookings" (or the Overview page). You will see each appointment’s Booking ID (EW-...), service name, session mode, date, time slot, payment status, and a button to download a PDF receipt.',
      },
      {
        id: 'reschedule-appointment',
        question: 'Can I reschedule my appointment?',
        answer:
          'Yes. Open "My Dashboard" → "Upcoming Bookings" and click "Reschedule" on any confirmed appointment. You can move your booking to another available open slot in the same session mode, provided the new slot has not passed the 30-minute pre-session booking cutoff.',
      },
      {
        id: 'cancel-appointment',
        question: 'How do I cancel an appointment?',
        answer:
          'Go to "My Dashboard" → "Upcoming Bookings" and click "Cancel" on the appointment you wish to cancel. Completed appointments cannot be cancelled. Once cancelled, your reserved slot capacity is restored immediately, and for paid online bookings a refund request is marked as PENDING for administrator processing.',
      },
    ],
  },
  {
    category: 'Payments',
    items: [
      {
        id: 'payment-methods',
        question: 'Which payment methods are supported?',
        answer:
          'ElderWell supports Razorpay Online Payment (UPI, Cards, Netbanking) across all three session modes (Home Visit, Center Visit, and Online Session), and Cash on Delivery (COD) for Home Visit and Center Visit appointments. Cash on Delivery is not available for Online sessions.',
      },
      {
        id: 'payment-status',
        question: 'How can I check my payment status?',
        answer:
          'You can view payment status directly on each booking card in "Upcoming Bookings" and inspect complete payment and refund records under "My Dashboard" → "History & Payments". You can also download a PDF receipt showing your payment method and status.',
      },
      {
        id: 'payment-failed',
        question: 'What happens if an online payment fails?',
        answer:
          'If a Razorpay checkout fails or is closed before completion, the temporary pending reservation is marked as cancelled/failed and no slot spot is consumed. You will see a notification on screen and can either retry payment or switch to Cash on Delivery (for Home or Center visits).',
      },
    ],
  },
  {
    category: 'Services & Support',
    items: [
      {
        id: 'available-services',
        question: 'What wellness services are available?',
        answer:
          'ElderWell offers services across six wellness categories: Physiotherapy, Yoga and Meditation, Nutrition Consultation, General Wellness, Mental Wellness Support, and Senior Fitness. Each service displays its active session modes (Home Visit, Center Visit, or Online Session), duration, and upfront fee.',
      },
      {
        id: 'contact-support',
        question: 'How can I contact ElderWell support?',
        answer:
          'You can reach our Care Helpline at +91 1800-200-4500, email us at care@elderwell.in, submit an inquiry on the Contact page (/contact), or ask questions anytime using the Care Assistant chat widget (with text and voice support) in the bottom-right corner.',
      },
      {
        id: 'info-secure',
        question: 'Is my personal information secure?',
        answer:
          'Yes. Passwords are hashed using bcryptjs, verification OTPs are stored as cryptographic SHA-256 hashes, and authenticated sessions use HTTP-only JWT cookies with role-based access control. Online payments are processed through Razorpay and verified on the server using cryptographic signatures—raw card details are never stored on our servers.',
      },
    ],
  },
];