import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import {
  MessageSquare, BarChart2, Search, Send, Clock, UserCheck, ShieldAlert,
  Smile, User, Globe, Laptop, BookOpen, CheckCircle, Flame
} from 'lucide-react';

const CANNED_RESPONSES = [
  { label: 'Select Quick Reply...', value: '' },
  { label: 'Standard Greeting', value: 'Hello! Thanks for reaching out. How can I help you today?' },
  { label: 'Ask for Order ID', value: 'I can certainly look that up for you. Could you please provide your 8-digit order number?' },
  { label: 'Refund Policy', value: 'We offer a 30-day return policy for a full refund on all unworn items.' },
  { label: 'Closing Message', value: 'Glad I could help! Thank you for choosing Nexus. Feel free to reach back out if you need anything else.' }
];

export default function AgentDashboard() {
  const [activeTab, setActiveTab] = useState('inbox'); // 'inbox' or 'analytics'
  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'waiting', 'active', 'closed'
  const [searchQuery, setSearchQuery] = useState('');
  const [replyText, setReplyText] = useState('');
  const [presenceCount, setPresenceCount] = useState(1);
  const [analytics, setAnalytics] = useState({
    active: 0,
    waiting: 0,
    closed: 0,
    total: 0,
    csat: '4.8',
    avgResponseTime: '45s'
  });
  
  // Track typing states per session
  const [typingStates, setTypingStates] = useState({}); // sessionId -> boolean

  const socketRef = useRef(null);
  const chatScrollerRef = useRef(null);

  useEffect(() => {
    // Establish socket connection to proxy URL
    const socket = io('/', {
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      // Register as support agent
      socket.emit('agent:join');
    });

    socket.on('agent:sessions_list', (sessionsList) => {
      setSessions(sessionsList);
    });

    socket.on('agent:analytics_update', (metrics) => {
      setAnalytics(metrics);
    });

    socket.on('agent:presence', ({ count }) => {
      setPresenceCount(count);
    });

    socket.on('chat:message_received', (msg) => {
      // Re-fetch or append locally
      setSessions(prev => prev.map(s => {
        const idToCheck = msg.sessionId || socketRef.current.sessionId;
        if (s.id === idToCheck || s.id === msg.sessionId) {
          return {
            ...s,
            messages: [...s.messages, msg]
          };
        }
        return s;
      }));
    });

    socket.on('customer:typing', ({ isTyping, sessionId }) => {
      setTypingStates(prev => ({
        ...prev,
        [sessionId]: isTyping
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Scroll active chat to bottom
  useEffect(() => {
    if (chatScrollerRef.current) {
      chatScrollerRef.current.scrollTop = chatScrollerRef.current.scrollHeight;
    }
  }, [selectedSessionId, sessions, typingStates]);

  const selectedSession = sessions.find(s => s.id === selectedSessionId);

  // Actions
  const handleClaimChat = (sessionId) => {
    if (socketRef.current) {
      socketRef.current.emit('agent:claim_chat', { sessionId });
      setSelectedSessionId(sessionId);
    }
  };

  const handleCloseChat = (sessionId) => {
    if (socketRef.current) {
      socketRef.current.emit('chat:close', { sessionId });
    }
  };

  const handleSendReply = (e) => {
    if (e) e.preventDefault();
    if (!replyText.trim() || !selectedSessionId || !socketRef.current) return;

    socketRef.current.emit('chat:message', {
      text: replyText,
      sender: 'agent',
      sessionId: selectedSessionId
    });

    setReplyText('');
    socketRef.current.emit('chat:typing', { isTyping: false, sessionId: selectedSessionId });
  };

  const handleCannedSelect = (e) => {
    const value = e.target.value;
    if (value) {
      setReplyText(prev => (prev ? prev + ' ' : '') + value);
    }
    e.target.value = ''; // Reset dropdown
  };

  const handleTextareaChange = (e) => {
    setReplyText(e.target.value);
    if (!socketRef.current || !selectedSessionId) return;

    socketRef.current.emit('chat:typing', { isTyping: true, sessionId: selectedSessionId });

    // Debounce typing indicator
    if (window.typingTimeout) clearTimeout(window.typingTimeout);
    window.typingTimeout = setTimeout(() => {
      socketRef.current.emit('chat:typing', { isTyping: false, sessionId: selectedSessionId });
    }, 1500);
  };

  // Filtered Sessions
  const filteredSessions = sessions.filter(s => {
    // 1. Status Filter
    if (filterStatus !== 'all' && s.status !== filterStatus) return false;
    
    // 2. Search Query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchName = s.customerInfo.name.toLowerCase().includes(query);
      const matchEmail = s.customerInfo.email.toLowerCase().includes(query);
      const matchMsg = s.messages.some(m => m.text.toLowerCase().includes(query));
      return matchName || matchEmail || matchMsg;
    }

    return true;
  });

  return (
    <div className="agent-dashboard-layout">
      {/* 1. Sidebar Navigation */}
      <div className="agent-nav-sidebar">
        <button
          className={`agent-nav-item ${activeTab === 'inbox' ? 'active' : ''}`}
          onClick={() => setActiveTab('inbox')}
          title="Inbox"
        >
          <MessageSquare size={24} />
          {sessions.some(s => s.status === 'waiting') && <span className="badge-dot" />}
        </button>
        <button
          className={`agent-nav-item ${activeTab === 'analytics' ? 'active' : ''}`}
          onClick={() => setActiveTab('analytics')}
          title="Analytics"
        >
          <BarChart2 size={24} />
        </button>
      </div>

      {/* 2. Main Content Container */}
      {activeTab === 'inbox' ? (
        <div className="dashboard-main-content">
          {/* Column 1: Sessions List */}
          <div className="sessions-list-panel">
            <div className="panel-title-bar">
              <h2>Support Conversations</h2>
              <div className="presence-status">
                <span className="presence-indicator" />
                <span>{presenceCount} Agents Connected</span>
              </div>
              
              {/* Search */}
              <div style={{ position: 'relative', marginTop: '1rem' }}>
                <input
                  type="text"
                  placeholder="Search chats..."
                  style={{
                    width: '100%',
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid var(--border-color)',
                    padding: '8px 12px 8px 36px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8125rem',
                    outline: 'none',
                    color: 'white'
                  }}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search size={14} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
              </div>

              {/* Status Tabs */}
              <div style={{ display: 'flex', gap: '4px', marginTop: '0.75rem', background: 'rgba(0,0,0,0.1)', padding: 2, borderRadius: 6 }}>
                {['all', 'waiting', 'active', 'closed'].map(status => (
                  <button
                    key={status}
                    onClick={() => setFilterStatus(status)}
                    style={{
                      flexGrow: 1,
                      background: filterStatus === status ? 'var(--bg-tertiary)' : 'none',
                      border: 'none',
                      color: filterStatus === status ? 'white' : 'var(--text-secondary)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      padding: '4px 0',
                      borderRadius: 4,
                      cursor: 'pointer',
                      textTransform: 'capitalize'
                    }}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* Scroller list */}
            <div className="sessions-scroller">
              {filteredSessions.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  No sessions found.
                </div>
              ) : (
                filteredSessions.map(session => {
                  const lastMessage = session.messages[session.messages.length - 1];
                  const hasUnread = session.messages.length > 0 && lastMessage.sender === 'customer' && session.status !== 'closed';
                  return (
                    <div
                      key={session.id}
                      className={`session-item ${selectedSessionId === session.id ? 'selected' : ''}`}
                      onClick={() => setSelectedSessionId(session.id)}
                    >
                      <div className="session-item-header">
                        <span className="customer-name-label">{session.customerInfo.name}</span>
                        <span className="session-time-label">
                          {lastMessage ? new Date(lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>
                      
                      <div className="session-message-preview" style={{ fontWeight: hasUnread ? 600 : 400, color: hasUnread ? 'white' : 'var(--text-secondary)' }}>
                        {lastMessage ? lastMessage.text : 'Joined session.'}
                      </div>

                      <div className="session-badge-row">
                        <span className={`badge-status ${session.status}`}>
                          {session.status}
                        </span>
                        {session.csat !== undefined && (
                          <span style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 2, color: '#fbbf24', fontWeight: 600 }}>
                            ★ {session.csat}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Column 2: Active Chat Feed Area */}
          <div className="active-chat-area">
            {selectedSession ? (
              <>
                {/* Header */}
                <div className="active-chat-header">
                  <div>
                    <h3 style={{ fontSize: '1.125rem' }}>{selectedSession.customerInfo.name}</h3>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{selectedSession.customerInfo.email}</p>
                  </div>
                  
                  <div className="chat-header-actions">
                    {selectedSession.status === 'waiting' && (
                      <button
                        className="action-btn primary"
                        onClick={() => handleClaimChat(selectedSession.id)}
                      >
                        <UserCheck size={14} />
                        Claim Conversation
                      </button>
                    )}
                    {selectedSession.status !== 'closed' && (
                      <button
                        className="action-btn danger"
                        onClick={() => handleCloseChat(selectedSession.id)}
                      >
                        <ShieldAlert size={14} />
                        Resolve Session
                      </button>
                    )}
                  </div>
                </div>

                {/* Scroller list */}
                <div className="messages-scroller" ref={chatScrollerRef}>
                  {selectedSession.messages.map((msg, i) => (
                    <div
                      key={i}
                      className={`message-wrapper ${msg.sender === 'agent' ? 'customer' : msg.sender === 'system' ? 'system' : 'support'}`}
                      style={{ maxWidth: '70%' }}
                    >
                      {msg.sender === 'system' ? (
                        <div className="system-status">{msg.text}</div>
                      ) : (
                        <>
                          <div className="message-bubble" style={{
                            backgroundColor: msg.sender === 'agent' ? 'var(--color-primary)' : 'var(--bg-tertiary)',
                            borderBottomRightRadius: msg.sender === 'agent' ? 2 : 'var(--radius-md)',
                            borderBottomLeftRadius: msg.sender === 'customer' ? 2 : 'var(--radius-md)'
                          }}>
                            {msg.text}
                          </div>
                          <div className="message-meta" style={{
                            alignSelf: msg.sender === 'agent' ? 'flex-end' : 'flex-start'
                          }}>
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </>
                      )}
                    </div>
                  ))}

                  {typingStates[selectedSession.id] && (
                    <div className="message-wrapper support">
                      <div className="typing-bubble">
                        <div className="typing-dot"></div>
                        <div className="typing-dot"></div>
                        <div className="typing-dot"></div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Reply panel */}
                {selectedSession.status !== 'closed' ? (
                  <div className="agent-reply-panel">
                    <div className="reply-shortcuts-row">
                      <select className="canned-dropdown" onChange={handleCannedSelect}>
                        {CANNED_RESPONSES.map((item, i) => (
                          <option key={i} value={item.value}>{item.label}</option>
                        ))}
                      </select>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Press Enter to send
                      </span>
                    </div>

                    <form onSubmit={handleSendReply} className="agent-text-area-wrapper">
                      <textarea
                        className="agent-reply-textarea"
                        placeholder={`Reply to ${selectedSession.customerInfo.name}...`}
                        value={replyText}
                        onChange={handleTextareaChange}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendReply();
                          }
                        }}
                      />
                      <div className="agent-send-row">
                        <button type="submit" className="action-btn primary" disabled={!replyText.trim()}>
                          <Send size={14} />
                          Send Reply
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div style={{ background: 'var(--bg-secondary)', padding: '1.5rem', textAlign: 'center', borderTop: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                    This conversation is closed and archived.
                  </div>
                )}
              </>
            ) : (
              <div className="chat-empty-state">
                <MessageSquare size={48} />
                <h3>No Chat Selected</h3>
                <p>Pick a customer conversation from the list to start support.</p>
              </div>
            )}
          </div>

          {/* Column 3: Customer Context Sidebar */}
          {selectedSession && (
            <div className="customer-details-sidebar">
              <div className="detail-section">
                <h3>Customer Profile</h3>
                <div className="detail-card">
                  <div className="detail-item">
                    <span className="detail-label">Name</span>
                    <span className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <User size={14} style={{ color: 'var(--color-primary)' }} />
                      {selectedSession.customerInfo.name}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Email</span>
                    <span className="detail-value">{selectedSession.customerInfo.email}</span>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h3>Ecommerce Activity</h3>
                <div className="detail-card" style={{ borderColor: 'rgba(217, 70, 239, 0.2)' }}>
                  <div className="detail-item">
                    <span className="detail-label">Active Page</span>
                    <span className="detail-value active-page-display">
                      <BookOpen size={14} />
                      {selectedSession.customerInfo.currentPage}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Session Duration</span>
                    <span className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                      {selectedSession.customerInfo.duration}
                    </span>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h3>Device Context</h3>
                <div className="detail-card">
                  <div className="detail-item">
                    <span className="detail-label">Browser</span>
                    <span className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Globe size={14} style={{ color: 'var(--text-muted)' }} />
                      {selectedSession.customerInfo.browser}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Operating System</span>
                    <span className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Laptop size={14} style={{ color: 'var(--text-muted)' }} />
                      {selectedSession.customerInfo.os}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Analytics View */
        <div className="analytics-view">
          <span className="store-active-badge">📊 REAL-TIME METRICS</span>
          <h1>System Overview</h1>

          <div className="analytics-grid">
            <div className="stat-card">
              <div className="stat-icon" style={{ color: 'var(--color-primary)', backgroundColor: 'rgba(99, 102, 241, 0.1)' }}>
                <Flame size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-value">{analytics.total}</span>
                <span className="stat-label">Total Conversations</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ color: 'var(--color-warning)', backgroundColor: 'rgba(245, 158, 11, 0.1)' }}>
                <Clock size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-value">{analytics.waiting}</span>
                <span className="stat-label">Queue / Waiting</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ color: 'var(--color-success)', backgroundColor: 'rgba(16, 185, 129, 0.1)' }}>
                <CheckCircle size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-value">{analytics.closed}</span>
                <span className="stat-label">Resolved Chats</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ color: '#fbbf24', backgroundColor: 'rgba(251, 191, 36, 0.1)' }}>
                <Smile size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-value">{analytics.csat} / 5.0</span>
                <span className="stat-label">Avg CSAT Rating</span>
              </div>
            </div>
          </div>

          <div className="chart-section">
            <h3>Support Volume by Hour</h3>
            <div className="mock-chart-container">
              {[
                { label: '09:00', val: 5 },
                { label: '10:00', val: 12 },
                { label: '11:00', val: 25 },
                { label: '12:00', val: 19 },
                { label: '13:00', val: 32 },
                { label: '14:00', val: 28 },
                { label: '15:00', val: 15 },
                { label: '16:00', val: 8 }
              ].map((bar, i) => (
                <div key={i} className="chart-bar-wrapper">
                  <div
                    className="chart-bar-fill"
                    style={{ height: `${(bar.val / 35) * 100}%` }}
                  >
                    <span className="chart-bar-val">{bar.val}</span>
                  </div>
                  <span className="chart-label">{bar.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
