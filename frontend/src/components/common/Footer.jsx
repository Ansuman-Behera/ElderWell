import { Link } from 'react-router-dom';
import { HeartHandshake, Phone, Mail, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-white mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <span className="text-xl font-bold">ElderWell</span>
            </div>
            <p className="text-base text-slate-400 max-w-md leading-relaxed">
              Compassionate, accessible wellness and preventive care appointments designed
              specifically for senior citizens and their families.
            </p>
          </div>

          <div>
            <h4 className="text-base font-semibold text-white mb-4">Quick Links</h4>
            <ul className="space-y-2.5 text-base">
              <li>
                <Link to="/" className="hover:text-emerald-400 transition">Home</Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-emerald-400 transition">About Us</Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-emerald-400 transition">Services</Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-emerald-400 transition">FAQ</Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-emerald-400 transition">Contact</Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-emerald-400 transition">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-emerald-400 transition">Terms &amp; Conditions</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-base font-semibold text-white mb-4">Care Helpline</h4>
            <ul className="space-y-3 text-base">
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>+91 1800-200-4500</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>care@elderwell.in</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                <span>Plot 42, IRC Village, Nayapalli, Bhubaneswar, Odisha 751012</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-400">
          <p>&copy; {new Date().getFullYear()} ElderWell. All rights reserved.</p>
          <p>Senior-First Care &bull; Safe &amp; Transparent Bookings</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;