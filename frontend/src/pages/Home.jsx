import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Calendar, User, Eye, Image as ImageIcon } from 'lucide-react';
import Footer from '../components/Footer';

const Home = () => {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchBlogs();
  }, [currentPage]);

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      setError('');
      console.log('Fetching blogs...');
      
      const response = await axios.get(`/api/blogs?page=${currentPage}&limit=6`);
      console.log('Blogs response:', response.data);
      
      setBlogs(response.data.blogs || []);
      setTotalPages(response.data.totalPages || 1);
    } catch (error) {
      console.error('Error fetching blogs:', error);
      setError('Failed to load blogs. Please try again later.');
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  };

  // Function to handle image errors
  const handleImageError = (e) => {
    console.log('Image failed to load, using fallback');
    e.target.style.display = 'none';
  };

  // Function to check if image URL is accessible from frontend
  const isImageAccessible = (imageUrl) => {
    if (!imageUrl) return false;
    
    if (imageUrl.startsWith('/uploads/')) {
      return true;
    }
    
    if (imageUrl.startsWith('http')) {
      return true;
    }
    
    return false;
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-8 px-4">
        <div className="text-center">Loading blogs...</div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-7xl mx-auto py-8 px-4">
        {/* Logo Section */}
      
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Welcome to SCE BLOG</h1>
          <p className="text-xl text-gray-600">Your go to source for latest updates</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {blogs.map((blog) => (
            <div key={blog._id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
              {/* Image Container */}
              <div className="relative h-48 bg-gray-200 flex items-center justify-center">
                {blog.featuredImage ? (
                  <img 
                    src={blog.featuredImage} 
                    alt={blog.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      console.log('Image failed to load:', blog.featuredImage);
                      e.target.style.display = 'none';
                    }}
                  />
                ) : null}
                
                {/* Show fallback if no image or image failed to load */}
                {(!blog.featuredImage) && (
                  <div className="flex flex-col items-center justify-center text-gray-400">
                    <ImageIcon size={48} className="mb-2" />
                    <span className="text-sm">No Image</span>
                  </div>
                )}
              </div>
              
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2">
                  <Link to={`/blog/${blog._id}`} className="hover:text-blue-600">
                    {blog.title}
                  </Link>
                </h2>
                <p className="text-gray-600 mb-4 line-clamp-3">{blog.excerpt}</p>
                
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <div className="flex items-center">
                    <User size={14} className="mr-1" />
                    <span>{blog.author?.name || 'Unknown Author'}</span>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center">
                      <Calendar size={14} className="mr-1" />
                      {new Date(blog.createdAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center">
                      <Eye size={14} className="mr-1" />
                      {blog.views || 0}
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  {blog.tags && blog.tags.slice(0, 3).map((tag, index) => (
                    <span 
                      key={index}
                      className="inline-block bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs mr-1 mb-1"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="flex justify-center space-x-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`px-4 py-2 rounded-md ${
                  currentPage === page
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {page}
              </button>
            ))}
          </div>
        )}

        {blogs.length === 0 && !error && (
          <div className="text-center text-gray-500">
            No blogs found. Be the first to{' '}
            <Link to="/create-blog" className="text-blue-600 hover:text-blue-500">
              create one
            </Link>
            !
          </div>
        )}
      </div>
      
      <Footer />
    </>
  );
};

export default Home;