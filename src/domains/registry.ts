import { DOMAIN_IDS, type DomainId } from './ids.js';
import type { DomainProfile } from './types.js';
import { softwareProfile } from './software.js';
import { webProfile } from './web.js';
import { frontendProfile } from './frontend.js';
import { backendProfile } from './backend.js';
import { applicationProfile } from './application.js';
import { designProfile } from './design.js';
import { animationProfile } from './animation.js';
import { motionProfile } from './motion.js';
import { threedProfile } from './threed.js';
import { imageProfile } from './image.js';
import { videoProfile } from './video.js';
import { generalProfile } from './general.js';

export const DOMAIN_PROFILES: Record<DomainId, DomainProfile> = {
  software: softwareProfile,
  web: webProfile,
  frontend: frontendProfile,
  backend: backendProfile,
  application: applicationProfile,
  design: designProfile,
  animation: animationProfile,
  motion: motionProfile,
  '3d': threedProfile,
  image: imageProfile,
  video: videoProfile,
  general: generalProfile,
};

const DOMAIN_ALIASES: Record<string, DomainId> = {
  app: 'application',
  application: 'application',
  website: 'web',
  'web-development': 'web',
  'software-engineering': 'software',
  'front-end': 'frontend',
  'frontend-development': 'frontend',
  'back-end': 'backend',
  api: 'backend',
  ui: 'design',
  ux: 'design',
  'ui-ux': 'design',
  'ui/ux': 'design',
  three: '3d',
  threejs: '3d',
  'three.js': '3d',
  webgl: '3d',
  '3d-development': '3d',
  'image-generation': 'image',
  'video-generation': 'video',
  'motion-design': 'motion',
  'general-purpose': 'general',
};

export function isDomainId(value: string): value is DomainId {
  return (DOMAIN_IDS as readonly string[]).includes(value);
}

export function resolveDomain(value: string): DomainId | undefined {
  const normalized = value.trim().toLowerCase();
  if (isDomainId(normalized)) return normalized;
  return DOMAIN_ALIASES[normalized];
}

export function getDomainProfile(id: DomainId): DomainProfile {
  return DOMAIN_PROFILES[id];
}

export function listDomainProfiles(): DomainProfile[] {
  return DOMAIN_IDS.map((id) => DOMAIN_PROFILES[id]);
}
