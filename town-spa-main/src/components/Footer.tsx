import { Link } from "react-router-dom";
import { Facebook, Instagram, Twitter, Youtube } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-foreground text-background py-16">
      <div className="spa-container">
        <div className="grid md:grid-cols-4 gap-10 mb-12">
          <div>
            <h3 className="text-2xl font-light mb-4" style={{ fontFamily: "'Cormorant', serif" }}>
              Town SPA
            </h3>
            <p className="text-sm opacity-80 leading-relaxed mb-6">
              Premium wellness and body therapy spa offering relaxing and restorative treatments.
            </p>
            <div className="flex gap-4">
              <a href="#" aria-label="Facebook" className="w-9 h-9 rounded-full bg-background/10 flex items-center justify-center hover:bg-background/20 transition-colors">
                <Facebook className="w-4 h-4" />
              </a>
              <a href="#" aria-label="Instagram" className="w-9 h-9 rounded-full bg-background/10 flex items-center justify-center hover:bg-background/20 transition-colors">
                <Instagram className="w-4 h-4" />
              </a>
              <a href="#" aria-label="Twitter" className="w-9 h-9 rounded-full bg-background/10 flex items-center justify-center hover:bg-background/20 transition-colors">
                <Twitter className="w-4 h-4" />
              </a>
              <a href="#" aria-label="YouTube" className="w-9 h-9 rounded-full bg-background/10 flex items-center justify-center hover:bg-background/20 transition-colors">
                <Youtube className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-light mb-4 text-lg">Quick Links</h4>
            <ul className="space-y-3 text-sm opacity-80">
              <li><Link to="/treatments" className="hover:opacity-100 transition-opacity">Services</Link></li>
              <li><Link to="/amenities" className="hover:opacity-100 transition-opacity">Amenities</Link></li>
              <li><Link to="/membership" className="hover:opacity-100 transition-opacity">Membership</Link></li>
              <li><Link to="/visit" className="hover:opacity-100 transition-opacity">Visit Us</Link></li>
              <li><Link to="/booking" className="hover:opacity-100 transition-opacity">Reserve Now</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-light mb-4 text-lg">Contact</h4>
            <ul className="space-y-3 text-sm opacity-80">
              <li>123 Wellness Boulevard</li>
              <li>Downtown District</li>
              <li>(555) 123-4567</li>
              <li>info@townspa.com</li>
            </ul>
          </div>

          <div>
            <h4 className="font-light mb-4 text-lg">Hours</h4>
            <ul className="space-y-3 text-sm opacity-80">
              <li>Mon–Fri: 9am – 8pm</li>
              <li>Saturday: 9am – 6pm</li>
              <li>Sunday: 10am – 6pm</li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-background/20 flex items-center justify-between text-sm opacity-60">
          <p>&copy; {new Date().getFullYear()} Town SPA. All rights reserved.</p>
          <Link to="/admin/login" className="hover:opacity-100 transition-opacity text-xs">
            Staff Login
          </Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
