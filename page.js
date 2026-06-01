'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { MapPin, Search, Clock, Users, Scissors, Navigation, Heart, ArrowRight, Store, ShieldCheck, Sparkles, Loader2, QrCode, X } from 'lucide-react'
import { toast } from 'sonner'
import LocationPicker from '@/components/LocationPicker'
import {
  loadUserLocation,
  clearUserLocation,
  openDirections as openMapsDirections,
  haversineKm,
} from '@/lib/locations'

const HERO_IMG = 'https://images.unsplash.com/photo-1605497788044-5a32c7078486?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzB8MHwxfHNlYXJjaHwxfHxiYXJiZXJzaG9wfGVufDB8fHxibGFja3wxNzgwMTQ1MTQzfDA&ixlib=rb-4.1.0&q=85'

function openDirections(lat, lng, label = '', userLoc = null) {
  openMapsDirections({ lat, lng, label, userLat: userLoc?.lat, userLng: userLoc?.lng })
}

function WaitBadge({ wait, barbers }) {
  if (barbers <= 0) return <Badge variant="destructive" className="font-semibold">Currently unavailable</Badge>
  if (wait === 0) return <Badge className="bg-green-600 hover:bg-green-600">No wait — walk in</Badge>
  if (wait <= 15) return <Badge className="bg-green-600 hover:bg-green-600">~{wait} min wait</Badge>
  if (wait <= 30) return <Badge className="bg-yellow-500 hover:bg-yellow-500 text-black">~{wait} min wait</Badge>
  return <Badge className="bg-red-600 hover:bg-red-600">~{wait} min wait</Badge>
}

function timeAgo(iso) {
  if (!iso) return ''
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return `${Math.floor(diff)}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

function formatDistance(km) {
  if (km == null) return null
  if (km < 1) return `${Math.round(km * 1000)} m`
  return `${km.toFixed(1)} km`
}

function SalonCard({ salon, userLoc = null, isFav = false, onToggleFav }) {
  const distKm = useMemo(() => {
    if (salon.distance_km != null) return salon.distance_km
    if (userLoc && typeof salon.latitude === 'number' && typeof salon.longitude === 'number') {
      return haversineKm(userLoc.lat, userLoc.lng, salon.latitude, salon.longitude)
    }
    return null
  }, [salon.distance_km, salon.latitude, salon.longitude, userLoc])

  return (
    <Card className="bg-neutral-900/60 border-neutral-800 hover:border-yellow-500/40 transition-all overflow-hidden relative">
      {distKm != null && (
        <div className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full bg-black/80 backdrop-blur border border-yellow-500/40 text-yellow-300 text-[11px] font-semibold flex items-center gap-1 shadow-lg">
          <MapPin size={11} />{formatDistance(distKm)}
        </div>
      )}
      {onToggleFav && (
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggleFav(salon.id) }}
          className={`absolute top-3 left-3 z-10 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur border transition-colors ${isFav ? 'bg-yellow-500/20 border-yellow-500/60 text-yellow-300' : 'bg-black/70 border-neutral-700 text-neutral-300 hover:text-yellow-300 hover:border-yellow-500/60'}`}
          title={isFav ? 'Remove from favorites' : 'Save as favorite'}
        >
          <Heart size={14} className={isFav ? 'fill-current' : ''} />
        </button>
      )}
      {salon.images && salon.images.length > 0 ? (
        <Link href={`/salon/${salon.slug}`} className="block aspect-[16/9] bg-neutral-950 overflow-hidden">
          <img src={salon.images[0].data} alt={salon.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
        </Link>
      ) : (
        <Link href={`/salon/${salon.slug}`} className="block aspect-[16/9] bg-gradient-to-br from-neutral-900 to-neutral-950 flex items-center justify-center">
          <Scissors className="text-neutral-700" size={48} />
        </Link>
      )}
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <Link href={`/salon/${salon.slug}`} className="block">
              <h3 className="text-lg font-semibold truncate hover:text-yellow-400">{salon.name}</h3>
            </Link>
            <p className="text-xs text-neutral-400 truncate mt-0.5">{salon.address}</p>
          </div>
          <WaitBadge wait={salon.estimated_wait_minutes ?? 0} barbers={salon.active_barbers} />
        </div>
        <div className="grid grid-cols-3 gap-2 my-4 text-center">
          <div className="rounded-lg bg-black/40 p-2">
            <div className="text-[10px] uppercase tracking-wider text-neutral-500">Waiting</div>
            <div className="text-xl font-bold text-yellow-400">{salon.waiting_customers}</div>
          </div>
          <div className="rounded-lg bg-black/40 p-2">
            <div className="text-[10px] uppercase tracking-wider text-neutral-500">Serving</div>
            <div className="text-xl font-bold">{salon.serving_customers}</div>
          </div>
          <div className="rounded-lg bg-black/40 p-2">
            <div className="text-[10px] uppercase tracking-wider text-neutral-500">Barbers</div>
            <div className="text-xl font-bold">{salon.active_barbers}</div>
          </div>
        </div>
        <div className="flex items-center justify-between text-xs text-neutral-500 mb-3">
          <div className="flex items-center gap-1.5">
            <span className="pulse-dot" />
            <span>Updated {timeAgo(salon.updated_at)}</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm" className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            <Link href={`/salon/${salon.slug}`}>View Details <ArrowRight size={14} className="ml-1" /></Link>
          </Button>
          <Button size="sm" variant="outline" className="border-neutral-700 hover:bg-neutral-800" onClick={() => openDirections(salon.latitude, salon.longitude, salon.name, userLoc)}>
            <Navigation size={14} className="mr-1" />Directions
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

const Home = () => {
  const [salons, setSalons] = useState([])
  const [loading, setLoading] = useState(false)
  const [userLoc, setUserLoc] = useState(null) // { lat, lng, label, source }
  const [pickerOpen, setPickerOpen] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const [searching, setSearching] = useState(false)
  const [favorites, setFavorites] = useState([])
  const [favIds, setFavIds] = useState([])

  const loadNearby = useCallback(async (lat, lng) => {
    setLoading(true)
    try {
      const url = (lat != null && lng != null) ? `/api/salons/nearby?lat=${lat}&lng=${lng}` : `/api/salons/nearby`
      const r = await fetch(url)
      const d = await r.json()
      setSalons(d.salons || [])
    } catch (e) {
      toast.error('Failed to load salons')
    } finally {
      setLoading(false)
    }
  }, [])

  const refreshFavorites = useCallback(async (ids) => {
    if (!ids?.length) { setFavorites([]); return }
    try {
      const r = await fetch('/api/salons/by-ids', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      })
      const d = await r.json()
      setFavorites(d.salons || [])
    } catch {}
  }, [])

  // On mount: restore saved location + load nearby + favorites
  useEffect(() => {
    const saved = loadUserLocation()
    if (saved) {
      setUserLoc(saved)
      loadNearby(saved.lat, saved.lng)
    } else {
      loadNearby()
    }
    try {
      const ids = JSON.parse(localStorage.getItem('sd_favorites') || '[]')
      setFavIds(ids)
      refreshFavorites(ids)
    } catch {}
  }, [loadNearby, refreshFavorites])

  // Auto-refresh nearby salons every 5s
  useEffect(() => {
    const iv = setInterval(() => {
      if (userLoc) loadNearby(userLoc.lat, userLoc.lng); else loadNearby()
    }, 5000)
    return () => clearInterval(iv)
  }, [userLoc, loadNearby])

  const onLocationPicked = (loc) => {
    setUserLoc(loc)
    loadNearby(loc.lat, loc.lng)
  }

  const clearLocation = () => {
    clearUserLocation()
    setUserLoc(null)
    loadNearby()
    toast.success('Location cleared')
  }

  const onSearch = async (e) => {
    e?.preventDefault?.()
    if (!searchQ.trim()) { loadNearby(userLoc?.lat, userLoc?.lng); return }
    setSearching(true)
    try {
      const r = await fetch(`/api/salons/search?q=${encodeURIComponent(searchQ)}`)
      const d = await r.json()
      setSalons(d.salons || [])
    } finally { setSearching(false) }
  }

  const toggleFav = (salonId) => {
    let ids = []
    try { ids = JSON.parse(localStorage.getItem('sd_favorites') || '[]') } catch {}
    if (ids.includes(salonId)) {
      ids = ids.filter(i => i !== salonId)
      toast.success('Removed from favorites')
    } else {
      ids.push(salonId)
      toast.success('Saved to favorites ❤️')
    }
    localStorage.setItem('sd_favorites', JSON.stringify(ids))
    setFavIds(ids)
    refreshFavorites(ids)
  }

  return (
    <main className="min-h-screen">
      {/* Nav */}
      <nav className="sticky top-0 z-30 glass border-b border-white/5">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-yellow-300 to-yellow-600 flex items-center justify-center text-black"><Scissors size={18} /></div>
            <span className="font-bold text-lg tracking-tight">Salon<span className="gold-text">Dekho</span></span>
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="text-neutral-300 hover:text-white">
              <Link href="/owner"><Store size={16} className="mr-1.5" />For Salon Owners</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="container mx-auto px-4 pt-12 pb-10 md:pt-20 md:pb-16 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs bg-yellow-500/10 text-yellow-400 border border-yellow-500/30 mb-5">
              <Sparkles size={12} /> Live queue from {salons.length || '6'}+ salons near you
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-[1.05]">
              Find nearby salons and<br />
              <span className="gold-text">check live waiting times</span>
            </h1>
            <p className="mt-5 text-neutral-400 text-lg max-w-xl">Know the queue before your haircut. Stop guessing, stop waiting — walk in when you can sit right down.</p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => setPickerOpen(true)} className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold h-12 px-6">
                <MapPin className="mr-2" size={16} />
                {userLoc ? 'Change Location' : 'Use My Location'}
              </Button>
              <Button size="lg" variant="outline" onClick={() => document.getElementById('search-box')?.focus()} className="border-neutral-700 hover:bg-neutral-900 h-12 px-6">
                <Search className="mr-2" size={16} /> Search Salons
              </Button>
            </div>

            {/* Active location chip */}
            {userLoc && (
              <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-900 border border-yellow-500/30 text-xs">
                <MapPin size={12} className="text-yellow-400" />
                <span className="text-neutral-300">
                  Showing salons near <span className="text-yellow-300 font-semibold">{userLoc.label || 'your location'}</span>
                </span>
                <button onClick={clearLocation} className="ml-1 text-neutral-500 hover:text-white" title="Clear location">
                  <X size={12} />
                </button>
              </div>
            )}

            <form onSubmit={onSearch} className="mt-6 flex gap-2 max-w-xl">
              <Input id="search-box" placeholder="Search by salon name, area, locality or city" value={searchQ} onChange={e => setSearchQ(e.target.value)} className="h-12 bg-neutral-900/70 border-neutral-800 focus-visible:ring-yellow-500" />
              <Button type="submit" disabled={searching} className="h-12 bg-white text-black hover:bg-neutral-200">{searching ? <Loader2 className="animate-spin" size={16} /> : 'Search'}</Button>
            </form>

            <div className="mt-8 flex items-center gap-6 text-xs text-neutral-500">
              <div className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-yellow-500" /> No login needed</div>
              <div className="flex items-center gap-1.5"><Clock size={14} className="text-yellow-500" /> Updated live</div>
              <div className="flex items-center gap-1.5"><Heart size={14} className="text-yellow-500" /> Save favorites</div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-yellow-500/30 via-yellow-700/10 to-transparent blur-3xl rounded-full" />
            <div className="relative rounded-3xl overflow-hidden gold-border">
              <img src={HERO_IMG} alt="Premium barbershop" className="w-full h-[420px] md:h-[520px] object-cover" />
              <div className="absolute bottom-4 left-4 right-4 glass rounded-2xl p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-yellow-500 flex items-center justify-center text-black"><Clock /></div>
                <div className="flex-1">
                  <div className="text-xs text-neutral-400">{salons[0]?.name || 'Royal Salon Panvel'}</div>
                  <div className="text-base font-semibold">~{salons[0]?.estimated_wait_minutes ?? 33} min wait • {salons[0]?.waiting_customers ?? 4} in queue</div>
                </div>
                <span className="pulse-dot" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Favorites */}
      {favorites.length > 0 && (
        <section className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-2 mb-4">
            <Heart className="text-yellow-500 fill-yellow-500" size={20} />
            <h2 className="text-2xl font-bold">My Favorite Salons</h2>
            <Badge variant="outline" className="border-yellow-500/40 text-yellow-300 ml-1">{favorites.length}</Badge>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {favorites.map(s => (
              <SalonCard key={`fav-${s.id}`} salon={s} userLoc={userLoc} isFav={true} onToggleFav={toggleFav} />
            ))}
          </div>
        </section>
      )}

      {/* Nearby */}
      <section className="container mx-auto px-4 py-10">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold">{userLoc ? 'Salons near you' : (searchQ ? `Results for "${searchQ}"` : 'Popular salons')}</h2>
            <p className="text-sm text-neutral-500 mt-1">{userLoc ? `Sorted by distance from ${userLoc.label || 'your location'}` : 'Tap “Use My Location” for personalized results'}</p>
          </div>
          {loading && <Loader2 className="animate-spin text-yellow-500" />}
        </div>
        {salons.length === 0 && !loading && (
          <div className="text-center py-16 text-neutral-500">No salons found. Try a different search.</div>
        )}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {salons.map(s => (
            <SalonCard key={s.id} salon={s} userLoc={userLoc} isFav={favIds.includes(s.id)} onToggleFav={toggleFav} />
          ))}
        </div>
      </section>

      {/* CTA for owners */}
      <section className="container mx-auto px-4 py-16">
        <div className="relative overflow-hidden rounded-3xl gold-border bg-gradient-to-br from-neutral-900 to-black p-8 md:p-12">
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-yellow-500/10 rounded-full blur-3xl" />
          <div className="relative max-w-2xl">
            <Badge className="bg-yellow-500 text-black hover:bg-yellow-500 mb-4">For Salon Owners</Badge>
            <h2 className="text-3xl md:text-4xl font-bold">Bring more walk-ins. Manage your queue in seconds.</h2>
            <p className="mt-4 text-neutral-400">Get a public page, a QR code for your shop window, and a one-tap dashboard to keep your live wait time accurate.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
                <Link href="/owner">Get my salon page <ArrowRight size={16} className="ml-1" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-neutral-700">
                <Link href="/owner"><QrCode size={16} className="mr-2" />See QR demo</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-xs text-neutral-500">
        <div>Built with <span className="text-yellow-500">✨</span> SalonDekho · Check salon waiting time before you go.</div>
        <div className="mt-2 flex items-center justify-center gap-4 text-[11px] text-neutral-600">
          <a href="/owner" className="hover:text-neutral-300 transition">For Salon Owners</a>
          <span>·</span>
          <a href="/admin" className="hover:text-neutral-300 transition">Admin</a>
        </div>
      </footer>

      <LocationPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onPicked={onLocationPicked}
        currentLabel={userLoc?.label}
      />
    </main>
  )
}

function App() { return <Home /> }
export default App
