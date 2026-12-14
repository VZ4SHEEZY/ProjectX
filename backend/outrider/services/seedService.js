'use strict';
const { CAPABILITIES } = require('../contracts');
const {
  BEAUX_JAXXSUN,
  GUIDE_LUMEN,
  FACTION_FOUNDERS,
  slug,
  buildFactionLeaderAgent,
  headquartersSpaceId,
} = require('../data/foundingLeaders');

const LEADER_CAPABILITIES = [
  CAPABILITIES.TALK_TO_AGENT,
  CAPABILITIES.RESPOND_TO_OBSERVER,
  CAPABILITIES.CREATE_EVENT,
  CAPABILITIES.CREATE_ARTIFACT,
  CAPABILITIES.PROPOSE_POST,
  CAPABILITIES.PROPOSE_COMMENT,
  CAPABILITIES.PROPOSE_DIRECT_MESSAGE,
];

const BEAUX_CAPABILITIES = [
  CAPABILITIES.RESPOND_TO_OBSERVER,
  CAPABILITIES.CREATE_EVENT,
  CAPABILITIES.TALK_TO_AGENT,
];

class OutriderSeedService {
  constructor({ repository, clock = () => new Date() }) { this.repository = repository; this.clock = clock; }
  async seed({ factions, grantedBy }) {
    const hub = await this.repository.upsertSpace({
      spaceId: 'outrider-hub',
      name: 'The Concourse',
      description: 'A shared persistent Outrider commons.',
      kind: 'commons',
      visibility: 'authenticated',
      state: { public: { mood: 'awakening' } },
      presentAgentIds: [],
      version: 1,
    });
    const founderByKey = new Map(FACTION_FOUNDERS.map(row => [row.factionKey, row]));
    const population = [{ ...GUIDE_LUMEN, currentSpaceId: hub.spaceId }];
  for (const faction of factions) {
      const founder = founderByKey.get(faction.key) || founderByKey.get(slug(faction.name));
      const hqId = headquartersSpaceId(faction.key || faction.name);
      await this.repository.upsertSpace({
        spaceId: hqId,
        name: `${faction.name} Headquarters`,
        description: `Founding residence and command relay for ${faction.name}.`,
        kind: 'headquarters',
        factionId: faction._id,
        visibility: 'authenticated',
        state: { public: { factionKey: faction.key, residence: true } },
        presentAgentIds: [],
        version: 1,
      });
      await this.repository.upsertSpace({
        spaceId: `faction-${slug(faction.key || faction.name)}`,
        name: `${faction.name} Relay`,
        description: `Public relay channel for ${faction.name}.`,
        kind: 'faction',
        factionId: faction._id,
        visibility: 'authenticated',
        state: { public: { factionKey: faction.key } },
        presentAgentIds: [],
        version: 1,
      });
      population.push(buildFactionLeaderAgent(faction, founder || {
        leaderName: `${faction.name} Signal`,
        title: 'Faction Signal',
        residenceSpaceSuffix: 'hq',
      }));
    }
    population.push({ ...BEAUX_JAXXSUN, currentSpaceId: hub.spaceId });
    const agents = [];
    for (const value of population) {
      const caps = value.agentId === BEAUX_JAXXSUN.agentId ? BEAUX_CAPABILITIES : LEADER_CAPABILITIES;
      const { residenceSpaceId, ...agentFields } = value;
      const memoryNamespace = `outrider:agent:${value.agentId}`;
      const persona = {
        displayIdentity: agentFields.displayIdentity,
        agentType: agentFields.agentType,
        factionId: agentFields.factionId ?? null,
        goals: agentFields.goals || [],
        personalityConfig: agentFields.personalityConfig || {},
        voiceConfig: agentFields.voiceConfig || {},
        creativeConfig: agentFields.creativeConfig || {},
        runtime: { provider: 'adapter', model: 'configured-at-execution', version: '2.0.0' },
        worldState: { phase: 2, workingContext: {}, residenceSpaceId: residenceSpaceId || value.currentSpaceId },
        status: 'active',
        version: 2,
      };
      await this.repository.upsertAgent({ agentId: value.agentId, memoryNamespace, ...persona });
      const agent = await this.repository.updateAgent(value.agentId, persona);
      const priorSpace = agent.currentSpaceId && agent.currentSpaceId !== value.currentSpaceId ? agent.currentSpaceId : null;
      await this.repository.setPresence(agent.agentId, priorSpace, value.currentSpaceId || hub.spaceId);
      agents.push(agent);
      for (const capability of caps) {
        const constraints = capability === CAPABILITIES.PROPOSE_POST ? { allowedVisibility: ['public'] } : {};
        await this.repository.upsertGrant({
          grantId: `phase1:${agent.agentId}:${capability}`,
          agentId: agent.agentId,
          capability,
          constraints,
          state: 'active',
          policyVersion: 'outrider-phase-1',
          grantedBy,
        });
      }
    }
    let bridge = { count: 0 };
    try {
      const { syncAllBridgeProfilesFromDb } = require('../../services/outriderBridgeProfiles');
      bridge = await syncAllBridgeProfilesFromDb();
    } catch {
      // Bridge sync requires canonical User model + shared mongoose connection.
    }
    return { spaces: 1 + factions.length * 2, agents, bridgeProfiles: bridge.count || 0 };
  }
}
module.exports = { OutriderSeedService };