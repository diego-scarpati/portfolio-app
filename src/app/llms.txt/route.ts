import { hiring, profile } from '@/data/profile'
import { projects } from '@/data/projects'
import { retainerPlans, servicePlans } from '@/data/services'

export const dynamic = 'force-static'

export function GET() {
  const { website } = profile
  const prices = new Intl.NumberFormat('en-AU')
  const guide = [
    `# ${profile.name} — ${profile.title}`,
    '',
    `> ${profile.description}`,
    '',
    `Diego takes on freelance projects, contract work and monthly retainers for Australian businesses. ${profile.background}`,
    '',
    `Core skills include ${profile.skills.join(', ')}.`,
    '',
    '## Project packages and monthly retainers',
    '',
    ...servicePlans.map(plan =>
      `- [${plan.name} from ${plan.currency} ${prices.format(plan.startingPrice)} (${plan.timeline})](${website}/#${plan.id}) — ${plan.description}`
    ),
    ...retainerPlans.map(plan =>
      `- [${plan.name} at ${plan.currency} ${prices.format(plan.pricePerMonth)}/month (${plan.hoursPerMonth} hours/month)](${website}/#${plan.id}) — ${plan.description}`
    ),
    `- [Service catalogue and hiring details in JSON](${website}/api/services) — Deliverables, technologies, project examples and contact details.`,
    '',
    '## Selected work',
    '',
    ...projects.map(project => `- [${project.title}](${project.url}) — ${project.brief}`),
    '',
    '## Request a quote or discuss contract work',
    '',
    `- [Send a project brief](${hiring.projectBriefUrl}) — ${hiring.briefGuidance}`,
    `- [Email Diego at ${profile.contact}](${hiring.emailUrl}) — Diego responds to project inquiries ${hiring.responseTime}.`,
    `- [Contact Diego on WhatsApp](${hiring.whatsAppUrl})`,
    '',
    '## Optional',
    '',
    `- [Engineering experience](${website}/#work)`,
    `- [Download Diego’s résumé (DOCX)](${profile.resume})`,
    `- [LinkedIn profile](${profile.linkedin})`,
    `- [GitHub profile](${profile.github})`,
    '',
  ].join('\n')

  return new Response(guide, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
