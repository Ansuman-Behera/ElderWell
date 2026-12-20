import { jsPDF } from 'jspdf';
import { formatDate, formatTime, formatSessionMode } from './formatters';

export const downloadBookingReceipt = ({ booking, user, transactionId }) => {
  if (!booking) return;

  const doc = new jsPDF();

  doc.setFillColor(5, 150, 105);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text('ElderWell', 20, 18);
  doc.setFontSize(11);
  doc.text('Senior Wellness & Care Management — Official Appointment Receipt', 20, 27);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(15);
  doc.text('Appointment Confirmation Summary', 20, 50);

  doc.setDrawColor(226, 232, 240);
  doc.line(20, 55, 190, 55);

  let locationText = 'Guided Online Video Session';
  if (booking.sessionMode === 'HOME' && booking.homeAddress?.pinCode) {
    locationText = `${booking.homeAddress.addressLine}, ${booking.homeAddress.city} (${booking.homeAddress.pinCode})`;
  } else if (booking.sessionMode === 'CENTER') {
    const c = booking.centerDetails?.name ? booking.centerDetails : booking.center;
    if (c?.name) {
      locationText = `${c.name}, ${c.city || ''} (${c.pinCode || ''})`;
    }
  }

  const rows = [
    ['Booking Reference', booking.bookingId || '—'],
    ['Member Name', user?.name || booking.user?.name || 'ElderWell Member'],
    ['Member Email', user?.email || booking.user?.email || '—'],
    ['Wellness Service', booking.service?.name || 'Wellness Session'],
    ['Session Mode', formatSessionMode(booking.sessionMode)],
    ['Location / Mode Info', locationText],
    ['Appointment Date', formatDate(booking.appointmentDate)],
    ['Time Slot', `${formatTime(booking.startTime)} - ${formatTime(booking.endTime)}`],
    ['Session Fee', `INR ${booking.amount ?? 0}`],
    ['Payment Method', booking.paymentMethod || '—'],
    ['Payment Status', booking.paymentStatus || '—'],
    ['Booking Status', booking.bookingStatus || '—'],
  ];

  if (transactionId) {
    rows.push(['Transaction ID', transactionId]);
  }

  let y = 68;
  doc.setFontSize(11);
  for (const [label, value] of rows) {
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, 22, y);
    doc.setFont('helvetica', 'normal');
    doc.text(String(value).slice(0, 62), 78, y);
    y += 9.5;
  }

  doc.setDrawColor(226, 232, 240);
  doc.line(20, y + 4, 190, y + 4);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('ElderWell Care Helpline: +91 1800-200-4500 | care@elderwell.in', 20, y + 16);
  doc.text(`Generated on: ${new Date().toLocaleString('en-IN')}`, 20, y + 23);

  doc.save(`ElderWell-Receipt-${booking.bookingId || 'booking'}.pdf`);
};