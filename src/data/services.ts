export interface ServicePlan {
  id: string
  name: string
  startingPrice: number
  currency: 'AUD'
  timeline: string
  description: string
  features: string[]
  popular?: boolean
}

export interface RetainerPlan {
  id: string
  name: string
  pricePerMonth: number
  currency: 'AUD'
  hoursPerMonth: number
  description: string
  features: string[]
}

export const servicePlans: ServicePlan[] = [
  {
    id: 'landing-page',
    name: 'Landing Page',
    startingPrice: 800,
    currency: 'AUD',
    timeline: '1–2 weeks',
    description: 'A custom, mobile-first page for a product launch or service business, with search optimisation and a contact form or call to action.',
    features: [
      'Custom design (no templates)',
      'Mobile-first, responsive',
      'SEO-optimised',
      'Contact form or CTA integration',
      'Deployed to Vercel',
    ],
  },
  {
    id: 'web-app',
    name: 'Web App',
    startingPrice: 3500,
    currency: 'AUD',
    timeline: '4–8 weeks',
    description: 'A Next.js application for customers or staff, with user accounts, a Supabase database and APIs for your workflows.',
    features: [
      'Next.js 15 + React 19',
      'User authentication (Supabase Auth)',
      'Database design & integration',
      'REST or Server Actions API',
      'Deployed & production-ready',
    ],
    popular: true,
  },
  {
    id: 'web3',
    name: 'Web3 Projects',
    startingPrice: 3000,
    currency: 'AUD',
    timeline: '3–6 weeks',
    description: 'A React or Next.js frontend that lets users connect a wallet, read EVM smart contract data and submit transactions.',
    features: [
      'Smart contract integration (EVM)',
      'Wallet connection (MetaMask, WalletConnect)',
      'React/Next.js DApp UI',
      'On-chain data reading & transactions',
      'Deployed DApp on Vercel',
    ],
  },
  {
    id: 'mvp',
    name: 'MVP Build',
    startingPrice: 5000,
    currency: 'AUD',
    timeline: '6–12 weeks',
    description: 'Scope and launch a first version of your product, with authentication, integrations, automated deployment and 30 days of post-launch support.',
    features: [
      'Discovery & scope definition',
      'Full-stack implementation',
      'Auth, DB, integrations',
      'CI/CD pipeline',
      '30-day post-launch support',
    ],
  },
]

export const retainerPlans: RetainerPlan[] = [
  {
    id: 'retainer-starter',
    name: 'Starter Retainer',
    pricePerMonth: 1500,
    currency: 'AUD',
    hoursPerMonth: 20,
    description: 'Feature development and bug fixes for an existing product, with weekly progress updates.',
    features: [
      '20 hours/month',
      'Feature development & bug fixes',
      'Weekly progress updates',
      'Priority response (24h)',
    ],
  },
  {
    id: 'retainer-growth',
    name: 'Growth Retainer',
    pricePerMonth: 2500,
    currency: 'AUD',
    hoursPerMonth: 40,
    description: 'Ongoing feature development, architecture advice and twice-weekly progress updates for a product team.',
    features: [
      '40 hours/month',
      'Feature development & architecture',
      'Twice-weekly progress updates',
      'Priority response (same day)',
      'Tech stack advisory',
    ],
  },
]
