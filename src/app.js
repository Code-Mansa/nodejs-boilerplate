const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const app = express();
app.use(express.json({ limit: '20mb' })); // default is 100kb
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());

app.use(
  cors({
    origin: (origin, callback) => callback(null, origin),
    credentials: true,
  }),
);

app.use('/api', require('./routes'));

module.exports = app;
