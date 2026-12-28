import dotenv from 'dotenv';
import Project from '../models/Project.js';

const DEFAULT_SELL_DO_ENDPOINT = 'https://app.sell.do/api/leads/create';

/**
 * Fallback mapping from normalized project names/slugs to Sell.do SRD IDs.
 * Database `Project.sellDoSrd` takes precedence when configured.
 */
const PROJECT_SRD_RULES = [
  {
    label: 'Sri Bhavani Amman Nagar - II',
    srd: '6b267b5fc71433cb371783eb',
    aliases: [
      'sri bhavani amman nagar ii',
      'sri bhavani amman nagar 2',
      'sri bhavani amman nagar',
      'kpn sri bhavani amman nagar',
      'sri bhavai amman nagar ii',
      'sri bhavai amman nagar',
      'bhavani amman nagar',
    ],
  },
  {
    label: 'KPN Marvel Township',
    srd: '6b267f35a4dfa009268be0c1',
    aliases: ['kpn marvel township', 'marvel township'],
  },
  {
    label: 'Blue Meadows',
    srd: '6b267f67a2e3a9d9900020d6',
    aliases: ['blue meadows', 'kpn blue meadows'],
  },
  {
    label: 'AVP Kanagam Nagar',
    srd: '6b267f87f7794dda2ac39588',
    aliases: ['avp kanagam nagar', 'kanagam nagar', 'avp kangam nagar', 'kangam nagar'],
  },
  {
    label: 'KPN Prime Town',
    srd: '6b267fa6a2e3a9d6ff0023b8',
    aliases: ['kpn prime town', 'prime town'],
  },
  {
    label: 'Lenid',
    srd: '6b267fc3f7794dd903c396d1',
    aliases: ['lenid', 'kpn lenid', 'le nid', 'kpn le nid'],
  },
  {
    label: 'DGM Monika',
    srd: '6b267fe581171745a1b2716b',
    aliases: ['dgm monika', 'dgm monica', 'dgm monica residency', 'dgm monika residency'],
  },
];

const EXCLUDED_SOURCE_KEYWORDS = [
  'career',
  'joint development',
  'joint_dev',
  'investor',
  'channel partner',
  'nri',
  'industrial',
];

export function normalizeProjectKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function isExcludedLeadSource(enquiry) {
  const source = String(enquiry?.source || '').toLowerCase();
  const projectName = String(enquiry?.projectName || '').toLowerCase();

  return EXCLUDED_SOURCE_KEYWORDS.some(
    (keyword) => source.includes(keyword) || projectName.includes(keyword)
  );
}

export function matchSrdFromProjectName(projectNameOrSlug) {
  const normalized = normalizeProjectKey(projectNameOrSlug);
  if (!normalized) return null;

  for (const rule of PROJECT_SRD_RULES) {
    if (rule.aliases.some((alias) => normalized === alias || normalized.includes(alias))) {
      return rule.srd;
    }
  }

  return null;
}

export async function resolveProjectSrd(enquiry) {
  let dbProject = null;

  try {
    if (enquiry?.projectId) {
      dbProject = await Project.findByPk(enquiry.projectId, {
        attributes: ['id', 'name', 'slug', 'sellDoSrd'],
      });
    } else if (enquiry?.projectName) {
      dbProject = await Project.findOne({
        where: { name: String(enquiry.projectName).trim() },
        attributes: ['id', 'name', 'slug', 'sellDoSrd'],
      });
    }
  } catch (err) {
    console.warn('[Sell.do] Project lookup skipped:', err.message);
  }

  if (dbProject?.sellDoSrd && String(dbProject.sellDoSrd).trim()) {
    return String(dbProject.sellDoSrd).trim();
  }

  return (
    matchSrdFromProjectName(enquiry?.projectName) ||
    matchSrdFromProjectName(dbProject?.name) ||
    matchSrdFromProjectName(dbProject?.slug) ||
    null
  );
}

export function buildSellDoParams(enquiry, { apiKey, srd }) {
  const params = new URLSearchParams();
  params.set('api_key', apiKey);
  params.set('sell_do[form][lead][name]', String(enquiry?.name || '').trim());
  params.set('sell_do[form][lead][phone]', String(enquiry?.phone || '').trim());

  const email = String(enquiry?.email || '').trim();
  if (email) {
    params.set('sell_do[form][lead][email]', email);
  }

  params.set('sell_do[campaign][srd]', srd);

  const unitDetails = [
    enquiry?.block ? `Block: ${enquiry.block}` : '',
    enquiry?.floor ? `Floor: ${enquiry.floor}` : '',
    enquiry?.unitNumber ? `Unit: ${enquiry.unitNumber}` : '',
    enquiry?.unitType ? `Type: ${enquiry.unitType}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const noteParts = [
    enquiry?.projectName ? `Project: ${String(enquiry.projectName).trim()}` : '',
    enquiry?.source ? `Form: ${String(enquiry.source).trim()}` : '',
    unitDetails ? `Unit Details: ${unitDetails}` : '',
    enquiry?.message ? `Message: ${String(enquiry.message).trim()}` : '',
  ].filter(Boolean);

  if (noteParts.length > 0) {
    params.set('sell_do[form][note][content]', noteParts.join(' | '));
  }

  const isChatbot = String(enquiry?.source || '').toLowerCase().includes('chatbot');
  params.set('sell_do[analytics][utm_source]', 'Website');
  params.set('sell_do[analytics][utm_campaign]', 'Website');
  params.set('sell_do[analytics][campaign_name]', 'Website');
  params.set('sell_do[analytics][utm_medium]', isChatbot ? 'chatbot' : 'Website');
  if (enquiry?.source) {
    params.set('sell_do[analytics][utm_content]', String(enquiry.source).trim());
  }

  return params;
}

export class SellDoNotificationProvider {
  async sendLeadNotification(enquiry) {
    dotenv.config({ override: true });

    const enabled = String(process.env.SELL_DO_ENABLED || 'true').toLowerCase() !== 'false';
    const apiKey = String(process.env.SELL_DO_API_KEY || '').trim();
    const endpoint = String(process.env.SELL_DO_ENDPOINT || DEFAULT_SELL_DO_ENDPOINT).trim();

    if (!enabled || !apiKey) {
      return false;
    }

    if (isExcludedLeadSource(enquiry)) {
      console.log(`[Sell.do] Skipping excluded form source "${enquiry?.source || enquiry?.projectName}"`);
      return false;
    }

    const srd = await resolveProjectSrd(enquiry);
    if (!srd) {
      console.log(
        `[Sell.do] Skipping lead "${enquiry?.name}" — no SRD mapped for project "${enquiry?.projectName || 'General'}"`
      );
      return false;
    }

    const params = buildSellDoParams(enquiry, { apiKey, srd });

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
        signal: AbortSignal.timeout(10000),
      });

      const responseText = await response.text();
      if (!response.ok) {
        console.warn(`[Sell.do Error] HTTP ${response.status} for SRD ${srd}: ${responseText.slice(0, 300)}`);
        return false;
      }

      console.log(
        `[Sell.do Lead Synced] "${enquiry?.name}" -> Project "${enquiry?.projectName || 'N/A'}" (SRD: ${srd})`
      );
      return true;
    } catch (err) {
      console.warn(`[Sell.do Request Failed] SRD ${srd}: ${err.message}`);
      return false;
    }
  }
}

export default SellDoNotificationProvider;
