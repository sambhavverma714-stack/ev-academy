type FigureSpec = { type: string; title?: string; caption?: string };

export function figureForPost(post: { title: string; slug: string; tags?: string[] }): FigureSpec | null {
  const hay = `${post.slug} ${post.title} ${(post.tags||[]).join(' ')}`.toLowerCase();
  if (/(certificate|verify|verification|credential)/.test(hay)) {
    return { type: 'certificate-verify', title: 'How certificate verification works', caption: 'Get the certificate details, open the EV Academy verify page, and confirm the result' };
  }
  if (/(charging|charger|ac\b|dc\b|evse)/.test(hay)) {
    return { type: 'charging-ac-dc', title: 'AC vs DC charging (high level)', caption: 'AC charging uses the onboard charger; DC fast charging supplies DC to the battery through the vehicle interface' };
  }
  if (/(motor|inverter|drive|powertrain|regenerative)/.test(hay)) {
    return { type: 'ev-power-flow', title: 'EV power flow (high level)', caption: 'Battery pack supplies energy to the inverter, which drives the electric motor' };
  }
  if (/(safety|ppe|hazard|lockout|briefing|near-miss|housekeeping|stop-and-ask)/.test(hay)) {
    return { type: 'safety-icons', title: 'Safety reminders (training overview)', caption: 'PPE,Follow procedure,Check status,Ask for help' };
  }
  if (/(learning-path|study-plan|assessment|retake|notes|revision|enrol|account|dashboard|career|interview|talent|internship|job-description)/.test(hay)) {
    return { type: 'learning-path', title: 'EV Academy learning path', caption: 'Enrol, study lessons, take the assessment, book a lab session if needed, then receive your certificate' };
  }
  if (/(battery|bms|thermal|state-of-health|state-of-charge|range)/.test(hay)) {
    return { type: 'ev-power-flow', title: 'EV energy flow (high level)', caption: 'The battery pack stores energy and supplies it through the power electronics to the drive system' };
  }
  // default
  return { type: 'learning-path', title: 'EV Academy learning path', caption: 'Enrol, study lessons, take the assessment, book a lab session if needed, then receive your certificate' };
}
