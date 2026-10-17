'use strict';
// Strict staging credentials use operator-precreated schema. Production and
// development keep their existing connection options and bootstrap behavior.
function runtimeMongoOptions(env = process.env) {
  return {
    serverSelectionTimeoutMS: 10000,
    ...(env.NODE_ENV === 'staging' ? { autoCreate: false, autoIndex: false } : {})
  };
}
module.exports = { runtimeMongoOptions };
