import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, Plus, Settings, BookOpen } from 'lucide-react';
import SearchBar from './SearchBar';

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="bg-pink-200 shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-24">
          {/* Left side - Logo Image + Brand */}
          <div className="flex items-center space-x-4">
            {/* Left Logo */}
            <div className="w-20 h-20 flex items-center">
              <img 
                src="/images/img1.jpg" 
                alt="Left Logo" 
                className="max-w-full max-h-full object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
            
            <Link to="/" className="text-2xl font-bold text-gray-900">
              SCE BLOG
            </Link>
          </div>

          {/* Center - Search Bar */}
          <div className="flex-1 max-w-2xl mx-8">
            <SearchBar />
          </div>

          {/* Right side - Navigation + Right Logo */}
          <div className="flex items-center space-x-6">
            <nav className="flex items-center space-x-6">
              <Link to="/" className="text-gray-700 hover:text-blue-600 font-medium">
                Home
              </Link>
              
              {user ? (
                <>
                  {/* My Blogs Link */}
                  <Link 
                    to="/my-blogs" 
                    className="flex items-center text-gray-700 hover:text-blue-600 font-medium"
                  >
                    <BookOpen size={18} className="mr-1" />
                    My Blogs
                  </Link>

                  {/* Write Blog Link */}
                  <Link 
                    to="/create-blog" 
                    className="flex items-center text-gray-700 hover:text-blue-600 font-medium"
                  >
                    <Plus size={18} className="mr-1" />
                    Upload
                  </Link>
                  
                  {/* Admin Link */}
                  {user.role === 'admin' && (
                    <Link 
                      to="/admin" 
                      className="flex items-center text-gray-700 hover:text-blue-600 font-medium"
                    >
                      <Settings size={18} className="mr-1" />
                      Admin
                    </Link>
                  )}

                  {/* User Menu */}
                  <div className="flex items-center space-x-4 pl-4 border-l border-gray-200">
                    <div className="flex items-center space-x-2">
                      <User size={20} className="text-gray-500" />
                      <span className="text-gray-700 font-medium">{user.name}</span>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="flex items-center text-gray-700 hover:text-red-600 font-medium"
                    >
                      <LogOut size={18} className="mr-1" />
                      Logout
                    </button>
                  </div>
                </>
              ) : (
                /* Login/Signup for non-authenticated users */
                <div className="flex items-center space-x-4">
                  <Link 
                    to="/login" 
                    className="text-gray-700 hover:text-blue-600 font-medium"
                  >
                    Login
                  </Link>
                  <Link 
                    to="/register" 
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium transition-colors"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </nav>

            {/* Right Logo */}
            <div className="w-20 h-20 flex items-center ml-4 pl-4 border-l border-gray-200">
              <img 
                src="/images/img2.jpg" 
                alt="Right Logo" 
                className="max-w-full max-h-full object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;