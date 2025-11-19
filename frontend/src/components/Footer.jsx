import React from 'react';
import { Mail, Phone } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-pink-50 border-t border-gray-200 mt-12 w-full">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Us</h3>
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-8">
            {/* Phone */}
            <div className="flex items-center space-x-2">
              <Phone size={18} className="text-pink-600" />
              <a 
                href="tel:+1234567890" 
                className="text-gray-700 hover:text-pink-600 transition-colors"
              >
                17181920
              </a>
            </div>
            
            {/* Email */}
            <div className="flex items-center space-x-2">
              <Mail size={18} className="text-pink-600" />
              <a 
                href="mailto:contact@blogplatform.com" 
                className="text-gray-700 hover:text-pink-600 transition-colors"
              >
                contact@SCEblog.com
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;