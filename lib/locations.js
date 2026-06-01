// Popular Indian cities used as fallback when GPS is blocked / denied
export const POPULAR_CITIES = [
  { name: 'Mumbai',     state: 'MH', lat: 19.0760, lng: 72.8777 },
  { name: 'Navi Mumbai',state: 'MH', lat: 19.0330, lng: 73.0297 },
  { name: 'Pune',       state: 'MH', lat: 18.5204, lng: 73.8567 },
  { name: 'Delhi',      state: 'DL', lat: 28.6139, lng: 77.2090 },
  { name: 'Bangalore',  state: 'KA', lat: 12.9716, lng: 77.5946 },
  { name: 'Hyderabad',  state: 'TG', lat: 17.3850, lng: 78.4867 },
  { name: 'Chennai',    state: 'TN', lat: 13.0827, lng: 80.2707 },
  { name: 'Kolkata',    state: 'WB', lat: 22.5726, lng: 88.3639 },
  { name: 'Ahmedabad',  state: 'GJ', lat: 23.0225, lng: 72.5714 },
  { name: 'Jaipur',     state: 'RJ', lat: 26.9124, lng: 75.7873 },
  { name: 'Lucknow',    state: 'UP', lat: 26.8467, lng: 80.9462 },
  { name: 'Chandigarh', state: 'CH', lat: 30.7333, lng: 76.7794 },
]

const LS_KEY = 'sd_user_location_v1'

export function saveUserLocation(loc) {
  // loc: { lat, lng, label, source: 'gps'|'city'|'manual' }
  try { localStorage.setItem(LS_KEY, JSON.stringify({ ...loc, ts: Date.now() })) } catch {}
}

export function loadUserLocation() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return null
    const v = JSON.parse(raw)
    if (typeof v?.lat !== 'number' || typeof v?.lng !== 'number') return null
    return v
  } catch { return null }
}

export function clearUserLocation() {
  try { localStorage.removeItem(LS_KEY) } catch {}
}

// Wrap navigator.geolocation in a Promise with timeout
export function getCurrentPositionAsync(options = {}) {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation not supported in this browser'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000, ...options }
    )
  })
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => d * Math.PI / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)**2
  return 2 * R * Math.asin(Math.sqrt(a))
}

// Open the right map app for directions based on user agent
export function openDirections({ lat, lng, label = '', userLat = null, userLng = null }) {
  if (typeof window === 'undefined') return
  const ua = navigator.userAgent
  const isIOS = /iPad|iPhone|iPod/.test(ua)
  if (isIOS) {
    let url = `https://maps.apple.com/?daddr=${lat},${lng}`
    if (userLat != null && userLng != null) url += `&saddr=${userLat},${userLng}`
    if (label) url += `&q=${encodeURIComponent(label)}`
    window.open(url, '_blank', 'noopener')
  } else {
    let url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    if (userLat != null && userLng != null) url += `&origin=${userLat},${userLng}`
    if (label) url += `&destination_place_id=&travelmode=driving`
    window.open(url, '_blank', 'noopener')
  }
}
