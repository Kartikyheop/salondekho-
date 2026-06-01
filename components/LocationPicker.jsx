'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MapPin, Navigation, Loader2, X, Building2 } from 'lucide-react'
import { toast } from 'sonner'
import { POPULAR_CITIES, getCurrentPositionAsync, saveUserLocation } from '@/lib/locations'

export default function LocationPicker({ open, onOpenChange, onPicked, currentLabel }) {
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('cities') // 'cities' | 'coords'
  const [manualLat, setManualLat] = useState('')
  const [manualLng, setManualLng] = useState('')

  const tryGps = async () => {
    setBusy(true)
    try {
      const { lat, lng } = await getCurrentPositionAsync()
      const loc = { lat, lng, label: 'Your current location', source: 'gps' }
      saveUserLocation(loc)
      onPicked?.(loc)
      toast.success('Location set to your current position')
      onOpenChange(false)
    } catch (e) {
      const msg = e?.code === 1
        ? 'Permission denied. Pick a city below instead.'
        : (e?.code === 2 ? 'Position unavailable. Pick a city below instead.'
          : (e?.code === 3 ? 'Timed out. Pick a city below instead.'
            : (e?.message || 'GPS unavailable. Pick a city below.')))
      toast.error(msg)
      setTab('cities')
    } finally { setBusy(false) }
  }

  const pickCity = (c) => {
    const loc = { lat: c.lat, lng: c.lng, label: c.name, source: 'city' }
    saveUserLocation(loc)
    onPicked?.(loc)
    toast.success(`Showing salons near ${c.name}`)
    onOpenChange(false)
  }

  const useManual = () => {
    const la = parseFloat(manualLat), ln = parseFloat(manualLng)
    if (isNaN(la) || isNaN(ln) || la < -90 || la > 90 || ln < -180 || ln > 180) {
      toast.error('Enter valid latitude (-90..90) and longitude (-180..180)')
      return
    }
    const loc = { lat: la, lng: ln, label: `${la.toFixed(3)}, ${ln.toFixed(3)}`, source: 'manual' }
    saveUserLocation(loc)
    onPicked?.(loc)
    toast.success('Custom location set')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-neutral-950 border-neutral-800 text-white max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin size={18} className="text-yellow-400"/> Set your location
          </DialogTitle>
          <DialogDescription className="text-neutral-400">
            We sort salons by distance from you. Pick GPS, a city, or enter coordinates.
            {currentLabel && (
              <span className="block mt-1 text-yellow-400 text-xs">Current: {currentLabel}</span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* GPS */}
          <Button
            onClick={tryGps}
            disabled={busy}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold h-12 justify-start"
          >
            {busy ? <Loader2 className="animate-spin mr-2" size={16}/> : <Navigation className="mr-2" size={16}/>}
            Use my GPS location (most accurate)
          </Button>

          <div className="text-[11px] text-neutral-500 -mt-2">
            If GPS is blocked (e.g. in a preview iframe), pick a city below.
          </div>

          {/* Tab switch */}
          <div className="flex gap-1 p-1 rounded-lg bg-neutral-900 border border-neutral-800 w-fit">
            <button
              onClick={() => setTab('cities')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${tab==='cities'?'bg-neutral-800 text-white':'text-neutral-400 hover:text-white'}`}
            >
              <Building2 size={12} className="inline mr-1"/>Popular cities
            </button>
            <button
              onClick={() => setTab('coords')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${tab==='coords'?'bg-neutral-800 text-white':'text-neutral-400 hover:text-white'}`}
            >
              Enter coordinates
            </button>
          </div>

          {tab === 'cities' && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {POPULAR_CITIES.map(c => (
                <button
                  key={c.name}
                  onClick={() => pickCity(c)}
                  className="text-left px-3 py-2.5 rounded-lg border border-neutral-800 hover:border-yellow-500/50 hover:bg-neutral-900 transition-colors"
                >
                  <div className="font-medium text-sm">{c.name}</div>
                  <div className="text-[10px] text-neutral-500">{c.state}</div>
                </button>
              ))}
            </div>
          )}

          {tab === 'coords' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Latitude (e.g. 19.0760)"
                  value={manualLat}
                  onChange={e => setManualLat(e.target.value)}
                  className="bg-neutral-900 border-neutral-800"
                />
                <Input
                  placeholder="Longitude (e.g. 72.8777)"
                  value={manualLng}
                  onChange={e => setManualLng(e.target.value)}
                  className="bg-neutral-900 border-neutral-800"
                />
              </div>
              <Button onClick={useManual} variant="outline" className="border-neutral-700 w-full">
                Use these coordinates
              </Button>
              <p className="text-[11px] text-neutral-500">
                Tip: long-press on Google Maps to copy lat/lng of any location.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
