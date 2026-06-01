'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Clock, Users, Scissors, Navigation, Heart, Share2, Phone, MapPin, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import LocationPicker from '@/components/LocationPicker'
import { loadUserLocation, openDirections as openMapsDirections, haversineKm } from '@/lib/locations'

function openDirections(lat, lng, label = '', userLoc = null) {
  openMapsDirections({ lat, lng, label, userLat: userLoc?.lat, userLng: userLoc?.lng })
}

function formatDistance(km) {
  if (km == null) return null
  if (km < 1) return `${Math.round(km * 1000)} m`
  return `${km.toFixed(1)} km`
}

function timeAgo(iso) {
  if (!iso) return ''
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return `${Math.floor(diff)}s ago`
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`
  return `${Math.floor(diff/86400)}d ago`
}

export default function SalonPage() {
  const { slug } = useParams()
  const router = useRouter()
  const [salon, setSalon] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isFav, setIsFav] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [lightbox, setLightbox] = useState(null)
  const [userLoc, setUserLoc] = useState(null)
  const [pickerOpen, setPickerOpen] = useState(false)

  const load = useCallback(async (showSpinner=false) => {
    if (showSpinner) setRefreshing(true)
    try {
      const r = await fetch(`/api/salons/slug/${slug}`)
      const d = await r.json()
      if (r.ok) {
        setSalon(d.salon)
        document.title = `${d.salon.name} — Live Waiting Time | SalonDekho`
      } else {
        setSalon(null)
      }
    } finally { setLoading(false); setRefreshing(false) }
  }, [slug])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    const iv = setInterval(() => load(), 4000)
    return () => clearInterval(iv)
  }, [load])

  // Load cached user location
  useEffect(() => {
    setUserLoc(loadUserLocation())
  }, [])

  const onPickedLocation = (loc) => setUserLoc(loc)

  const distanceKm = (salon && userLoc && typeof salon.latitude === 'number' && typeof salon.longitude === 'number')
    ? haversineKm(userLoc.lat, userLoc.lng, salon.latitude, salon.longitude)
    : null

  useEffect(() => {
    if (!salon) return
    try {
      const ids = JSON.parse(localStorage.getItem('sd_favorites') || '[]')
      setIsFav(ids.includes(salon.id))
    } catch {}
  }, [salon])

  const toggleFav = () => {
    if (!salon) return
    let ids = []
    try { ids = JSON.parse(localStorage.getItem('sd_favorites') || '[]') } catch {}
    if (ids.includes(salon.id)) { ids = ids.filter(i => i !== salon.id); setIsFav(false); toast.success('Removed from favorites') }
    else { ids.push(salon.id); setIsFav(true); toast.success('Saved to favorites') }
    localStorage.setItem('sd_favorites', JSON.stringify(ids))
  }

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: salon.name, text: `Live waiting time at ${salon.name}`, url })
      else { await navigator.clipboard.writeText(url); toast.success('Link copied to clipboard') }
    } catch {}
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-yellow-500" size={32}/></div>
  if (!salon) return (
    <div className="min-h-screen flex items-center justify-center flex-col gap-4">
      <p className="text-neutral-400">Salon not found</p>
      <Button asChild><Link href="/">Back home</Link></Button>
    </div>
  )

  const wait = salon.estimated_wait_minutes
  const unavailable = salon.active_barbers <= 0

  return (
    <main className="min-h-screen">
      <nav className="sticky top-0 z-30 glass border-b border-white/5">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.push('/')} className="text-neutral-300"><ArrowLeft size={16} className="mr-1"/>Back</Button>
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-300 to-yellow-600 flex items-center justify-center text-black"><Scissors size={14}/></div>
            <span className="font-bold tracking-tight">Salon<span className="gold-text">Dekho</span></span>
          </Link>
          <Button variant="ghost" size="icon" onClick={() => load(true)}><RefreshCw size={16} className={refreshing ? 'animate-spin' : ''}/></Button>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-6">
          <div className="flex items-center gap-2 text-xs text-neutral-400 mb-2">
            <span className="pulse-dot"/>
            <span>Live • Updated {timeAgo(salon.updated_at)}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{salon.name}</h1>
          <div className="mt-2 flex items-start gap-2 text-neutral-400"><MapPin size={16} className="mt-0.5 shrink-0"/><span>{salon.address}</span></div>
          {distanceKm != null && (
            <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-xs font-medium">
              <Navigation size={12}/> {formatDistance(distanceKm)} from {userLoc.label || 'your location'}
            </div>
          )}
          {distanceKm == null && (
            <button onClick={() => setPickerOpen(true)} className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-neutral-900 border border-neutral-700 hover:border-yellow-500/40 text-neutral-300 text-xs font-medium">
              <MapPin size={12}/> Set your location to see distance
            </button>
          )}
          {salon.phone && <div className="mt-2 flex items-center gap-2 text-neutral-400"><Phone size={16}/><a href={`tel:${salon.phone}`} className="hover:text-white">{salon.phone}</a></div>}
        </div>

        {/* Big wait time card */}
        <Card className="bg-gradient-to-br from-neutral-900 to-black gold-border overflow-hidden mb-6">
          <CardContent className="p-8 text-center">
            <div className="text-xs uppercase tracking-widest text-neutral-400 mb-2">Estimated Wait Time</div>
            {unavailable ? (
              <div className="text-3xl font-bold text-red-400">Currently unavailable</div>
            ) : (
              <div className="text-6xl md:text-7xl font-bold gold-text">~{wait} <span className="text-2xl text-neutral-400 font-medium">min</span></div>
            )}
            <div className="mt-3 text-sm text-neutral-500">
              {salon.waiting_customers} waiting • {salon.serving_customers} in chair • {salon.active_barbers} active barber{salon.active_barbers===1?'':'s'}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatBox label="Waiting" value={salon.waiting_customers} icon={<Users size={18}/>} highlight/>
          <StatBox label="Being Served" value={salon.serving_customers} icon={<Scissors size={18}/>}/>
          <StatBox label="Active Barbers" value={salon.active_barbers} icon={<Users size={18}/>}/>
          <StatBox label="Avg Haircut" value={`${salon.average_haircut_duration}m`} icon={<Clock size={18}/>}/>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button size="lg" onClick={() => openDirections(salon.latitude, salon.longitude, salon.name, userLoc)} className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold flex-1 min-w-[200px]">
            <Navigation size={16} className="mr-2"/>Get Directions
          </Button>
          <Button size="lg" variant="outline" onClick={toggleFav} className={`border-neutral-700 ${isFav?'bg-yellow-500/10 text-yellow-400 border-yellow-500/30':''}`}>
            <Heart size={16} className={`mr-2 ${isFav?'fill-current':''}`}/>{isFav ? 'Saved' : 'Save as Favorite'}
          </Button>
          <Button size="lg" variant="outline" onClick={share} className="border-neutral-700">
            <Share2 size={16} className="mr-2"/>Share
          </Button>
        </div>

        {salon.images && salon.images.length > 0 && (
          <div className="mt-10">
            <h2 className="text-lg font-semibold mb-3">Photos</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {salon.images.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setLightbox(img.data)}
                  className="aspect-[4/3] rounded-xl overflow-hidden border border-neutral-800 bg-neutral-900 hover:border-yellow-500/50 transition-colors"
                >
                  <img src={img.data} alt="Salon photo" className="w-full h-full object-cover"/>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-10 text-xs text-neutral-500 text-center">
          Wait time is calculated as <span className="text-neutral-300">(waiting / active barbers) × avg haircut duration</span>. Updates live from the salon's dashboard.
        </div>
      </div>

      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <img src={lightbox} alt="Salon" className="max-w-full max-h-full rounded-xl"/>
        </div>
      )}

      <LocationPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onPicked={onPickedLocation}
        currentLabel={userLoc?.label}
      />
    </main>
  )
}

function StatBox({ label, value, icon, highlight }) {
  return (
    <div className={`rounded-xl p-4 ${highlight?'bg-yellow-500/10 border border-yellow-500/30':'bg-neutral-900/60 border border-neutral-800'}`}>
      <div className="flex items-center gap-2 text-xs text-neutral-400 mb-1">{icon}{label}</div>
      <div className={`text-2xl font-bold ${highlight?'text-yellow-400':''}`}>{value}</div>
    </div>
  )
}
