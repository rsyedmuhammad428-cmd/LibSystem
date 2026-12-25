const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// The whole API. index.js runs it as a normal server; on Vercel this file is the entrypoint.
const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/books', require('./routes/bookRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api', notFound);

// The built React app, when there is one (npm run build). In development Vite serves it.
const dist = path.join(__dirname, 'client', 'dist');
if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/.*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);

module.exports = app;
