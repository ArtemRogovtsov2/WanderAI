/**
 * Legal texts (EN, template). Replace with counsel-approved versions.
 */

export const LEGAL_DOC_META = {
  'user-agreement': {
    title: 'User agreement',
    updated: '28 Mar 2026',
  },
  terms: {
    title: 'Platform rules',
    updated: '28 Mar 2026',
  },
  privacy: {
    title: 'Privacy policy',
    updated: '28 Mar 2026',
  },
  organizers: {
    title: 'Terms for tour organizers',
    updated: '28 Mar 2026',
  },
}

/** @param {string[]} lines */
function p(lines) {
  return lines.join('\n')
}

export const LEGAL_SECTIONS = {
  'user-agreement': [
    {
      h: '1. General',
      body: p([
        'This User Agreement governs use of the WanderAI web platform (the “Platform”) that hosts information about tours in Kyrgyzstan and provides access to an AI chat.',
        'The Platform is not a tour operator by default: the travel product contract is between the traveler and the relevant tour organizer unless the parties agree otherwise.',
        'By using the Platform you confirm that you are of legal age in your jurisdiction and accept the documents in the Legal section.',
      ]),
    },
    {
      h: '2. Account and roles',
      body: p([
        'You may register as a traveler (client) or as a tour organizer. Profile data must be accurate; the account owner is responsible for unauthorized access.',
      ]),
    },
    {
      h: '3. AI chat',
      body: p([
        'AI answers are informational and suggestive. Prices, terms and availability must be confirmed with the organizer. The Platform does not guarantee completeness of generated text.',
      ]),
    },
    {
      h: '4. Limitation of liability',
      body: p([
        'The Platform is provided “as is”. To the maximum extent allowed by law, we disclaim liability for indirect loss, connectivity issues, and third parties (including organizers and payment services).',
      ]),
    },
    {
      h: '5. Changes',
      body: p([
        'We may update documents; the current date is shown in each document. Continued use after changes means acceptance where permitted by law.',
      ]),
    },
  ],
  terms: [
    {
      h: '1. Purpose',
      body: p([
        'WanderAI lists tours from different organizers in Kyrgyzstan and helps match options with an AI chat.',
        'Prohibited: breaking the law, misleading content, hacking, abusing the service with automated load, fraud.',
      ]),
    },
    {
      h: '2. Content and moderation',
      body: p([
        'Organizers are responsible for tour descriptions, photos and promises. The Platform may hide or remove content that breaks the rules or when required by authorities.',
      ]),
    },
    {
      h: '3. Booking and contact',
      body: p([
        '“Book” and “Contact organizer” start communication with the organizer. Payment, cancellation and refund terms follow the organizer’s offer and/or a separate client contract.',
        'A licensed payment provider, escrow until deal conditions are met, and automatic platform fee (CPA) under a public offer and/or organizer agreement are planned in future versions when contracts with the payment provider exist, and (separate agreements) bank integrations, MBank, and installment/pay-in-parts products. International GDS/flight inventory (e.g. Amadeus) are not in the near-term scope. Until then, payment is usually direct between traveler and organizer unless agreed otherwise.',
      ]),
    },
    {
      h: '4. Fees',
      body: p([
        'The Platform may charge fees for listing tours and AI tools for organizers as shown under “For organizers” and in the organizer agreement (percent of price and/or minimum KGS).',
      ]),
    },
  ],
  privacy: [
    {
      h: '1. Data we process',
      body: p([
        'Name, contacts (email, phone), role, UI preferences, AI chat text (for support and improvement), technical data (IP, cookies, device).',
      ]),
    },
    {
      h: '2. Purposes',
      body: p([
        'Account, tour discovery, contact with organizers, analytics and security, contracts and legal duties.',
      ]),
    },
    {
      h: '3. Third parties',
      body: p([
        'Contact data may be sent to the organizer on booking or contact. Hosting and analytics vendors process data as needed to run the Platform.',
      ]),
    },
    {
      h: '4. Your rights',
      body: p([
        'You may request access, correction or erasure of personal data (subject to law). Use the Contacts page for requests.',
      ]),
    },
  ],
  organizers: [
    {
      h: '1. Organizer status',
      body: p([
        'By registering as an organizer you confirm you may offer tourism services under the laws of the Kyrgyz Republic (or your registered country, if otherwise agreed).',
      ]),
    },
    {
      h: '2. Listings',
      body: p([
        'A tour card must be truthful: price, duration, route, meals, inclusions, cancellation (if any). Do not post misleading offers.',
      ]),
    },
    {
      h: '3. Platform commission',
      body: p([
        'Commission and any subscription depend on the organizer plan you select (indicative: Start — about 12% on sales with no monthly fee; Pro — about 7% plus subscription; Business — negotiated for high volume). Exact figures, currency, and when fees apply (publish, booking, client payment) are set out in the public offer and/or organizer agreement and in the dashboard.',
        'Minimum fees or flat amounts for short trips may also be stated in the offer. Your chosen plan does not change fees until updated agreement or site notice.',
      ]),
    },
    {
      h: '4. AI for organizers',
      body: p([
        'AI tools (routes, pricing, copy) are part of a paid plan: subscription or built into the listing commission. Unpaid use may be limited.',
      ]),
    },
    {
      h: '5. Client claims',
      body: p([
        'Disputes on quality, safety and refunds are between client and organizer. The Platform can mediate only per support rules, not as a court.',
      ]),
    },
  ],
}
