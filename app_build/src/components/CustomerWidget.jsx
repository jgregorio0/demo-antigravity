import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Paperclip, Star, Sparkles } from 'lucide-react';
import { io } from 'socket.io-client';

const QUICK_REPLIES = [
  'Where is my order?',
  'Can I return an item?',
  'Do you ship worldwide?',
  'Talk to an agent'
];

export default function CustomerWidget({ currentPage }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isAgentTyping, setIsAgentTyping] = useState(false);
  const [isAgentOnline, setIsAgentOnline] = useState(false);
  const [isClosed, setIsClosed] = useState(false);
  const [rating, setRating] = useState(0);
  const [isRatingSubmitted, setIsRatingSubmitted] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Initialize Socket Connection when onboarding completes
  const handleJoinChat = (e) => {
    if (e) e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    // Detect browser/OS
    const userAgent = navigator.userAgent;
    let browser = 'Unknown';
    let os = 'Unknown';
    if (userAgent.indexOf('Chrome') > -1) browser = 'Chrome';
    else if (userAgent.indexOf('Safari') > -1) browser = 'Safari';
    else if (userAgent.indexOf('Firefox') > -1) browser = 'Firefox';
    
    if (userAgent.indexOf('Win') > -1) os = 'Windows';
    else if (userAgent.indexOf('Mac') > -1) os = 'macOS';
    else if (userAgent.indexOf('Linux') > -1) os = 'Linux';

    // Establish WebSocket Connection
    // Using default '/' since Vite proxies it to localhost:3001
    const socket = io('/', {
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      // Join customer room
      socket.emit('customer:join', {
        name,
        email,
        currentPage,
        browser,
        os
      });
    });

    socket.on('customer:history', ({ messages: history, status }) => {
      setMessages(history);
      setIsClosed(status === 'closed');
      setIsJoined(true);
    });

    socket.on('chat:message_received', (msg) => {
      setMessages(prev => [...prev, msg]);
      if (!isOpen) {
        setUnreadCount(prev => prev + 1);
      }
    });

    socket.on('support:typing', ({ isTyping }) => {
      setIsAgentTyping(isTyping);
    });

    socket.on('agent:claimed', ({ agentName }) => {
      setMessages(prev => [...prev, {
        sender: 'system',
        text: `${agentName} has joined the conversation.`,
        timestamp: new Date().toISOString()
      }]);
    });

    socket.on('chat:closed', () => {
      setIsClosed(true);
    });

    socket.on('support:status', ({ online }) => {
      setIsAgentOnline(online);
    });
  };

  // Sync page view updates
  useEffect(() => {
    if (socketRef.current && isJoined) {
      socketRef.current.emit('customer:page_view', { currentPage });
    }
  }, [currentPage, isJoined]);

  // Scroll to bottom on new messages
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isAgentTyping, isOpen]);

  // Handle typing indicator
  const handleInputChange = (e) => {
    setInputText(e.target.value);
    if (!socketRef.current) return;

    socketRef.current.emit('chat:typing', { isTyping: true });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current.emit('chat:typing', { isTyping: false });
    }, 1500);
  };

  // Send message
  const handleSendMessage = (textToSend) => {
    const text = textToSend || inputText;
    if (!text.trim() || !socketRef.current) return;

    socketRef.current.emit('chat:message', {
      text,
      sender: 'customer'
    });

    // Clear local inputs
    if (!textToSend) setInputText('');
    
    // Stop typing immediately
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socketRef.current.emit('chat:typing', { isTyping: false });
  };

  // Send FAQ Canned Action
  const handleQuickReply = (reply) => {
    // Add customer message
    handleSendMessage(reply);

    // Simulated instant reply for standard questions if agent is offline
    if (!isAgentOnline) {
      setTimeout(() => {
        let answer = "Thank you for reaching out! Our support agents are currently offline, but we've logged your query and will reply via email shortly.";
        if (reply.includes('order')) {
          answer = "To track your order, please prepare your 8-digit order confirmation number. You can check order statuses under the 'My Orders' portal.";
        } else if (reply.includes('return')) {
          answer = "We offer a 30-day return policy on all unworn items. Simply click the link in your email invoice to print a prepaid return label.";
        } else if (reply.includes('worldwide')) {
          answer = "Yes! We ship worldwide. Shipping times vary between 3-10 business days depending on customs and shipping options selected at checkout.";
        }
        
        setMessages(prev => [...prev, {
          sender: 'support',
          text: answer,
          timestamp: new Date().toISOString()
        }]);
      }, 800);
    }
  };

  // Submit Feedback / CSAT
  const handleSubmitCSAT = () => {
    if (socketRef.current && rating > 0) {
      socketRef.current.emit('chat:csat', { score: rating });
      setIsRatingSubmitted(true);
      setTimeout(() => {
        // Reset widget to fresh state after review
        setIsJoined(false);
        setMessages([]);
        setIsClosed(false);
        setRating(0);
        setIsRatingSubmitted(false);
      }, 3000);
    }
  };

  const toggleWidget = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      setUnreadCount(0);
    }
  };

  return (
    <div className="chat-widget">
      {/* Trigger Button */}
      <button className={`widget-trigger ${isOpen ? 'open' : ''}`} onClick={toggleWidget}>
        {isOpen ? <X size={26} /> : <MessageSquare size={26} />}
        {!isOpen && unreadCount > 0 && (
          <span className="badge-unread">{unreadCount}</span>
        )}
      </button>

      {/* Widget Panel */}
      {isOpen && (
        <div className="widget-panel">
          {/* Header */}
          <div className="panel-header">
            <div className="panel-header-info">
              <div className="agent-avatar">
                <Sparkles size={18} style={{ color: 'var(--color-accent)' }} />
                <span className={`agent-status-indicator ${isAgentOnline ? 'online' : 'offline'}`}></span>
              </div>
              <div>
                <div className="agent-title">Nexus Assistant</div>
                <div className="agent-subtitle">
                  {isAgentOnline ? 'Agents are online' : 'Agents offline (Bot mode)'}
                </div>
              </div>
            </div>
          </div>

          {/* Onboarding Form */}
          {!isJoined && (
            <div className="onboarding-view">
              <div className="onboarding-icon">
                <MessageSquare size={32} />
              </div>
              <h3>Need Support?</h3>
              <p>Fill out the form below to chat instantly with our support team.</p>
              
              <form className="onboarding-form" onSubmit={handleJoinChat}>
                <div className="form-group">
                  <label htmlFor="widget-name">Your Name</label>
                  <input
                    id="widget-name"
                    type="text"
                    required
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="widget-email">Email Address</label>
                  <input
                    id="widget-email"
                    type="email"
                    required
                    className="form-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="john@example.com"
                  />
                </div>
                <button type="submit" className="start-chat-btn">Start Chat</button>
              </form>
            </div>
          )}

          {/* Active Chat Feed */}
          {isJoined && !isClosed && (
            <div className="chat-feed-view">
              <div className="messages-scroller">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`message-wrapper ${msg.sender === 'customer' ? 'customer' : msg.sender === 'system' ? 'system' : 'support'}`}
                  >
                    {msg.sender === 'system' ? (
                      <div className="system-status">{msg.text}</div>
                    ) : (
                      <>
                        <div className="message-bubble">{msg.text}</div>
                        <div className="message-meta">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </>
                    )}
                  </div>
                ))}
                
                {isAgentTyping && (
                  <div className="message-wrapper support">
                    <div className="typing-bubble">
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} className="scroll-initial-target-item" />
              </div>

              {/* Quick Replies / FAQ */}
              <div className="quick-replies">
                {QUICK_REPLIES.map((reply, i) => (
                  <button
                    key={i}
                    className="quick-reply-btn"
                    onClick={() => handleQuickReply(reply)}
                  >
                    {reply}
                  </button>
                ))}
              </div>

              {/* Message Input Bar */}
              <div className="chat-input-bar">
                <button className="attachment-trigger">
                  <Paperclip size={18} />
                </button>
                <input
                  type="text"
                  className="chat-textbox"
                  placeholder="Type a message..."
                  value={inputText}
                  onChange={handleInputChange}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendMessage();
                  }}
                />
                <button
                  className="send-message-btn"
                  onClick={() => handleSendMessage()}
                  disabled={!inputText.trim()}
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Feedback Screen (CSAT) */}
          {isJoined && isClosed && (
            <div className="feedback-view">
              {!isRatingSubmitted ? (
                <>
                  <div className="onboarding-icon" style={{ backgroundColor: 'rgba(251, 191, 36, 0.1)', color: '#fbbf24' }}>
                    <Star size={32} fill="#fbbf24" />
                  </div>
                  <h3>Rate Your Support Experience</h3>
                  <p>Our agent closed the chat. How satisfied were you with the support provided today?</p>
                  
                  <div className="feedback-stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        className={`star-btn ${rating >= star ? 'active' : ''}`}
                        onClick={() => setRating(star)}
                      >
                        <Star size={32} fill={rating >= star ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>

                  <button
                    className="submit-feedback-btn"
                    onClick={handleSubmitCSAT}
                    disabled={rating === 0}
                    style={{ opacity: rating === 0 ? 0.6 : 1 }}
                  >
                    Submit Feedback
                  </button>
                </>
              ) : (
                <>
                  <div className="onboarding-icon" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--color-success)' }}>
                    <Sparkles size={32} />
                  </div>
                  <h3>Thank You!</h3>
                  <p>Your feedback helps us improve our customer support. Have a great day!</p>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
