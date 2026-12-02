export type RoutePath =
  | '/'
  | '/intelligence'
  | '/musica-room'
  | '/privacy'
  | '/community-guidelines'
  | '/terms'
  | '/hotstuff';

export interface NavigateOptions {
  hash?: string;
}

export type NavigateFn = (path: RoutePath, options?: NavigateOptions) => void;

export interface SeoMetadata {
  title: string;
  description: string;
  keywords: string;
  canonical: string;
  ogType: string;
}

export const ROUTE_SEO: Record<RoutePath, SeoMetadata> = {
  '/': {
    title: 'Musica – Musica App, Social Music & Music Discovery in Ireland',
    description:
      'Connecting people musically and socially. Discover what your friends are listening to, express your musical identity, and experience music together.',
    keywords:
      'Musica, Musica App, Musica Ireland, Social Music, Music Discovery, Sound Map, Live Atmosphere, Rhys Kavanagh',
    canonical: 'https://musica.irish/',
    ogType: 'website',
  },
  '/intelligence': {
    title: 'Musica Intelligence – AI-Powered Music Discovery & Safety',
    description:
      'Explore context-aware musical recommendations, deep album lore, historical timelines, and fair community safety insights tailored to your taste.',
    keywords:
      'Musica Intelligence, Music Discovery AI, Context-Aware Music Recommendations, Album Lore, Community Safety',
    canonical: 'https://musica.irish/intelligence',
    ogType: 'article',
  },
  '/musica-room': {
    title: 'Musica Room – Official Release Notes & App Updates',
    description:
      'Read official updates, feature releases, design previews, and Cork studio notes from the creators of Musica.',
    keywords:
      'Musica Room, Release Notes, App Updates, Musica Changelog, iOS TestFlight Updates',
    canonical: 'https://musica.irish/musica-room',
    ogType: 'website',
  },
  '/community-guidelines': {
    title: 'Musica Community Guidelines – Social Music Standards',
    description:
      'Our community standards for sharing music, connecting with friends, and enjoying social listening safely together on Musica.',
    keywords: 'Musica Community Guidelines, Code of Conduct, Social Music Standards, Safety',
    canonical: 'https://musica.irish/community-guidelines',
    ogType: 'website',
  },
  '/privacy': {
    title: 'Musica Privacy Policy – Protecting Your Data',
    description:
      'Learn how Musica protects your personal data, subscriber information, and social music listening activity with privacy by design.',
    keywords: 'Musica Privacy Policy, Data Protection, PII Isolation, Subscriber Privacy',
    canonical: 'https://musica.irish/privacy',
    ogType: 'website',
  },
  '/terms': {
    title: 'Musica Terms of Use – Platform Agreement',
    description:
      'Read the official terms and conditions for using the Musica web app, mobile downloads, and social music services.',
    keywords: 'Musica Terms of Use, Terms and Conditions, Platform Agreement',
    canonical: 'https://musica.irish/terms',
    ogType: 'website',
  },
  '/hotstuff': {
    title: 'Musica Admin Console – Secure Management',
    description: 'Secure administrator dashboard for managing Musica subscribers, campaigns, and releases.',
    keywords: 'Musica Admin Console, Secure Management',
    canonical: 'https://musica.irish/hotstuff',
    ogType: 'website',
  },
};
