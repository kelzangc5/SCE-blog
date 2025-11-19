import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Edit, Trash2, Reply, Send, X } from 'lucide-react';

const Comment = ({ comment, onUpdate, onDelete, onReply, level = 0 }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [replyContent, setReplyContent] = useState('');
  const { user } = useAuth();

  const isAuthor = user && comment.author && user._id === comment.author._id;
  const isAdmin = user && user.role === 'admin';

  const handleEdit = async () => {
    try {
      const response = await axios.put(`/api/comments/${comment._id}`, {
        content: editContent
      }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      onUpdate(response.data);
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating comment:', error);
      alert('Failed to update comment');
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this comment?')) {
      try {
        await axios.delete(`/api/comments/${comment._id}`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        });
        onDelete(comment._id);
      } catch (error) {
        console.error('Error deleting comment:', error);
        alert('Failed to delete comment');
      }
    }
  };

  const handleReply = async () => {
    try {
      const response = await axios.post('/api/comments/', {
        content: replyContent,
        blogId: comment.blog,
        parentCommentId: comment._id
      }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      onReply(response.data);
      setReplyContent('');
      setIsReplying(false);
    } catch (error) {
      console.error('Error posting reply:', error);
      alert('Failed to post reply');
    }
  };

  const marginLeft = level * 4; // 4rem indentation per level

  return (
    <div className={`border-l-2 border-gray-200 pl-4 mt-4`} style={{ marginLeft: `${marginLeft}rem` }}>
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <div className="flex justify-between items-start mb-2">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-gray-900">
              {comment.author?.name || 'Unknown User'}
            </span>
            <span className="text-sm text-gray-500">
              {new Date(comment.createdAt).toLocaleDateString()}
            </span>
            {comment.isEdited && (
              <span className="text-xs text-gray-400">(edited)</span>
            )}
          </div>
          
          {(isAuthor || isAdmin) && (
            <div className="flex space-x-1">
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="p-1 text-blue-600 hover:text-blue-800"
                title="Edit"
              >
                <Edit size={14} />
              </button>
              <button
                onClick={handleDelete}
                className="p-1 text-red-600 hover:text-red-800"
                title="Delete"
              >
                <Trash2 size={14} />
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-2">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full border border-gray-300 rounded-md p-2 text-sm"
              rows="3"
            />
            <div className="flex space-x-2">
              <button
                onClick={handleEdit}
                className="bg-blue-600 text-white px-3 py-1 rounded text-sm"
              >
                Save
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="bg-gray-300 text-gray-700 px-3 py-1 rounded text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="text-gray-700 whitespace-pre-wrap">{comment.content}</p>
        )}

        {user && !isEditing && (
          <button
            onClick={() => setIsReplying(!isReplying)}
            className="flex items-center text-sm text-blue-600 hover:text-blue-800 mt-2"
          >
            <Reply size={14} className="mr-1" />
            Reply
          </button>
        )}

        {isReplying && (
          <div className="mt-3 space-y-2">
            <textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder="Write your reply..."
              className="w-full border border-gray-300 rounded-md p-2 text-sm"
              rows="3"
            />
            <div className="flex space-x-2">
              <button
                onClick={handleReply}
                disabled={!replyContent.trim()}
                className="bg-blue-600 text-white px-3 py-1 rounded text-sm disabled:opacity-50"
              >
                <Send size={14} className="mr-1" />
                Post Reply
              </button>
              <button
                onClick={() => setIsReplying(false)}
                className="bg-gray-300 text-gray-700 px-3 py-1 rounded text-sm"
              >
                <X size={14} className="mr-1" />
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Render replies */}
      {comment.replies && comment.replies.map((reply) => (
        <Comment
          key={reply._id}
          comment={reply}
          onUpdate={onUpdate}
          onDelete={onDelete}
          onReply={onReply}
          level={level + 1}
        />
      ))}
    </div>
  );
};

export default Comment;