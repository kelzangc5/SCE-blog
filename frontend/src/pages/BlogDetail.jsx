import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Calendar, User, ArrowLeft, Eye, Edit, Trash2, Image as ImageIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import CommentSection from '../components/CommentSection';

const BlogDetail = () => {
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchBlog();
  }, [id]);

  const fetchBlog = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axios.get(`/api/blogs/${id}`);
      setBlog(response.data);
    } catch (error) {
      console.error('Error fetching blog:', error);
      setError('Blog not found or failed to load.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this blog?')) {
      try {
        await axios.delete(`/api/blogs/${id}`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        });
        navigate('/');
      } catch (error) {
        console.error('Error deleting blog:', error);
        setError('Failed to delete blog. You may not have permission.');
      }
    }
  };

  // Function to handle image errors
  const handleImageError = (e) => {
    console.log('Image failed to load, using fallback');
    e.target.style.display = 'none';
  };

  // Function to check if image URL is accessible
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

  const renderMarkdown = (text) => {
    if (!text) return '';
    
    return text
      .replace(/^### (.*$)/gim, '<h3 class="text-xl font-bold mt-6 mb-3">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold mt-8 mb-4">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 class="text-3xl font-bold mt-10 mb-5">$1</h1>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')
      .replace(/`(.*?)`/g, '<code class="bg-gray-100 px-2 py-1 rounded font-mono text-sm">$1</code>')
      .replace(/\n/g, '<br>');
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="text-center">Loading blog...</div>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="text-center text-red-600">{error || 'Blog not found'}</div>
        <Link to="/" className="text-blue-600 hover:text-blue-500 mt-4 inline-block">
          Back to Blogs
        </Link>
      </div>
    );
  }

  const isAuthor = user && blog.author && user._id === blog.author._id;
  const isAdmin = user && user.role === 'admin';

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <Link 
        to="/" 
        className="inline-flex items-center text-blue-600 hover:text-blue-800 mb-6"
      >
        <ArrowLeft size={16} className="mr-2" />
        Back to Blogs
      </Link>

      <article className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Image Section */}
        <div className="relative h-64 bg-gray-200 flex items-center justify-center">
          {isImageAccessible(blog.featuredImage) ? (
            <img 
              src={blog.featuredImage} 
              alt={blog.title}
              className="w-full h-full object-cover"
              onError={handleImageError}
            />
          ) : null}
          
          {/* Fallback when no image or image fails to load */}
          {(!blog.featuredImage || !isImageAccessible(blog.featuredImage)) && (
            <div className="flex flex-col items-center justify-center text-gray-400">
              <ImageIcon size={64} className="mb-2" />
              <span className="text-lg">No Image Available</span>
            </div>
          )}
        </div>
        
        <div className="p-8">
          <div className="flex justify-between items-start mb-4">
            <h1 className="text-4xl font-bold text-gray-900">{blog.title}</h1>
            
            {(isAuthor || isAdmin) && (
              <div className="flex space-x-2">
                <button
                  onClick={() => navigate(`/edit-blog/${blog._id}`)}
                  className="p-2 text-blue-600 hover:text-blue-800"
                  title="Edit Blog"
                >
                  <Edit size={20} />
                </button>
                <button
                  onClick={handleDelete}
                  className="p-2 text-red-600 hover:text-red-800"
                  title="Delete Blog"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            )}
          </div>
          
          <div className="flex items-center text-gray-600 mb-6">
            <User size={16} className="mr-1" />
            <span className="mr-4">{blog.author?.name || 'Unknown Author'}</span>
            <Calendar size={16} className="mr-1" />
            <span>{new Date(blog.createdAt).toLocaleDateString()}</span>
            <span className="mx-2">•</span>
            <Eye size={16} className="mr-1" />
            <span>{blog.views || 0} views</span>
          </div>

          <div className="mb-6">
            {blog.tags && blog.tags.map((tag, index) => (
              <span 
                key={index}
                className="inline-block bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm mr-2 mb-2"
              >
                #{tag}
              </span>
            ))}
          </div>

          <div 
            className="prose prose-lg max-w-none"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(blog.content) }}
          />
        </div>
      </article>

      {/* Add CommentSection INSIDE the return statement */}
      {blog && <CommentSection blogId={blog._id} />}
    </div>
  );
};

export default BlogDetail;