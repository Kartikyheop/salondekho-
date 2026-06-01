export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => d * Math.PI / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)**2
  return 2 * R * Math.asin(Math.sqrt(a))
}

export function publicSalon(s) {
  if (!s) return null
  return {
    id: s._id,
    slug: s.slug,
    name: s.name,
    owner_name: s.owner_name,
    phone: s.phone,
    address: s.address,
    latitude: s.latitude,
    longitude: s.longitude,
    active_barbers: s.active_barbers || 0,
    average_haircut_duration: s.average_haircut_duration || 30,
    waiting_customers: s.waiting_customers || 0,
    serving_customers: s.serving_customers || 0,
    images: Array.isArray(s.images) ? s.images : [],
    updated_at: s.updated_at,
    created_at: s.created_at,
    suspended: !!s.suspended,
  }
}
