const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({ message: 'Get user routes' });
});
router.post('/', (req, res) => {
  res.json({ message: 'Create user route' });
});

module.exports = router;
