import { areas } from './areas'
import { rescue } from '../features/paws/data'
import { parish } from '../features/church/data'
import type { Layer, MapItem } from './listings'

// Public venue references checked 20 December 2026. Never infer an event, opening
// time, affiliation or available stock from a directory entry. Coordinates are
// approximate OSM venue or neighbourhood points, in longitude/latitude order.
const diocese = 'https://www.bangalorearchdiocese.org/parish-directory'
const festiveGuide =
  'https://www.thomascook.in/blog/india-holidays/christmas-celebrations-in-bangalore/'
const seasonal = 'Seasonal venue. Check the current Christmas programme before visiting.'
const programme = 'Community venue. Check the programme and entry requirements.'
const church = 'Check Christmas service times directly with the parish.'
const care = 'Contact the centre before visiting. Appointments may be required.'

function place(
  id: string,
  layer: Layer,
  title: string,
  area: string,
  source: string,
  note: string,
  point = areas[area],
): MapItem {
  return { id, layer, title, area, source, href: source, note, point }
}
function parishPin(id: string, title: string, area: string, point?: [number, number]) {
  return place(id, 'churches', title, area, diocese, church, point)
}

export const directory: readonly MapItem[] = [
  place(
    'forum-south',
    'celebrations',
    'Forum South Bengaluru',
    'Konanakunte Cross',
    'https://www.forummalls.in/pages/christmas-with-forum',
    seasonal,
    [77.563, 12.889],
  ),
  place(
    'orion-gateway',
    'celebrations',
    'Orion Mall • Brigade Gateway',
    'Rajajinagar',
    festiveGuide,
    seasonal,
    [77.557, 13.012],
  ),
  place(
    'phoenix-city',
    'celebrations',
    'Phoenix Marketcity',
    'Mahadevapura',
    festiveGuide,
    seasonal,
    [77.696, 12.999],
  ),
  place(
    'mall-asia',
    'celebrations',
    'Phoenix Mall of Asia',
    'Byatarayanapura',
    festiveGuide,
    seasonal,
    [77.5905, 13.071],
  ),

  place(
    'bic',
    'community',
    'Bangalore International Centre',
    'Domlur',
    'https://bangaloreinternationalcentre.org/events/list/',
    programme,
    [77.6353, 12.9669],
  ),
  place(
    'creative-circus',
    'community',
    'Bangalore Creative Circus',
    'Yeswanthpur',
    'https://www.blrcreativecircus.com/',
    programme,
    [77.5484, 13.0138],
  ),
  place(
    'jagriti',
    'community',
    'Jagriti Theatre',
    'Varthur Road, Whitefield',
    'https://www.jagrititheatre.com/frequently-asked-questions',
    programme,
    [77.7408, 12.9576],
  ),
  place(
    'science-gallery',
    'community',
    'Science Gallery Bengaluru',
    'Sanjaynagar',
    'https://bengaluru.sciencegallery.com/visit-science-gallery-bengaluru',
    programme,
    [77.586, 13.0268],
  ),
  place(
    'prestige-arts',
    'community',
    'Prestige Centre for Performing Arts',
    'Konanakunte Cross',
    'https://pcpa.co.in/',
    programme,
    [77.563, 12.889],
  ),

  {
    ...place('stmarks', 'churches', parish.name, 'MG Road', parish.url, church, [77.6004, 12.976]),
    href: '#church',
  },
  parishPin('basilica', 'St. Mary’s Basilica', 'Shivajinagar', [77.6043, 12.9844]),
  parishPin('holy-rosary', 'Holy Rosary Church', 'Yelahanka'),
  parishPin('christ-king', 'Christ the King Church', 'Malleswaram'),
  parishPin('epiphany', 'Christha Prabhalaya Epiphany Church', 'Jayanagar'),
  parishPin('holy-family', 'Holy Family Church', 'Ramamurthy Nagar'),
  parishPin('lourdes-east', 'Our Lady of Lourdes Church', 'Whitefield'),
  parishPin('lourdes-west', 'Our Lady of Lourdes Church', 'Kumbalagodu'),
  parishPin('fathima-east', 'Our Lady of Fathima Church', 'Hoskote'),
  parishPin('fatima-north', 'Our Lady of Fatima Church', 'Jalahalli'),
  parishPin('paul', 'St. Paul Church', 'Nagasandra'),
  parishPin(
    'francis-sales',
    'St. Francis de Sales Church',
    'Hebbagodi, Electronic City',
    [77.6813, 12.8321],
  ),
  parishPin('anthony', 'St. Anthony’s Church', 'Kodati'),
  parishPin('john-britto', 'St. John the Britto Church', 'Laggere'),

  place('cupa', 'shelters', rescue.name, rescue.area, rescue.url, care),
  place(
    'cupa-adoption',
    'shelters',
    'CUPA Second Chance Adoption Centre',
    'Dommasandra',
    rescue.url,
    care,
    [77.752, 12.8835],
  ),
  place('cupa-seniors', 'shelters', 'CUPA Geriatric Centre', 'Mylappanahalli', rescue.url, care),
  place(
    'cupa-hospital',
    'shelters',
    'CUPA Small Animal Specialty Hospital',
    'RT Nagar',
    rescue.url,
    care,
  ),
  place(
    'care',
    'shelters',
    'Charlie’s Animal Rescue Centre (CARE)',
    'Mitaganahalli',
    'https://www.charlies-care.com/contact-us',
    care,
  ),
  place(
    'pfa',
    'shelters',
    'PfA Wildlife Rescue & Conservation Centre',
    'Kengeri',
    'https://www.pfawildlifehospital.org/contact-us',
    'Wildlife care. Contact the rescue team for guidance before travelling.',
  ),

  place(
    'cartman',
    'feeding',
    'CARTMAN • Food donations',
    'Koramangala',
    'https://www.cartmanhospital.in/donate-supplies',
    'Pet food and supply drop-off. Check the current list of accepted items.',
  ),
  place(
    'water',
    'feeding',
    'Water for Voiceless',
    'New Thippasandra',
    'https://waterforvoiceless.org/contact-us/',
    'Water bowl programme contact. Arrange a pickup location first. This pin does not indicate a public tap.',
    [77.6537, 12.9737],
  ),
  place(
    'sarvoham',
    'feeding',
    'Sarvoham • Shelter food support',
    'JP Nagar 8th Phase',
    'https://sarvoham.org/',
    'Contact the shelter to confirm current food needs and delivery location.',
    [77.581, 12.8657],
  ),
]
