import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";




  const navItems = [
    { label: "Home", to: "/", scroll: false },
    { label: "Treatments", to: "/treatments" },
    { label: "Amenities", to: "/amenities" },
    { label: "Memberships", to: "/membership" },
    { label: "About", to: "/about" },
    { label: "Visit Us", to: "/visit" },
  ];

  const handleHomeClick = () => {
    if (isHome) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    setIsOpen(false);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="spa-container">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="text-2xl md:text-3xl font-light tracking-wider" style={{ fontFamily: "'Cormorant', serif" }}>
            Town SPA
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-8">
            {navItems.map((item) =>
              item.label === "Home" && isHome ? (
                <button
                  key={item.label}
                  onClick={handleHomeClick}
                  className="text-sm tracking-wide hover:text-primary transition-colors"
                >
                  {item.label}
                </button>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  className="text-sm tracking-wide hover:text-primary transition-colors"
                >
                  {item.label}
                </Link>
              )
            )}
            <Button variant="default" size="sm" asChild>
              <Link to="/booking">Reserve Now</Link>
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden pb-6 flex flex-col gap-4 animate-fade-in">
            {navItems.map((item) =>
              item.label === "Home" && isHome ? (
                <button
                  key={item.label}
                  onClick={handleHomeClick}
                  className="text-sm tracking-wide hover:text-primary transition-colors text-left"
                >
                  {item.label}
                </button>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setIsOpen(false)}
                  className="text-sm tracking-wide hover:text-primary transition-colors text-left"
                >
                  {item.label}
                </Link>
              )
            )}
            <Button variant="default" size="sm" className="w-full" asChild>
              <Link to="/booking">Reserve Now</Link>
            </Button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
