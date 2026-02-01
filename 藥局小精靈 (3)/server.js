const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", 
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'db.json');

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from 'dist' (Vite's default output)
app.use(express.static(path.join(__dirname, 'dist')));

// Simple JSON DB Handler
let db = {
  requests: [],
  shortages: []
};

// Initialize DB
if (fs.existsSync(DB_FILE)) {
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    db = JSON.parse(data);
  } catch (err) {
    console.error('Error reading DB file:', err);
  }
} else {
  // Create initial file
  fs.writeFileSync(DB_FILE, JSON.stringify(db));
}

const saveDb = () => {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
};

// --- APIs ---

// 1. Requests
app.get('/api/requests', (req, res) => {
  res.json(db.requests);
});

app.post('/api/requests', (req, res) => {
  const newRequest = req.body;
  db.requests.unshift(newRequest); // Add to top
  saveDb();
  io.emit('data_updated', { type: 'requests' }); // Notify all clients
  res.status(201).json(db.requests);
});

app.put('/api/requests/:id', (req, res) => {
  const { id } = req.params;
  const updatedRequest = req.body;
  
  db.requests = db.requests.map(r => r.id === id ? updatedRequest : r);
  saveDb();
  io.emit('data_updated', { type: 'requests' });
  res.json(db.requests);
});

// 2. Shortages
app.get('/api/shortages', (req, res) => {
  res.json(db.shortages);
});

app.post('/api/shortages', (req, res) => {
  const newItem = req.body;
  // Prevent duplicates
  if (!db.shortages.some(i => i.drugInfo === newItem.drugInfo)) {
    db.shortages.unshift(newItem);
    saveDb();
    io.emit('data_updated', { type: 'shortages' });
  }
  res.status(201).json(db.shortages);
});

app.delete('/api/shortages/:id', (req, res) => {
  const { id } = req.params;
  db.shortages = db.shortages.filter(i => i.id !== id);
  saveDb();
  io.emit('data_updated', { type: 'shortages' });
  res.json(db.shortages);
});

// Handle React Routing (return index.html for any unknown route)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// --- Socket.io ---
io.on('connection', (socket) => {
  console.log('A user connected');
  
  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});