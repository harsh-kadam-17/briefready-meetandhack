import type { SamplePreset } from '../types/brief';

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'ps-example',
    title: 'PS Example',
    badge: '1-liner',
    description: 'The classic vague request that triggers 5 blocked assumptions.',
    text: 'Build a modern website quickly.',
  },
  {
    id: 'whatsapp-chat',
    title: 'Messy WhatsApp Chat',
    badge: 'Casual Chat',
    description: '3–4 casual lines full of vague terms and unstated owners.',
    text: `hey can u make a simple landing page for our cafe asap?
needs to look clean and modern, maybe a menu section + contact form
budget is tight so keep it fast and mobile friendly
let me know when u can start, we'll sort photos later`,
  },
  {
    id: 'client-email',
    title: 'Detailed Client Email',
    badge: 'Mixed Scope',
    description: 'Explicit pages, dates, and budget — with missing content owner & DoD.',
    text: `Subject: New Website for Verde Studio

Hi team, we need a 4-page marketing website (Home, About, Services, Contact) built before October 15, 2026.
The Contact page must include an inquiry form that sends submissions to hello@verdestudio.example.
We want the design to feel clean and trustworthy, with fast page load times.
Budget is capped at $4,500. Please confirm next steps and launch requirements.`,
  },
];
