'use strict';

const express = require('express');
const { territoryCheckinPolicy, validateTerritoryEvidenceEnvelope } = require('../territory/gpsEvidencePort');

const router = express.Router();

router.get('/policy', (_req, res) => {
  res.json({
    success: true,
    data: territoryCheckinPolicy(),
    note: 'GPS territory gameplay is not live. No raw coordinates are stored on staging.',
  });
});

router.post('/evidence', (req, res) => {
  const result = validateTerritoryEvidenceEnvelope(req.body || {});
  res.status(result.accepted ? 201 : 403).json({ success: result.accepted, ...result });
});

module.exports = router;