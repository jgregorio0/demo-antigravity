import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3001;

// Serve static files in production
app.use(express.static(path.join(__dirname, 'dist')));

// Fallback for SPA Routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// In-Memory Data Store
const sessions = {}; // sessionId -> { id, customerInfo: { name, email, currentPage, duration, browser, os }, messages: [], status: 'waiting'|'active'|'closed', agentId, csat }
const agents = new Set(); // Set of socket.ids of active agents

// Helper to get active sessions count
const getAnalytics = () => {
  const allSessions = Object.values(sessions);
  const active = allSessions.filter(s => s.status === 'active').length;
  const waiting = allSessions.filter(s => s.status === 'waiting').length;
  const closed = allSessions.filter(s => s.status === 'closed').length;
  
  // Calculate average response time mockup
  // CSAT average
  const csatSessions = allSessions.filter(s => s.csat !== undefined);
  const averageCsat = csatSessions.length > 0
    ? (csatSessions.reduce((acc, curr) => acc + curr.csat, 0) / csatSessions.length).toFixed(1)
    : '4.8';

  return {
    active,
    waiting,
    closed,
    total: allSessions.length,
    csat: averageCsat,
    avgResponseTime: '45s'
  };
};

// Seed initial mock data so dashboard is not empty
const seedMockData = () => {
  const seedId1 = 'mock-session-1';
  sessions[seedId1] = {
    id: seedId1,
    customerInfo: {
      name: 'Sarah Connor',
      email: 'sarah@cyberdyne.com',
      currentPage: 'Cyberdyne CPU Replica',
      duration: '4m 12s',
      browser: 'Chrome',
      os: 'Linux'
    },
    messages: [
      { sender: 'customer', text: 'Hello, is the CPU model in stock?', timestamp: new Date(Date.now() - 600000).toISOString() },
      { sender: 'agent', text: 'Hi Sarah! Yes, we have 3 units remaining in our main warehouse.', timestamp: new Date(Date.now() - 500000).toISOString() },
      { sender: 'customer', text: 'Excellent, does it include the display stand?', timestamp: new Date(Date.now() - 400000).toISOString() }
    ],
    status: 'active',
    agentId: null
  };

  const seedId2 = 'mock-session-2';
  sessions[seedId2] = {
    id: seedId2,
    customerInfo: {
      name: 'Neo Reeves',
      email: 'neo@neb.io',
      currentPage: 'Bending Spoon Pro',
      duration: '12m 45s',
      browser: 'Firefox',
      os: 'Matrix OS'
    },
    messages: [
      { sender: 'customer', text: 'I am trying to purchase the spoon but it says there is no spoon.', timestamp: new Date(Date.now() - 200000).toISOString() }
    ],
    status: 'waiting',
    agentId: null
  };
};

seedMockData();

io.on('connection', (socket) => {
  console.log(`Connected: ${socket.id}`);

  // 1. Customer joins chat
  socket.on('customer:join', ({ name, email, currentPage, browser, os }) => {
    // Generate a unique session ID based on email or socket.id
    const sessionId = email || `guest-${socket.id}`;
    
    // Check if session already exists, otherwise create new
    if (!sessions[sessionId]) {
      sessions[sessionId] = {
        id: sessionId,
        customerInfo: { name, email, currentPage, duration: '1s', browser, os },
        messages: [],
        status: 'waiting',
        agentId: null
      };
    } else {
      // Reconnecting customer, update device / page info
      sessions[sessionId].customerInfo.currentPage = currentPage;
      sessions[sessionId].customerInfo.browser = browser;
      sessions[sessionId].customerInfo.os = os;
      // If was closed, reopen it
      if (sessions[sessionId].status === 'closed') {
        sessions[sessionId].status = 'waiting';
        sessions[sessionId].csat = undefined;
      }
    }
    
    // Associate socket with session
    socket.join(sessionId);
    socket.sessionId = sessionId;
    socket.isAgent = false;

    // Send history to customer
    socket.emit('customer:history', {
      sessionId,
      messages: sessions[sessionId].messages,
      status: sessions[sessionId].status
    });

    // Notify agents of new/updated session
    io.to('agents-room').emit('agent:sessions_list', Object.values(sessions));
    io.to('agents-room').emit('agent:analytics_update', getAnalytics());
  });

  // 2. Agent joins dashboard
  socket.on('agent:join', () => {
    socket.join('agents-room');
    socket.isAgent = true;
    agents.add(socket.id);

    // Send sessions list and analytics
    socket.emit('agent:sessions_list', Object.values(sessions));
    socket.emit('agent:analytics_update', getAnalytics());

    // Update other agents with agent list/count
    io.to('agents-room').emit('agent:presence', { count: agents.size });
    
    // Broadcast support status to all customer rooms
    io.emit('support:status', { online: agents.size > 0 });
  });

  // 3. Page change event from customer
  socket.on('customer:page_view', ({ currentPage }) => {
    const sessionId = socket.sessionId;
    if (sessionId && sessions[sessionId]) {
      sessions[sessionId].customerInfo.currentPage = currentPage;
      // Broadcast update to agents
      io.to('agents-room').emit('agent:sessions_list', Object.values(sessions));
    }
  });

  // 4. Send Message (works for both Customer and Agent)
  socket.on('chat:message', ({ text, sender, sessionId }) => {
    const activeSessionId = sessionId || socket.sessionId;
    if (!activeSessionId || !sessions[activeSessionId]) return;

    const message = {
      sender, // 'customer' or 'agent'
      text,
      timestamp: new Date().toISOString()
    };

    sessions[activeSessionId].messages.push(message);

    // If customer sends a message and it was waiting, ensure it stays waiting or moves status
    if (sender === 'customer' && sessions[activeSessionId].status === 'closed') {
      sessions[activeSessionId].status = 'waiting';
    }

    // Route message to all clients in the session room
    io.to(activeSessionId).emit('chat:message_received', message);
    
    // Route to agent dashboard rooms
    io.to('agents-room').emit('chat:message_received', { ...message, sessionId: activeSessionId });
    io.to('agents-room').emit('agent:sessions_list', Object.values(sessions));
  });

  // 5. Typing indicator
  socket.on('chat:typing', ({ isTyping, sessionId }) => {
    const targetRoom = sessionId || socket.sessionId;
    if (!targetRoom) return;

    if (socket.isAgent) {
      // Send typing state to customer
      io.to(targetRoom).emit('support:typing', { isTyping });
    } else {
      // Send typing state to agents
      io.to('agents-room').emit('customer:typing', { isTyping, sessionId: targetRoom });
    }
  });

  // 6. Agent claims/assigns a session
  socket.on('agent:claim_chat', ({ sessionId }) => {
    if (sessions[sessionId]) {
      sessions[sessionId].status = 'active';
      sessions[sessionId].agentId = socket.id;
      
      // Let customer room know agent has joined
      io.to(sessionId).emit('agent:claimed', { agentName: 'Support Agent' });
      
      // Update agent room list
      io.to('agents-room').emit('agent:sessions_list', Object.values(sessions));
      io.to('agents-room').emit('agent:analytics_update', getAnalytics());
    }
  });

  // 7. Close / Resolve chat
  socket.on('chat:close', ({ sessionId }) => {
    const targetSessionId = sessionId || socket.sessionId;
    if (sessions[targetSessionId]) {
      sessions[targetSessionId].status = 'closed';
      
      // Notify customer and agents
      io.to(targetSessionId).emit('chat:closed');
      io.to('agents-room').emit('agent:sessions_list', Object.values(sessions));
      io.to('agents-room').emit('agent:analytics_update', getAnalytics());
    }
  });

  // 8. Customer submits feedback (CSAT)
  socket.on('chat:csat', ({ score }) => {
    const sessionId = socket.sessionId;
    if (sessionId && sessions[sessionId]) {
      sessions[sessionId].csat = score;
      io.to('agents-room').emit('agent:sessions_list', Object.values(sessions));
      io.to('agents-room').emit('agent:analytics_update', getAnalytics());
    }
  });

  // 9. Disconnect
  socket.on('disconnect', () => {
    console.log(`Disconnected: ${socket.id}`);
    if (socket.isAgent) {
      agents.delete(socket.id);
      io.to('agents-room').emit('agent:presence', { count: agents.size });
      io.emit('support:status', { online: agents.size > 0 });
    }
  });
});

server.listen(PORT, () => {
  console.log(`Express and Socket.io server running on port ${PORT}`);
});
