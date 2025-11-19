import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Users, 
  FileText, 
  Eye, 
  Edit, 
  Trash2, 
  BarChart3, 
  Home,
  LogOut,
  MessageCircle,
  Reply
} from 'lucide-react';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedComments, setSelectedComments] = useState([]);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchDashboardData();
    }
  }, [user, activeTab]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');
      const config = {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      };
      
      if (activeTab === 'dashboard') {
        const response = await axios.get('/api/admin/dashboard', config);
        setStats(response.data);
      } else if (activeTab === 'users') {
        const response = await axios.get('/api/admin/users', config);
        setUsers(response.data.users);
      } else if (activeTab === 'blogs') {
        const response = await axios.get('/api/admin/blogs', config);
        setBlogs(response.data.blogs);
      } else if (activeTab === 'comments') {
        const response = await axios.get('/api/admin/comments', config);
        setComments(response.data.comments);
        setSelectedComments([]);
      }
    } catch (error) {
      console.error('Admin data fetch error:', error);
      if (error.response?.data?.message) {
        setError(error.response.data.message);
      } else if (error.code === 'ECONNREFUSED') {
        setError('Cannot connect to server. Please make sure the backend is running.');
      } else {
        setError('Failed to load admin data');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // User management functions
  const updateUserRole = async (userId, newRole) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(`/api/admin/users/${userId}`, 
        { role: newRole },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setUsers(users.map(user => 
          user._id === userId ? { ...user, role: newRole } : user
        ));
      }
    } catch (error) {
      console.error('Update user role error:', error);
      alert(error.response?.data?.message || 'Failed to update user role');
    }
  };

  const toggleUserStatus = async (userId, currentStatus) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(`/api/admin/users/${userId}`, 
        { isActive: !currentStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setUsers(users.map(user => 
          user._id === userId ? { ...user, isActive: !currentStatus } : user
        ));
      }
    } catch (error) {
      console.error('Toggle user status error:', error);
      alert(error.response?.data?.message || 'Failed to update user status');
    }
  };

  const deleteUser = async (userId, userName) => {
    if (window.confirm(`Are you sure you want to delete user "${userName}"? This will also delete all their blogs.`)) {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.delete(`/api/admin/users/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.data.success) {
          setUsers(users.filter(user => user._id !== userId));
          alert('User deleted successfully');
        }
      } catch (error) {
        console.error('Delete user error:', error);
        alert(error.response?.data?.message || 'Failed to delete user');
      }
    }
  };

  // Blog management functions
  const toggleBlogPublish = async (blogId, currentStatus) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(`/api/admin/blogs/${blogId}`, 
        { isPublished: !currentStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setBlogs(blogs.map(blog => 
          blog._id === blogId ? { ...blog, isPublished: !currentStatus } : blog
        ));
      }
    } catch (error) {
      console.error('Toggle blog publish error:', error);
      alert(error.response?.data?.message || 'Failed to update blog status');
    }
  };

  const deleteBlog = async (blogId, blogTitle) => {
    if (window.confirm(`Are you sure you want to delete blog "${blogTitle}"?`)) {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.delete(`/api/admin/blogs/${blogId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.data.success) {
          setBlogs(blogs.filter(blog => blog._id !== blogId));
          alert('Blog deleted successfully');
        }
      } catch (error) {
        console.error('Delete blog error:', error);
        alert(error.response?.data?.message || 'Failed to delete blog');
      }
    }
  };

  // Comment management functions
  const deleteComment = async (commentId, commentContent) => {
    const truncatedContent = commentContent.length > 50 
      ? commentContent.substring(0, 50) + '...' 
      : commentContent;

    if (window.confirm(`Are you sure you want to delete this comment?\n\n"${truncatedContent}"`)) {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.delete(`/api/admin/comments/${commentId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.data.success) {
          setComments(comments.filter(comment => comment._id !== commentId));
          setSelectedComments(selectedComments.filter(id => id !== commentId));
          alert('Comment deleted successfully');
        }
      } catch (error) {
        console.error('Delete comment error:', error);
        alert(error.response?.data?.message || 'Failed to delete comment');
      }
    }
  };

  const bulkDeleteComments = async () => {
    if (selectedComments.length === 0) {
      alert('Please select comments to delete');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedComments.length} selected comments?`)) {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.post('/api/admin/comments/bulk-delete', 
          { commentIds: selectedComments },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        
        if (response.data.success) {
          setComments(comments.filter(comment => !selectedComments.includes(comment._id)));
          setSelectedComments([]);
          alert(response.data.message);
        }
      } catch (error) {
        console.error('Bulk delete comments error:', error);
        alert(error.response?.data?.message || 'Failed to delete comments');
      }
    }
  };

  const toggleCommentSelection = (commentId) => {
    setSelectedComments(prev => 
      prev.includes(commentId) 
        ? prev.filter(id => id !== commentId)
        : [...prev, commentId]
    );
  };

  const selectAllComments = () => {
    if (selectedComments.length === comments.length) {
      setSelectedComments([]);
    } else {
      setSelectedComments(comments.map(comment => comment._id));
    }
  };

  // Redirect if not admin
  if (user && user.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4 text-center">
        <div className="text-red-500 mb-4">
          <svg className="w-16 h-16 mx-auto" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
        <p className="text-gray-600">You need admin privileges to access this page.</p>
      </div>
    );
  }

  if (loading && activeTab === 'dashboard') {
    return (
      <div className="flex min-h-screen">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <div>Loading admin dashboard...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-gradient-to-b from-blue-600 to-purple-700 text-white">
        <div className="p-6 border-b border-blue-500">
          <h2 className="text-xl font-bold">BlogPlatform Admin</h2>
          <p className="text-blue-200 text-sm mt-1">Welcome, {user?.name}</p>
        </div>
        
        <nav className="mt-6">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
            { id: 'users', label: 'Users', icon: Users },
            { id: 'blogs', label: 'Blogs', icon: FileText },
            { id: 'comments', label: 'Comments', icon: MessageCircle },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center px-6 py-3 text-left transition-colors ${
                activeTab === item.id
                  ? 'bg-blue-700 border-r-4 border-white'
                  : 'hover:bg-blue-700'
              }`}
            >
              <item.icon size={20} className="mr-3" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 w-64 p-4 border-t border-blue-500">
          <button
            onClick={() => navigate('/')}
            className="flex items-center w-full px-4 py-2 text-left hover:bg-blue-700 rounded transition-colors mb-2"
          >
            <Home size={20} className="mr-3" />
            Back to Site
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-2 text-left hover:bg-blue-700 rounded transition-colors"
          >
            <LogOut size={20} className="mr-3" />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 capitalize">
              {activeTab === 'dashboard' ? 'Admin Dashboard' : activeTab}
            </h1>
            <p className="text-gray-600">
              {activeTab === 'dashboard' 
                ? 'Manage users, blogs, and platform statistics' 
                : `Manage ${activeTab} in the system`}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded mb-6">
              {error}
            </div>
          )}

          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && stats && (
            <div className="space-y-8">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-md border">
                  <div className="flex items-center">
                    <Users className="h-8 w-8 text-blue-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Users</p>
                      <p className="text-2xl font-semibold text-gray-900">{stats.stats.totalUsers}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-md border">
                  <div className="flex items-center">
                    <FileText className="h-8 w-8 text-green-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Blogs</p>
                      <p className="text-2xl font-semibold text-gray-900">{stats.stats.totalBlogs}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-md border">
                  <div className="flex items-center">
                    <MessageCircle className="h-8 w-8 text-purple-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Comments</p>
                      <p className="text-2xl font-semibold text-gray-900">{stats.stats.totalComments || 0}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-md border">
                  <div className="flex items-center">
                    <FileText className="h-8 w-8 text-yellow-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Published Blogs</p>
                      <p className="text-2xl font-semibold text-gray-900">{stats.stats.publishedBlogs}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Recent Users */}
                <div className="bg-white rounded-lg shadow-md border">
                  <div className="px-6 py-4 border-b">
                    <h3 className="text-lg font-semibold text-gray-900">Recent Users</h3>
                  </div>
                  <div className="divide-y">
                    {stats.recentUsers && stats.recentUsers.map((user) => (
                      <div key={user._id} className="px-6 py-4 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{user.name}</p>
                          <p className="text-sm text-gray-500">{user.email}</p>
                        </div>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          user.role === 'admin' 
                            ? 'bg-purple-100 text-purple-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {user.role}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Comments */}
                <div className="bg-white rounded-lg shadow-md border">
                  <div className="px-6 py-4 border-b">
                    <h3 className="text-lg font-semibold text-gray-900">Recent Comments</h3>
                  </div>
                  <div className="divide-y">
                    {stats.recentComments && stats.recentComments.map((comment) => (
                      <div key={comment._id} className="px-6 py-4">
                        <p className="font-medium text-gray-900 line-clamp-2">{comment.content}</p>
                        <div className="flex justify-between items-center mt-2">
                          <span className="text-sm text-gray-500">by {comment.author?.name || 'Unknown'}</span>
                          <span className="text-xs text-gray-400">
                            {new Date(comment.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="bg-white rounded-lg shadow-md border">
              <div className="px-6 py-4 border-b">
                <h3 className="text-lg font-semibold text-gray-900">User Management</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        User
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Joined
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {users.map((userItem) => (
                      <tr key={userItem._id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <p className="font-medium text-gray-900">{userItem.name}</p>
                            <p className="text-sm text-gray-500">{userItem.email}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <select
                            value={userItem.role}
                            onChange={(e) => updateUserRole(userItem._id, e.target.value)}
                            className="border border-gray-300 rounded px-2 py-1 text-sm"
                            disabled={userItem._id === user._id}
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => toggleUserStatus(userItem._id, userItem.isActive)}
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              userItem.isActive
                                ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                : 'bg-red-100 text-red-800 hover:bg-red-200'
                            }`}
                            disabled={userItem._id === user._id}
                          >
                            {userItem.isActive ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(userItem.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => deleteUser(userItem._id, userItem.name)}
                            disabled={userItem._id === user._id}
                            className="text-red-600 hover:text-red-900 disabled:text-gray-400 disabled:cursor-not-allowed"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Blogs Tab */}
          {activeTab === 'blogs' && (
            <div className="bg-white rounded-lg shadow-md border">
              <div className="px-6 py-4 border-b">
                <h3 className="text-lg font-semibold text-gray-900">Blog Management</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Title
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Author
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Views
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Created
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {blogs.map((blog) => (
                      <tr key={blog._id}>
                        <td className="px-6 py-4">
                          <p className="font-medium text-gray-900 line-clamp-2">{blog.title}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-900">{blog.author?.name || 'Unknown'}</p>
                          <p className="text-xs text-gray-500">{blog.author?.email || ''}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => toggleBlogPublish(blog._id, blog.isPublished)}
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              blog.isPublished
                                ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                            }`}
                          >
                            {blog.isPublished ? 'Published' : 'Draft'}
                          </button>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {blog.views || 0}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(blog.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                          <button
                            onClick={() => navigate(`/blog/${blog._id}`)}
                            className="text-blue-600 hover:text-blue-900"
                            title="View"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => navigate(`/edit-blog/${blog._id}`)}
                            className="text-green-600 hover:text-green-900"
                            title="Edit"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => deleteBlog(blog._id, blog.title)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Comments Tab */}
          {activeTab === 'comments' && (
            <div className="bg-white rounded-lg shadow-md border">
              <div className="px-6 py-4 border-b flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">Comment Management</h3>
                {selectedComments.length > 0 && (
                  <button
                    onClick={bulkDeleteComments}
                    className="bg-red-600 text-white px-4 py-2 rounded text-sm hover:bg-red-700"
                  >
                    Delete Selected ({selectedComments.length})
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          checked={comments.length > 0 && selectedComments.length === comments.length}
                          onChange={selectAllComments}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Comment
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Author
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Blog
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Created
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {comments.map((comment) => (
                      <tr key={comment._id} className={selectedComments.includes(comment._id) ? 'bg-blue-50' : ''}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedComments.includes(comment._id)}
                            onChange={() => toggleCommentSelection(comment._id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-sm text-gray-900 line-clamp-2">{comment.content}</p>
                            {comment.isEdited && (
                              <span className="text-xs text-gray-500">(edited)</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-900">{comment.author?.name || 'Unknown'}</p>
                          <p className="text-xs text-gray-500">{comment.author?.email || ''}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-900 line-clamp-1">
                            {comment.blog?.title || 'Unknown Blog'}
                          </p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            comment.parentComment 
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {comment.parentComment ? 'Reply' : 'Comment'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(comment.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                          <button
                            onClick={() => navigate(`/blog/${comment.blog?._id}`)}
                            className="text-blue-600 hover:text-blue-900"
                            title="View Blog"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => deleteComment(comment._id, comment.content)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete Comment"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {comments.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No comments found.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;