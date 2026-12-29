export const dynamic = 'force-dynamic';
import { HomePage } from '@gitroom/frontend/components/marketing/home.page';
import { Metadata } from 'next';

const title = 'Mejora Social | One calendar for every channel';
const description =
  'Plan, schedule, approve, and publish Facebook, Instagram, Threads, X, YouTube, LinkedIn, and Google Business Profile from one workspace.';

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.FRONTEND_URL || 'https://social.techmejora.in'
  ),
  title,
  description,
  openGraph: {
    title,
    description,
    url: '/',
    siteName: 'Mejora Social',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/mejora-social-logo.png',
        alt: 'Mejora Social',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title,
    description,
    images: ['/mejora-social-logo.png'],
  },
};

export default function Page() {
  return <HomePage />;
}
