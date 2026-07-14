# Technical Specification: Real-Time Customer Support Chat Application

## 1. Executive Summary
This document specifies the architecture, functional requirements, and implementation details for a fast, real-time customer support chat application integrated into a simulated ecommerce store. The system consists of:
1. **Mock Ecommerce Storefront**: A visually stunning boutique storefront where customers browse items.
2. **Customer Chat Widget**: A sleek, floating chat component embedded in the storefront that enables visitors to initiate a support chat session, receive typing indicators, send messages, and see agents' online status.
3. **Support Agent Dashboard**: A premium, real-time control panel where customer support agents view active chats, chat logs, customer viewing history, use canned responses, close tickets, and view basic analytics (CSAT, chat volume, resolution times).
4. **Real-Time Backend Server**: A lightweight Node.js/Express server using WebSockets (`socket.io` or `ws`) to coordinate real-time messages, typing events, agent presence, and customer page tracking.

---

## 2. Requirements

### 2.1 Functional Requirements

#### A. Simulated Ecommerce Storefront
- Gorgeous modern layout featuring cards for products, filter buttons, a cart preview, and clean styling.
- Tracking of the customer's active page/product. The current product view is sent to the backend in real-time so agents can see what product the customer is looking at.

#### B. Customer Chat Widget
- **Launcher**: A floating action button (FAB) at the bottom right. Pulsing indicator if a new message arrives while minimized.
- **Onboarding Form**: If starting a new session, asks for Name and Email. Once submitted, initializes the real-time WebSocket connection.
- **Chat Window**:
  - Message bubble scroll view (auto-scrolls to the newest message using standard CSS scroll targets or JS fallback).
  - Online/Offline status indicator for support agents.
  - Canned/Quick reply options for common FAQs (e.g. "Where is my order?", "Can I return an item?").
  - Typing indicator (shows when the agent is typing).
  - Message status (Sending, Sent, Read).
  - Clean text input with Send button and mockup attachment button.

#### C. Support Agent Dashboard
- **Chat List Panel**:
  - Active Chats: Real-time list sorted by the latest activity, displaying customer name, last message snippet, unread badges, and status.
  - Queue: Waiting chats requesting support.
- **Conversation Window**:
  - Full chat message thread.
  - Customer context sidebar showing customer details (name, email, current page on store, browser/OS metadata, duration of visit).
  - Typing indicator (shows when customer is typing).
  - Text area for agent input, with support for quick canned responses (template dropdown).
  - "Close Chat" action button to resolve and archive the session.
- **Analytics Dashboard**:
  - A tab or panel displaying metrics:
    - Average Response Time.
    - Active Sessions.
    - Customer Satisfaction Rate (CSAT) mockup.
    - Bar/Line charts representing chat volume by hour (CSS-only or lightweight Chart.js mockup).

### 2.2 Non-Functional Requirements
- **Real-time Performance**: Message latency under 100ms.
- **UI/UX Aesthetics**:
  - Modern dark-mode-first aesthetic with a curated deep slate, indigo, and violet color scheme.
  - Glassmorphism effect (`backdrop-filter`) for headers and widgets.
  - Micro-animations: smooth hover states, fade-ins for message bubbles, typing dots bouncing, and slide-in for the widget.
- **Responsive Design**: The customer storefront and widget are mobile-friendly. The agent dashboard is optimized for desktop and tablet screens.
- **Scalability/Robustness**: Graceful degradation if the WebSocket disconnects (auto-reconnect behavior, local caching of pending messages).

---

## 3. Architecture & Tech Stack

### 3.1 Tech Stack
- **Frontend Framework**: Vite + React (Fast, light, modern) with standard JavaScript/TypeScript.
- **Styling**: Vanilla CSS (no Tailwind, per instructions) to achieve custom styling, using CSS custom properties for styling tokens.
- **Real-Time Layer**: Node.js + Express backend with `socket.io` for bi-directional event-based communication.
- **Storage (Ephemeral/In-Memory)**: Sessions, messages, and analytics will be stored in-memory on the Node.js server. This provides lightning-fast performance and guarantees zero setup overhead for local execution.

### 3.2 System Architecture Diagram
```mermaid
graph TD
    subgraph Client [Browser Clients]
        CS[Ecommerce Store + Chat Widget]
        AD[Support Agent Dashboard]
    end

    subgraph Backend [Node.js Express Server]
        WSS[WebSocket Server - socket.io]
        API[Express HTTP API - static files]
        IMS[(In-Memory Session & Message Store)]
    end

    CS <-->|WebSocket: messages, typing, page_views| WSS
    AD <-->|WebSocket: agent_messages, presence, controls| WSS
    WSS <--> IMS
    Client -.->|HTTP: Static assets/bundles| API
```

---

## 4. UI/UX Layout Design

### 4.1 Client Site & Chat Widget
- **Widget States**:
  - Closed: Sleek round bubble with a custom support icon and gradient ring.
  - Open: Slide up panel (380px wide, 600px tall), modern header with agent avatar and active status.
- **Messages**:
  - Customer messages: aligned right, violet background.
  - Agent messages: aligned left, dark slate background.
  - Auto-scroll to bottom using `scroll-initial-target` with a progressive enhancement JS fallback for Safari/Firefox compatibility.

### 4.2 Agent Dashboard Layout
- **Sidebar**: Collapsible navigation with tabs for "Inbox", "Analytics", "Settings".
- **Three-Column Layout (Inbox)**:
  - **Left Col (300px)**: Chat list, search bar, status filter (Active, Waiting, Closed).
  - **Center Col (Flex 1)**: Active chat feed. Header with customer details, footer with message input, canned reply dropdown, and "End Chat" button.
  - **Right Col (250px)**: Customer Info panel, showing the active page they are browsing in real-time, visit duration, customer email, and custom notes.

---

## 5. State Management & Data Flow

### 5.1 Real-Time Events
1. `customer:join`: Initiates customer session (name, email, current_page).
2. `agent:join`: Agent connects and marks presence.
3. `chat:message`: Client sends a message. Server routes it to the agent, saves to history.
4. `chat:typing`: Emitted on keypress. Relayed to other peer to show typing dots.
5. `customer:page_view`: Fired when customer navigates. Updates agent dashboard in real-time.
6. `chat:close`: Marks chat as closed. Prompts customer for satisfaction score (CSAT).

---

## 6. Verification & Acceptance Criteria
- **Scenario 1**: Customer starts chat, inputting their info. They type a message and see it appear.
- **Scenario 2**: Agent opens dashboard, sees the active chat in the queue, opens it, and views what page the customer is currently on.
- **Scenario 3**: Real-time typing indicators show on both ends when the other party is typing.
- **Scenario 4**: Agent responds. Message is delivered instantly.
- **Scenario 5**: Customer clicks a different product on the store. The agent dashboard's "Current Page" section updates instantly.
- **Scenario 6**: Agent closes the chat. Customer sees the feedback screen rating the session.
