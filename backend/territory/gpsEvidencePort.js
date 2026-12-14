'use strict';

/**
 * Foundational GPS / territory evidence port (non-live).
 * War season weight `territory_checkin` remains 0 until mobile permission UX and retention policy ship.
 * No production location database — evidence must arrive through signed, privacy-preserving envelopes.
 */
const PORT_VERSION = 'territory-port-0';

function territoryCheckinPolicy() {
  return Object.freeze({
    version: PORT_VERSION,
    liveGameplay: false,
    warSeasonWeight: 0,
    requiresMobilePermission: true,
    storesRawCoordinatesInProduction: false,
    allowedEvidenceKinds: ['privacy_preserving_checkin_stub'],
  });
}

function validateTerritoryEvidenceEnvelope(_envelope) {
  return { accepted: false, reason: 'territory_gameplay_not_live', policy: territoryCheckinPolicy() };
}

module.exports = { PORT_VERSION, territoryCheckinPolicy, validateTerritoryEvidenceEnvelope };