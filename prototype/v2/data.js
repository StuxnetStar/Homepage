// ═══════════════════════════════════════════════════════════
// BITCOINOLOGY v2 - People Data with Profile Pictures
// ═══════════════════════════════════════════════════════════
//
// DATA FORMAT:
// {
//   id: string,                  // Unique identifier
//   name: string,                // Display name
//   confidence: number,          // 0-100, affects node size and opacity
//   beliefs: string[],           // Array of belief statements
//   image: string (optional),    // URL to profile picture (square recommended)
//   occupation: string (optional) // Job title / role (shown on ID card)
// }
//
// ═══════════════════════════════════════════════════════════

const PLACEHOLDER_NAMES = [
  'SATOSHI', 'SAYLOR', 'FINNEY', 'SZABO', 'BACK', 'ANDREAS', 'DORSEY',
  'POMP', 'KEISER', 'WOOD', 'NOVOGRATZ', 'WINKLEVOSS', 'DRAPER', 'MCCALEB',
  'HOSKINSON', 'BUTERIN', 'LEE', 'VOORHEES', 'SILBERT', 'ZHAO', 'ARMSTRONG',
  'VITALIK', 'GAVIN', 'ROGER', 'CHARLIE', 'BRIAN', 'CHANGPENG', 'SAM',
  'JUSTIN', 'JIHAN', 'ERIK', 'BARRY', 'TIM', 'ADAM', 'NICK', 'HAL',
  'PIETER', 'WLADIMIR', 'LUKE', 'GREG', 'MATT', 'ALEX', 'JAMESON', 'ANTHONY'
];

// Example with profile pictures (uncomment and add your image URLs)
/*
const EXAMPLE_WITH_IMAGES = [
  {
    id: 'satoshi',
    name: 'SATOSHI NAKAMOTO',
    confidence: 100,
    beliefs: ['Creator of Bitcoin', 'Decentralization'],
    image: '/images/profiles/satoshi.png'  // Path to profile image
  },
  {
    id: 'saylor',
    name: 'MICHAEL SAYLOR',
    confidence: 92,
    beliefs: ['Bitcoin is digital gold'],
    image: 'https://example.com/saylor.jpg'  // Or external URL
  }
];
*/

const PEOPLE_COUNT = 500;

function generatePeopleData(count) {
  const people = [];

  for (let i = 0; i < count; i++) {
    const baseName = PLACEHOLDER_NAMES[i % PLACEHOLDER_NAMES.length];
    const suffix = i < PLACEHOLDER_NAMES.length ? '' : `_${Math.floor(i / PLACEHOLDER_NAMES.length)}`;
    const confidence = Math.pow(Math.random(), 2) * 100;

    people.push({
      id: `person_${i}`,
      name: `${baseName}${suffix}`,
      confidence: confidence,
      beliefs: ['Placeholder belief 1', 'Placeholder belief 2'],
      // image: null  // Add image URL here when you have real data
    });
  }

  return people;
}

const graphData = {
  people: generatePeopleData(PEOPLE_COUNT)
};

console.log(`Generated ${graphData.people.length} people`);
