import { hiring, profile } from '@/data/profile'
import { projects } from '@/data/projects'
import { servicePlans, retainerPlans } from '@/data/services'
import { NextResponse } from 'next/server'

export const dynamic = 'force-static'

export async function GET() {
  return NextResponse.json({
    developer: profile,
    hiring,
    currency: 'AUD',
    services: servicePlans.map(plan => ({
      ...plan,
      url: `${profile.website}/#${plan.id}`,
    })),
    retainers: retainerPlans.map(plan => ({
      ...plan,
      url: `${profile.website}/#${plan.id}`,
    })),
    projects,
    links: {
      guide: `${profile.website}/llms.txt`,
      experience: `${profile.website}/#work`,
    },
    lastUpdated: new Date().toISOString(),
  })
}
