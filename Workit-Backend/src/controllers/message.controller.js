const { Message } = require('../models');
const { emitToUser } = require('../utils');
const mongoose = require('mongoose');

const sendMessage = async (req, res) => {
  try {
    const { receiverId, gigId, content } = req.body;
    const senderId = req.user._id;

    // Validation
    if (!receiverId) {
      return res.status(400).json({
        success: false,
        error: 'Receiver ID is required',
      });
    }

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Message content is required',
      });
    }

    if (content.trim().length > 5000) {
      return res.status(400).json({
        success: false,
        error: 'Message is too long (max 5000 characters)',
      });
    }

    // Validate ObjectIds
    if (!mongoose.Types.ObjectId.isValid(receiverId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid receiver ID format',
      });
    }

    if (gigId && !mongoose.Types.ObjectId.isValid(gigId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid gig ID format',
      });
    }

    if (senderId.toString() === receiverId) {
      return res.status(400).json({
        success: false,
        error: 'You cannot send a message to yourself',
      });
    }

    // Create message
    const message = await Message.create({
      senderId,
      receiverId: new mongoose.Types.ObjectId(receiverId),
      gigId: gigId || null,
      content: content.trim(),
    });

    await message.populate('senderId', 'name');

    // Emit real-time event to receiver
    emitToUser(receiverId, 'message:new', {
      id: message._id,
      senderId: message.senderId._id,
      senderName: message.senderId.name,
      content: message.content,
      gigId: message.gigId,
      createdAt: message.createdAt,
    });

    return res.status(201).json({
      success: true,
      data: {
        id: message._id,
        senderId: message.senderId._id,
        senderName: message.senderId.name,
        receiverId: message.receiverId,
        gigId: message.gigId,
        content: message.content,
        read: message.read,
        createdAt: message.createdAt,
      },
    });
  } catch (error) {
    console.error('Error sending message:', error);

    if (error.name === 'ValidationError') {
      const details = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details,
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to send message',
    });
  }
};

const getConversation = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;
    const requestedLimit = parseInt(req.query.limit, 10);
    const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : 50;
    const requestedSkip = parseInt(req.query.skip, 10);
    const skip = Number.isFinite(requestedSkip) && requestedSkip >= 0 ? requestedSkip : 0;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user ID format',
      });
    }

    // A timestamp plus the unique ID gives a stable boundary even when
    // messages share a timestamp or the boundary message has been deleted.
    const filter = {
      hiddenFor: { $ne: currentUserId },
      $or: [
        { senderId: currentUserId, receiverId: userId },
        { senderId: userId, receiverId: currentUserId },
      ],
    };
    const { before } = req.query;
    if (before !== undefined) {
      const parts = typeof before === 'string' && /^(\d{1,13}):([a-f0-9]{24})$/i.exec(before);
      if (!parts || skip) {
        return res.status(400).json({ success: false, error: 'Invalid message cursor' });
      }
      const createdAt = new Date(Number(parts[1]));
      filter.$and = [{ $or: [
        { createdAt: { $lt: createdAt } },
        { createdAt, _id: { $lt: new mongoose.Types.ObjectId(parts[2]) } },
      ] }];
    }
    const messages = await Message.find(filter)
      .populate('senderId', 'name')
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .skip(skip)
      .lean();

    const hasMore = messages.length > limit;
    if (hasMore) messages.pop();
    const oldest = messages.at(-1);
    const nextCursor = hasMore ? oldest.createdAt.getTime() + ':' + oldest._id : null;

    // Opening the latest page marks the thread read. Paging back must not
    // mark messages that arrived in the meantime.
    if (!before && !skip) await Message.updateMany(
      {
        senderId: userId,
        receiverId: currentUserId,
        hiddenFor: { $ne: currentUserId },
        read: false,
      },
      { read: true }
    );

    return res.status(200).json({
      success: true,
      data: messages.reverse(),
      nextCursor,
      count: messages.length,
    });
  } catch (error) {
    console.error('Error fetching conversation:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid user ID format',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to fetch conversation',
    });
  }
};

const getConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get list of unique conversations
    const conversations = await Message.aggregate([
      {
        $match: {
          hiddenFor: { $ne: userId },
          $or: [{ senderId: userId }, { receiverId: userId }],
        },
      },
      { $sort: { createdAt: -1, _id: -1 } },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$senderId', userId] },
              '$receiverId',
              '$senderId',
            ],
          },
          lastMessage: { $first: '$content' },
          lastMessageTime: { $first: '$createdAt' },
          unreadCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$receiverId', userId] },
                    { $eq: ['$read', false] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { lastMessageTime: -1 } },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          userId: '$_id',
          userName: '$user.name',
          lastMessage: 1,
          lastMessageTime: 1,
          unreadCount: 1,
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      data: conversations,
      count: conversations.length,
    });
  } catch (error) {
    console.error('Error fetching conversations:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to fetch conversations',
    });
  }
};

const markAsRead = async (req, res) => {
  try {
    const { conversationUserId } = req.params;
    const userId = req.user._id;

    if (!conversationUserId) {
      return res.status(400).json({
        success: false,
        error: 'Conversation user ID is required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(conversationUserId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user ID format',
      });
    }

    const result = await Message.updateMany(
      {
        senderId: conversationUserId,
        receiverId: userId,
        hiddenFor: { $ne: userId },
        read: false,
      },
      { read: true }
    );

    return res.status(200).json({
      success: true,
      data: {
        modifiedCount: result.modifiedCount,
      },
    });
  } catch (error) {
    console.error('Error marking messages as read:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to mark messages as read',
    });
  }
};

// ✅ NEW: Delete entire conversation with a user
const deleteConversation = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user ID format',
      });
    }

    // Hide only existing messages for this participant. Future messages start a fresh thread.
    const result = await Message.updateMany({
      $or: [
        { senderId: currentUserId, receiverId: userId },
        { senderId: userId, receiverId: currentUserId },
      ],
    }, { $addToSet: { hiddenFor: currentUserId } });

    return res.status(200).json({
      success: true,
      message: 'Conversation removed from your inbox',
      data: {
        userId,
        hiddenCount: result.modifiedCount,
      },
    });
  } catch (error) {
    console.error('Error deleting conversation:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to delete conversation',
    });
  }
};

// ✅ NEW: Delete specific message
const deleteMessage = async (req, res) => {
  try {
    const { userId, messageId } = req.params;
    const currentUserId = req.user._id;

    if (!messageId) {
      return res.status(400).json({
        success: false,
        error: 'Message ID is required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid message ID format',
      });
    }

    // Find message and verify ownership
    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        error: 'Message not found',
      });
    }

    // Only message sender can delete
    if (message.senderId.toString() !== currentUserId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'You can only delete your own messages',
      });
    }

    await Message.findByIdAndDelete(messageId);

    console.log(`✅ Deleted message ${messageId}`);

    return res.status(200).json({
      success: true,
      message: 'Message deleted successfully',
      data: {
        messageId,
      },
    });
  } catch (error) {
    console.error('Error deleting message:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to delete message',
    });
  }
};

module.exports = {
  sendMessage,
  getConversation,
  getConversations,
  markAsRead,
  deleteConversation,
  deleteMessage,
};
