import type { State } from '../../api/contracts'
export const languages = ['English', 'हिन्दी · Hindi', 'ಕನ್ನಡ · Kannada']
export const locales = ['en-IN', 'hi-IN', 'kn-IN']
export const phrases = [
  ['Find a free dinner', 'मुफ़्त भोजन खोजें', 'ಉಚಿತ ಊಟ ಹುಡುಕಿ'],
  ['Show church services', 'चर्च की सेवाएँ दिखाएं', 'ಚರ್ಚ್ ಸೇವೆಗಳನ್ನು ತೋರಿಸಿ'],
  ['Show animals needing food', 'भूखे जानवर दिखाएं', 'ಆಹಾರ ಬೇಕಾದ ಪ್ರಾಣಿಗಳನ್ನು ತೋರಿಸಿ'],
]
const routes = [
  [
    /church|service|mass|चर्च|प्रार्थना|ಗಿರಿಜಾ|ಚರ್ಚ್/,
    'church',
    ['Church listings', 'चर्च की सूची', 'ಚರ್ಚ್ ಪಟ್ಟಿ'],
  ],
  [
    /animal|dog|paw|puppy|shelter|जानवर|कुत्त|पशु|प्राणी|ಪ್ರಾಣಿ|ನಾಯಿ/,
    'paws',
    ['Animal care', 'पशु सेवा', 'ಪ್ರಾಣಿ ಸೇವೆ'],
  ],
  [
    /dinner|meal|eat|table|celebrat|event|food|gather|lunch|भोजन|खाना|उत्सव|दावत|ಊಟ|ಹಬ್ಬ|ಆಹಾರ|ಕೂಟ/,
    'table',
    ['Gatherings', 'समारोह', 'ಕೂಟಗಳು'],
  ],
  [
    /friend|buddy|companion|lonely|café|comfort|साथी|अकेला|दोस्त|ಸ್ನೇಹ|ಏಕಾಂಗಿ/,
    'cafe',
    ['Comfort Check', 'साथी खोजें', 'ಸಂಗಾತಿ ಹುಡುಕಿ'],
  ],
  [/game|play|arcade|खेल|ಆಟ/, 'arcade', ['Arcade', 'खेल', 'ಆಟಗಳು']],
  [
    /advent|kindness|calendar|कैलेंडर|दयालु|ದಯೆ|ಕ್ಯಾಲೆಂಡರ್/,
    'advent',
    ['Advent', 'कैलेंडर', 'ಕ್ಯಾಲೆಂಡರ್'],
  ],
  [
    /safety|safe|report|invitation|verification|सुरक्षा|निमंत्रण|सुरक्षित|ಸುರಕ್ಷ|ಆಮಂತ್ರಣ/,
    'safety',
    ['Town Hall', 'नगर भवन', 'ಪುರಭವನ'],
  ],
  [/map|city|नक्श|ಮಾನಚಿತ್ರ|ನಕ್ಷೆ/, 'map', ['Bengaluru map', 'बेंगलुरु का नक्शा', 'ಬೆಂಗಳೂರು ನಕ್ಷೆ']],
  [/village|गाँव|गांव|ಗ್ರಾಮ/, 'village', ['Village', 'गाँव', 'ಗ್ರಾಮ']],
] as const
export function interpret(input: string, i: number, s: State) {
  const q = input.toLowerCase(),
    match = routes.find(([pattern]) => pattern.test(q))
  if (
    /^(?:hi|hello|hey|how are you(?: doing)?|how's it going|what's up|good morning|good evening|namaste|नमस्ते|ನಮಸ್ಕಾರ)[.!?,\s]*$/u.test(
      q.trim(),
    )
  )
    return {
      response: [
        "I'm here and ready to help. Ask me to find a dinner, check church services or explore the village.",
        'मैं मदद के लिए यहाँ हूँ। मुफ्त भोजन, चर्च सेवाओं या पशु सहायता के बारे में पूछें।',
        'ನಾನು ಸಹಾಯಕ್ಕೆ ಇಲ್ಲಿದ್ದೇನೆ. ಉಚಿತ ಊಟ, ಚರ್ಚ್ ಸೇವೆಗಳು ಅಥವಾ ಪ್ರಾಣಿಗಳ ಆರೈಕೆಯ ಬಗ್ಗೆ ಕೇಳಿ.',
      ][i],
      route: '',
      name: '',
    }
  if (!match)
    return {
      response: [
        'Try “Find a free dinner”, “Church services”, “Animal care” or a village destination.',
        'भोजन, चर्च, पशु सेवा या खेल के बारे में पूछें।',
        'ಊಟ, ಚರ್ಚ್, ಪ್ರಾಣಿ ಸೇವೆ ಅಥವಾ ಆಟಗಳ ಬಗ್ಗೆ ಕೇಳಿ.',
      ][i],
      route: '',
      name: '',
    }
  const [, page, names] = match
  let route: string = page
  const name = names[i]
  let response = [name + ' is ready to explore.', name + ' खोलें।', name + ' ತೆರೆಯಿರಿ.'][i]
  if (page === 'table' || page === 'church') {
    const free = /free|मुफ्त|मुफ़्त|निःशुल्क|ಉಚಿತ/.test(q)
    const dinner = page === 'table' && /dinner|ರಾತ್ರಿ|रात/.test(q)
    const near = /near|nearby|close by|पास|नज़दीक|ಹತ್ತಿರ/.test(q)
    if (near && !s.me?.area)
      return {
        response: [
          'Set an approximate locality and optional budget in your profile or use the listing filters.',
          'प्रोफ़ाइल या फ़िल्टर में अपना इलाका और बजट चुनें।',
          'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಅಥವಾ ಫಿಲ್ಟರ್‌ನಲ್ಲಿ ಪ್ರದೇಶ ಮತ್ತು ಬಜೆಟ್ ಆಯ್ಕೆಮಾಡಿ.',
        ][i],
        route: page + (free ? '?free=1' : ''),
        name,
      }
    const list = s.events
      .filter(
        (e) =>
          e.active &&
          e.church === (page === 'church') &&
          (!near || (e.km != null && e.km <= (s.me?.radius ?? 15))) &&
          (!free || e.price === 0) &&
          (!dinner || e.kind === 'Dinner') &&
          e.available > 0 &&
          e.eligible &&
          (!s.me || page === 'church' || e.recommended) &&
          (!e.church || !e.stale),
      )
      .sort((a, b) => b.score - a.score)
    if (list.length) {
      const first = list[0]
      response =
        name +
        ' · ' +
        list.length +
        ' · ' +
        first.title +
        ' · ' +
        new Date(first.when).toLocaleString(locales[i], { timeZone: 'Asia/Kolkata' }) +
        ' IST' +
        (first.km == null ? '' : ' · ' + first.km + ' km') +
        (i === 0 && first.reasons.length ? ' · ' + first.reasons.join(', ') : '')
      route += '?event=' + first.id + (free ? '&free=1' : '') + (dinner ? '&kind=Dinner' : '')
    } else {
      response = (
        page === 'church'
          ? [
              'No matching upcoming service has been confirmed. Check the parish schedule.',
              'आगामी सेवा की पुष्टि नहीं हुई। चर्च से समय जाँचें।',
              'ಮುಂದಿನ ಸೇವೆ ದೃಢಪಟ್ಟಿಲ್ಲ. ಚರ್ಚ್ ವೇಳಾಪಟ್ಟಿ ಪರಿಶೀಲಿಸಿ.',
            ]
          : [
              'No matching gatherings with seats yet.',
              'अभी कोई उपयुक्त सीट उपलब्ध नहीं है।',
              'ಸದ್ಯ ಹೊಂದುವ ಕೂಟಗಳಲ್ಲಿ ಆಸನಗಳಿಲ್ಲ.',
            ]
      )[i]
      if (free) route += '?free=1'
      if (dinner) route += (free ? '&' : '?') + 'kind=Dinner'
    }
  } else if (page === 'paws') {
    const food = /food|hungry|feed|भूख|खाना|ಆಹಾರ|ಹಸಿವ/.test(q)
    response =
      name +
      ' · ' +
      ['Open cases', 'खुले मामले', 'ತೆರೆದ ಪ್ರಕರಣಗಳು'][i] +
      ' · ' +
      s.cases.filter(
        (c) =>
          !c.hidden &&
          !['MERGED', 'RESOLVED', 'CANCELLED'].includes(c.status) &&
          (!food || c.condition === 'Needs food'),
      ).length
    route += food ? '?food' : '?tasks'
  }
  return { route, name, response }
}
