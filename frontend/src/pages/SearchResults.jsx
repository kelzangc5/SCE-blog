import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Calendar, User, Eye, Search as SearchIcon, ArrowLeft, AlertCircle } from 'lucide-react';

const SearchResults = () => {
  const [searchParams] = useSearchParams();
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const searchTerm = searchParams.get('q') || '';

  useEffect(() => {
    if (searchTerm) {
      fetchSearchResults();
    } else {
      setLoading(false);
      setError('Please enter a search term');
    }
  }, [searchTerm, currentPage]);

  const fetchSearchResults = async () => {
    try {
      setLoading(true);
      setError('');
      console.log('🔄 Frontend: Starting search for:', searchTerm);
      
      const response = await axios.get(`/api/blogs/search?q=${encodeURIComponent(searchTerm)}&page=${currentPage}&limit=6`);
      console.log('✅ Frontend: Search response received:', response.data);
      
      if (response.data.success) {
        setBlogs(response.data.blogs || []);
        setTotalPages(response.data.totalPages || 1);
        
        if (response.data.note) {
          console.log('📝 Search note:', response.data.note);
        }
      } else {
        setError(response.data.message || 'Search failed on server');
      }
    } catch (error) {
      console.error('❌ Frontend: Search request failed:', error);
      
      // Show detailed error information
      if (error.response) {
        // Server responded with error status
        console.error('Server response error:', error.response.data);
        setError(`Server error: ${error.response.status} - ${error.response.data?.message || 'Unknown error'}`);
      } else if (error.request) {
        // Request was made but no response received
        console.error('No response received:', error.request);
        setError('No response from server. Please check if backend is running.');
      } else {
        // Something else happened
        console.error('Request setup error:', error.message);
        setError(`Search failed: ${error.message}`);
      }
      
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  };

  // Test backend connection
  const testBackendConnection = async () => {
    try {
      console.log('🧪 Testing backend connection...');
      const response = await axios.get('/api/blogs/search-test');
      console.log('✅ Backend test result:', response.data);
      alert(`Backend test: ${response.data.message}\nPublished blogs: ${response.data.publishedBlogs}`);
    } catch (error) {
      console.error('❌ Backend test failed:', error);
      alert('Backend connection test failed. Check if server is running.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-8 px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Searching for "{searchTerm}"...</p>
          <button 
            onClick={testBackendConnection}
            className="mt-4 text-sm text-blue-600 hover:text-blue-800"
          >
            Test Backend Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4">
      <div className="flex justify-between items-center mb-6">
        <Link 
          to="/" 
          className="inline-flex items-center text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft size={16} className="mr-2" />
          Back to Home
        </Link>
        
    
      </div>

      <div className="text-center mb-8">
        <div className="flex items-center justify-center mb-4">
          <SearchIcon size={32} className="text-blue-600 mr-3" />
          <h1 className="text-3xl font-bold text-gray-900">Search Results</h1>
        </div>
        
        {searchTerm && (
          <p className="text-gray-600">
            {blogs.length > 0 
              ? `Found ${blogs.length} result${blogs.length !== 1 ? 's' : ''} for "${searchTerm}"`
              : `No results found for "${searchTerm}"`
            }
          </p>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded mb-6">
          <div className="flex items-center">
            <AlertCircle size={20} className="mr-2" />
            <span>{error}</span>
          </div>
          <button 
            onClick={testBackendConnection}
            className="mt-2 text-sm text-red-700 hover:text-red-900"
          >
            Check Backend Connection
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
        {blogs.map((blog) => (
          <div key={blog._id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
            {blog.featuredImage && (
              <img 
                src={blog.featuredImage} 
                alt={blog.title}
                className="w-full h-48 object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            )}
            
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

      {blogs.length === 0 && !error && searchTerm && (
        <div className="text-center text-gray-500 py-12">
          <SearchIcon size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-lg mb-4">No blogs found matching your search.</p>
          <p>Try different keywords or browse all <Link to="/" className="text-blue-600 hover:text-blue-500">blogs</Link>.</p>
        </div>
      )}
    </div>
  );
};

export default SearchResults;