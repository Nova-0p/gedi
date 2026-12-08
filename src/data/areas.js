// Places a person can choose as "where I am" without sharing live GPS.
// Coordinates are approximate on purpose — गedi never needs a home address.
export const AREAS = [
  { id: 'cyber-hub', name: 'Cyber Hub', city: 'Gurugram', lat: 28.495, lng: 77.089 },
  { id: 'sector-29', name: 'Sector 29', city: 'Gurugram', lat: 28.4686, lng: 77.064 },
  { id: 'galleria', name: 'Galleria Market', city: 'Gurugram', lat: 28.4672, lng: 77.0817 },
  { id: 'golf-course-road', name: 'Golf Course Road', city: 'Gurugram', lat: 28.4423, lng: 77.101 },
  { id: 'sohna-road', name: 'Sohna Road', city: 'Gurugram', lat: 28.413, lng: 77.042 },
  { id: 'hauz-khas', name: 'Hauz Khas', city: 'New Delhi', lat: 28.5535, lng: 77.194 },
]

// The demo starts here.
export const DEFAULT_AREA = AREAS[0]

// The radius steps offered on the Discover page, in km.
export const RADIUS_STEPS = [1, 2, 5, 10, 20, 50]
