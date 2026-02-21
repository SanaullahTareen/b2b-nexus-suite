'use client';

import { useState, useEffect, useRef } from 'react';
import { Send, Paperclip, Search, MoreVertical, Phone, Video } from 'lucide-react';
import { io, Socket } from 'socket.io-client';

interface Message {
    _id: string;
    sender: {
        _id: string;
        name: string;
        role: string;
    };
    receiver: {
        _id: string;
        name: string;
        role: string;
    };
    content: string;
    messageType: string;
    createdAt: Date;
    isRead: boolean;
}

interface Conversation {
    _id: string;
    lastMessage: Message;
    unreadCount: number;
}

export default function ChatInterface({ userId }: { userId: string }) {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [selectedThread, setSelectedThread] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [socket, setSocket] = useState<Socket | null>(null);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Initialize Socket.IO connection
        const newSocket = io(process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000');
        setSocket(newSocket);

        newSocket.emit('join', userId);

        // Listen for new messages
        newSocket.on('new_message', (message: Message) => {
            if (message.receiver._id === userId) {
                setMessages(prev => [...prev, message]);
                scrollToBottom();
            }
        });

        // Listen for typing indicators
        newSocket.on('user_typing', (data) => {
            // Show typing indicator
            console.log('User typing:', data);
        });

        // Fetch conversations
        loadConversations();

        return () => {
            newSocket.disconnect();
        };
    }, [userId]);

    useEffect(() => {
        if (selectedThread) {
            loadMessages(selectedThread);
        }
    }, [selectedThread]);

    const loadConversations = async () => {
        try {
            const response = await fetch('/api/messages/conversations', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            const data = await response.json();
            setConversations(data);
        } catch (error) {
            console.error('Failed to load conversations:', error);
        }
    };

    const loadMessages = async (threadId: string) => {
        setLoading(true);
        try {
            const response = await fetch(`/api/messages/thread/${threadId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            const data = await response.json();
            setMessages(data.messages);
            scrollToBottom();
        } catch (error) {
            console.error('Failed to load messages:', error);
        } finally {
            setLoading(false);
        }
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedThread) return;

        try {
            const response = await fetch('/api/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    thread: selectedThread,
                    receiver: getReceiverId(),
                    content: newMessage,
                    messageType: 'text'
                })
            });

            if (response.ok) {
                const message = await response.json();
                setMessages(prev => [...prev, message]);
                setNewMessage('');
                scrollToBottom();
            }
        } catch (error) {
            console.error('Failed to send message:', error);
        }
    };

    const getReceiverId = () => {
        const conversation = conversations.find(c => c._id === selectedThread);
        if (!conversation) return '';
        return conversation.lastMessage.sender._id === userId
            ? conversation.lastMessage.receiver._id
            : conversation.lastMessage.sender._id;
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleTyping = () => {
        if (socket && selectedThread) {
            socket.emit('typing', {
                senderId: userId,
                receiverId: getReceiverId(),
                thread: selectedThread
            });
        }
    };

    return (
        <div className="flex h-[600px] bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
            {/* Conversations List */}
            <div className="w-1/3 border-r border-gray-200 dark:border-gray-700 flex flex-col">
                {/* Search */}
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search conversations..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        />
                    </div>
                </div>

                {/* Conversations */}
                <div className="flex-1 overflow-y-auto">
                    {conversations.map((conversation) => {
                        const otherUser = conversation.lastMessage.sender._id === userId
                            ? conversation.lastMessage.receiver
                            : conversation.lastMessage.sender;

                        return (
                            <div
                                key={conversation._id}
                                onClick={() => setSelectedThread(conversation._id)}
                                className={`p-4 border-b border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 ${selectedThread === conversation._id ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                                    }`}
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center justify-between mb-1">
                                            <h4 className="font-semibold text-gray-900 dark:text-white">{otherUser.name}</h4>
                                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                                {new Date(conversation.lastMessage.createdAt).toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                                            {conversation.lastMessage.content}
                                        </p>
                                        <div className="mt-1 flex items-center gap-2">
                                            <span className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded-full">
                                                {otherUser.role}
                                            </span>
                                            {conversation.unreadCount > 0 && (
                                                <span className="text-xs px-2 py-0.5 bg-blue-600 text-white rounded-full">
                                                    {conversation.unreadCount}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 flex flex-col">
                {selectedThread ? (
                    <>
                        {/* Chat Header */}
                        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between bg-gray-50 dark:bg-gray-700">
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">
                                    {conversations.find(c => c._id === selectedThread)?.lastMessage.sender._id === userId
                                        ? conversations.find(c => c._id === selectedThread)?.lastMessage.receiver.name
                                        : conversations.find(c => c._id === selectedThread)?.lastMessage.sender.name}
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {conversations.find(c => c._id === selectedThread)?.lastMessage.sender._id === userId
                                        ? conversations.find(c => c._id === selectedThread)?.lastMessage.receiver.role
                                        : conversations.find(c => c._id === selectedThread)?.lastMessage.sender.role}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button className="p-2 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full">
                                    <Phone className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                                </button>
                                <button className="p-2 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full">
                                    <Video className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                                </button>
                                <button className="p-2 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full">
                                    <MoreVertical className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                                </button>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {loading ? (
                                <div className="flex items-center justify-center h-full">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                </div>
                            ) : (
                                messages.map((message) => {
                                    const isSender = message.sender._id === userId;
                                    return (
                                        <div
                                            key={message._id}
                                            className={`flex ${isSender ? 'justify-end' : 'justify-start'}`}
                                        >
                                            <div className={`max-w-xs lg:max-w-md ${isSender ? 'order-2' : 'order-1'}`}>
                                                <div
                                                    className={`px-4 py-2 rounded-lg ${isSender
                                                        ? 'bg-blue-600 text-white'
                                                        : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                                                        }`}
                                                >
                                                    {!isSender && (
                                                        <p className="text-xs font-semibold mb-1 text-gray-500 dark:text-gray-400">
                                                            {message.sender.name}
                                                        </p>
                                                    )}
                                                    <p className="text-sm">{message.content}</p>
                                                    <p className={`text-xs mt-1 ${isSender ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'}`}>
                                                        {new Date(message.createdAt).toLocaleTimeString([], {
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Message Input */}
                        <form onSubmit={sendMessage} className="p-4 border-t border-gray-200 dark:border-gray-700">
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
                                >
                                    <Paperclip className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                                </button>
                                <input
                                    type="text"
                                    placeholder="Type a message..."
                                    value={newMessage}
                                    onChange={(e) => {
                                        setNewMessage(e.target.value);
                                        handleTyping();
                                    }}
                                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                />
                                <button
                                    type="submit"
                                    disabled={!newMessage.trim()}
                                    className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Send className="h-5 w-5" />
                                </button>
                            </div>
                        </form>
                    </>
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                        Select a conversation to start messaging
                    </div>
                )}
            </div>
        </div>
    );
}
