import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Eye, EyeOff, Bold, Italic, Code } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const EditBlog = () => {
  const [formData, setFormData] = useState({
    title: '',
    excerpt: '',
    content: '',
    tags: ''
  });
  const [image, setImage] = useState(null);
  const [currentImage, setCurrentImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(false);
  
  const { user } = useAuth();
  const navigate = useNavigate();
  const { blogId } = useParams();

  useEffect(() => {
    fetchBlog();
  }, [blogId]);

  const fetchBlog = async () => {
    try {
      setFetchLoading(true);
      const response = await axios.get(`/api/blogs/${blogId}`);
      const blog = response.data;
      
      setFormData({
        title: blog.title,
        excerpt: blog.excerpt,
        content: blog.content,
        tags: blog.tags ? blog.tags.join(', ') : ''
      });
      setCurrentImage(blog.featuredImage || '');
    } catch (error) {
      console.error('Error fetching blog:', error);
      setError('Failed to load blog for editing.');
    } finally {
      setFetchLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleImageChange = (e) => {
    setImage(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!user) {
      setError('You must be logged in to edit a blog');
      navigate('/login');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const submitData = new FormData();
      submitData.append('title', formData.title);
      submitData.append('excerpt', formData.excerpt);
      submitData.append('content', formData.content);
      submitData.append('tags', formData.tags);
      
      if (image) {
        submitData.append('image', image);
      }

      const response = await axios.put(`/api/blogs/${blogId}`, submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      console.log('Blog updated successfully:', response.data);
      navigate(`/blog/${blogId}`);

    } catch (error) {
      console.error('Error updating blog:', error);
      
      if (error.response) {
        setError(`Server error: ${error.response.status} - ${error.response.data?.message || 'Unknown error'}`);
      } else if (error.request) {
        setError('No response from server. Check if backend is running.');
      } else {
        setError(`Request error: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const insertText = (before, after = '') => {
    const textarea = document.querySelector('textarea[name="content"]');
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = formData.content.substring(start, end);
    const newText = formData.content.substring(0, start) + before + selectedText + after + formData.content.substring(end);
    
    setFormData({
      ...formData,
      content: newText
    });

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, end + before.length);
    }, 0);
  };

  const renderMarkdownPreview = (text) => {
    return text
      .replace(/^### (.*$)/gim, '<h3 class="text-xl font-bold mt-6 mb-3">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold mt-8 mb-4">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 class="text-3xl font-bold mt-10 mb-5">$1</h1>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')
      .replace(/`(.*?)`/g, '<code class="bg-gray-100 px-2 py-1 rounded font-mono text-sm">$1</code>')
      .replace(/\n/g, '<br>');
  };

  if (fetchLoading) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="text-center">Loading blog for editing...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="text-center">Redirecting to login...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Edit Blog Post</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
            <strong>Error:</strong> {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700">Title *</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            minLength="5"
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Excerpt *</label>
          <textarea
            name="excerpt"
            value={formData.excerpt}
            onChange={handleChange}
            required
            minLength="10"
            rows="3"
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Featured Image</label>
          {currentImage && (
            <div className="mb-2">
              <p className="text-sm text-gray-600">Current Image:</p>
              <img 
                src={currentImage} 
                alt="Current featured" 
                className="h-32 object-cover rounded mt-1"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="mt-1 block w-full"
          />
          <p className="text-sm text-gray-500 mt-1">Upload a new image to replace the current one</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Tags (comma separated)</label>
          <input
            type="text"
            name="tags"
            value={formData.tags}
            onChange={handleChange}
            placeholder="technology, programming, web"
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">
              Content * {preview && '(Preview)'}
            </label>
            <div className="flex items-center space-x-4">
              {!preview && (
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => insertText('**', '**')}
                    className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
                    title="Bold"
                  >
                    <Bold size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertText('*', '*')}
                    className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
                    title="Italic"
                  >
                    <Italic size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertText('`', '`')}
                    className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
                    title="Code"
                  >
                    <Code size={16} />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setPreview(!preview)}
                className="flex items-center text-sm text-gray-600 hover:text-gray-800"
              >
                {preview ? <EyeOff size={16} className="mr-1" /> : <Eye size={16} className="mr-1" />}
                {preview ? 'Edit' : 'Preview'}
              </button>
            </div>
          </div>

          {preview ? (
            <div 
              className="min-h-64 border border-gray-300 rounded-md p-4 bg-white prose max-w-none"
              dangerouslySetInnerHTML={{ __html: renderMarkdownPreview(formData.content) }}
            />
          ) : (
            <textarea
              name="content"
              value={formData.content}
              onChange={handleChange}
              required
              minLength="50"
              rows="15"
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
            />
          )}
        </div>

        <div className="flex space-x-4">
          <button
            type="button"
            onClick={() => navigate(`/blog/${blogId}`)}
            className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Updating...' : 'Update Blog'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditBlog;