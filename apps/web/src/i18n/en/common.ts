import type { LineColor, ModelShape } from '@anytimegear/core'
import { plural } from '../format.ts'

const lines: Record<LineColor, string> = { yellow: 'Yellow', sky: 'Sky blue', blue: 'Blue', lime: 'Lime', red: 'Red' }
const shapes: Record<ModelShape, string> = {
  basketball: 'Basketball', 'soccer-ball': 'Football', football: 'American football', 'tennis-racket': 'Tennis racket',
  skis: 'Skis and poles', snowboard: 'Snowboard', helmet: 'Snow helmet', kayak: 'Kayak', paddleboard: 'Paddleboard',
  surfboard: 'Surfboard', tent: 'Tent', backpack: 'Backpack', bike: 'Mountain bike', skateboard: 'Skateboard',
}

/** Words used in more than one area. */
export const common = {
  meta: {
    title: 'AnytimeGear · Sports gear rental by the day',
    description: 'Rent sports gear by the day: court, snow, water, trail and wheels. Check availability for your dates, reserve online and pay at pickup.',
  },
  language: 'Language',

  cancel: 'Cancel',
  save: 'Save',
  saveChanges: 'Save changes',
  delete: 'Delete',
  edit: 'Edit',
  add: 'Add',
  create: 'Create',
  close: 'Close',
  dismiss: 'Dismiss',
  retry: 'Try again',
  back: 'Back',
  apply: 'Apply',
  remove: 'Remove',
  show: 'Show',
  hide: 'Hide',
  search: 'Search',
  clearAll: 'Clear all',
  optional: 'optional',
  loading: 'Loading',
  today: 'Today',
  total: 'Total',
  perDay: 'per day',
  somethingWrong: 'Something went wrong. Try again.',
  didNotLoad: 'That did not load',

  /** "1 item" / "3 items": pieces of gear. */
  itemCount: (n: number) => plural('en', n, { one: 'item', other: 'items' }),
  /** "1 unit" / "3 units": copies of one product. */
  unitCount: (n: number) => plural('en', n, { one: 'unit', other: 'units' }),

  quantity: 'Quantity',
  oneFewer: 'One fewer',
  oneMore: 'One more',

  dates: 'Dates',
  chooseDates: 'Choose dates',
  clearDates: 'Clear dates',
  /** The dates button once a period is chosen. */
  periodWithDays: (period: string, days: string) => `${period} · ${days}`,
  calendarFor: (label: string) => `${label}: calendar`,
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  pickFirstDay: 'Pick the first day',
  pickLastDay: 'Now pick the last day (same day for a one-day rental)',

  /* Navigation shared by the header, the footer and empty states. */
  allGear: 'All gear',
  browseGear: 'Browse gear',
  goHome: 'Go to the home page',
  myRentals: 'My rentals',
  staffDesk: 'Staff desk',
  signIn: 'Sign in',
  signOut: 'Sign out',
  about: 'About',

  /** Court line colour names. */
  lines,
  /** 3D model names. */
  shapes,
}
