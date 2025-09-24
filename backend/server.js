const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// DB Connection
const MONGO_URI = process.env.MONGO_URI;
mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB connected successfully.'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.get('/', (req, res) => {
  res.send('AyurChain Backend is running!');
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/data', require('./routes/data'));


app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
