const cloudinary = require('cloudinary').v2;
const observability = require('./observability');

const REQUIRED_CLOUDINARY_ENV = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET'
];

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const isConfigured = (env = process.env) => REQUIRED_CLOUDINARY_ENV.every((key) => env[key]?.trim());

const storeVoiceAudio = async ({ buffer, mimeType, originalName, ownerId }) => {
  let result;
  try {
    result = await require('./managedMedia').upload(buffer, {
      folder: 'cyberdope/voice', resource_type: 'video'
    }, ownerId, 'voice');
  } catch (error) {
    observability.increment('storageFailures');
    observability.recordError('storage_upload_failure', error, { provider: 'cloudinary', mediaType: 'voice' });
    throw error;
  }

  return {
    url: result.secure_url,
    storageKey: String(result.asset._id),
    bytes: result.bytes,
    duration: result.duration
  };
};

const deleteVoiceAudio = async (storageKey) => {
  if (!storageKey) return;
  if (!/^[a-f0-9]{24}$/.test(storageKey)) throw new Error('Legacy voice media requires approved inventory/revocation');
  const asset = await require('../models/MediaAsset').findById(storageKey).select('+publicId');
  if (!asset) throw new Error('Legacy voice media requires approved inventory/revocation');
  if (asset.status === 'deleted') return;
  await require('./managedMedia').remove(asset);
};

module.exports = {
  REQUIRED_CLOUDINARY_ENV,
  isConfigured,
  storeVoiceAudio,
  deleteVoiceAudio
};
