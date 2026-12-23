export interface Member {
  id: string
  login: string
  admin: boolean
  name: string
  roles: string[]
  area: string
  languages: string[]
  interests: string[]
  time: string
  budget: number | null
  diet: string
  accessible: boolean
  notify: boolean
  student: boolean
  zone: string
  radius: number
  skills: string[]
  volunteer: boolean
  buddy: boolean
  adapt: boolean
  quiet: boolean
  lowMobility: boolean
  coat: string
}
interface Entry {
  id: string
  parent: string
  owner: string
  created: number
}
interface Person {
  id: string
  name: string
}
export interface Seat extends Entry {
  status: string
  group: boolean
  name: string
}
export interface Gathering extends Entry {
  title: string
  kind: string
  when: number
  price: number
  capacity: number
  groupSize: number
  venue: string
  area: string
  address: string
  instructions: string
  meeting: string
  diet: string[]
  languages: string[]
  interests: string[]
  accessible: boolean
  church: boolean
  source: string
  point?: [number, number]
  waitlist: boolean
  eligibility: string
  ownerName: string
  verified: boolean
  own: boolean
  available: number
  active: boolean
  seat?: Seat
  status: string
  km: number | null
  time: string
  score: number
  recommended: boolean
  reasons: string[]
  eligible: boolean
  stale: boolean
  confirmed: number
  groupMembers: Person[]
  attendees: Seat[]
}
interface Pledge extends Entry {
  status: string
  amount: number
  name: string
}
export interface Animal extends Entry {
  animal: string
  description?: string
  area: string
  observed: number
  condition: string
  task: string
  item: string
  amount: number
  priority: number
  urgent: boolean
  manual?: number
  reviewed: boolean
  hidden: boolean
  status: string
  km: number | null
  eligible: boolean
  own: boolean
  assigned: boolean
  hasPrimary: boolean
  helping: boolean
  worker?: string
  helpers: number
  stock: number
  promised: number
  supplied: number
  pledge?: Pledge
  pledges?: Pledge[]
  duplicates?: { id: string; description: string }[]
  timeline?: { message: string; name: string; at: number; photo?: string }[]
}
export interface Resource extends Entry {
  title: string
  area: string
  kind: string
  source: string
  point?: [number, number]
  item: string
  stock: number
  status: string
}
interface Review extends Entry {
  name: string
  status: string
  photo?: string
  note?: string
  evidence: string
  expires?: number
  reviewer?: string
}
interface Report extends Entry {
  kind: string
  target: string
  reason: string
  photo?: string
  status: string
  note?: string
}
interface Notice extends Entry {
  message: string
  read: boolean
}
interface Door extends Entry {
  day: number
  year: number
  variant: number
  challenge: string
  reflection: string
  photo?: string
  status: string
}
export interface State {
  me: Member | null
  features: { pipAI: boolean }
  events: Gathering[]
  cases: Animal[]
  resources: Resource[]
  weather: null | { at: number; rain: number; feels: number }
  notices: Notice[]
  contacts: (Entry & { name: string; incoming: boolean; status: string; other: string })[]
  bookmarks: string[]
  pledges: Pledge[]
  progress: Door[]
  calendar: { year: number; unlocked: number }
  scores: (Entry & { best: number; rounds: number })[]
  reports: Report[]
  verifications: Review[]
  blocks: Person[]
  social: Entry[]
  checkins: (Entry & { state: string; at: number })[]
  metrics?: Record<string, number | null>
  exchanges: {
    id: string
    title: string
    host: boolean
    count: number
    budget?: number
    joined: boolean
    recipient?: string
    drawn: boolean
  }[]
}
export type Payload = Record<string, unknown>
