'use strict';

const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  controlId: { type: String, default: 'global', unique: true },
  emergencyPaused: { type: Boolean, default: false },
  schedulerPaused: { type: Boolean, default: false },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true, collection: 'outrider_runtime_controls' });

module.exports = mongoose.model('OutriderRuntimeControl', schema);