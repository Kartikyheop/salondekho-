'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Scissors, LogOut, Plus, Minus, Play, Check, X, Users, Clock, MapPin, QrCode, Download, Printer, Loader2, ExternalLink, Copy, Locate, Image as ImageIcon, Upload, Trash2, Lock, CreditCard, ShieldCheck, Calendar, AlertCircle, Share2, Scan } from 'lucide-react'
import { toast } from 'sonner'
import { QRCodeCanvas } from 'qrcode.react'

export default function OwnerDashboard() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [salon, setSalon] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [baseUrl, setBaseUrl] = useState('')

  useEffect(() => { setBaseUrl(window.location.origin) }, [])

  const load = useCallback(async () => {
    try {
      const me = await fetch('/api/auth/me').then(r=>r.json())
      if (!me.user) { router.replace('/owner'); return }
      setUser(me.user)
      const sd = await fetch('/api/owner/salon').then(r=>r.json())
      setSalon(sd.salon)
    } finally { setLoading(false) }
  }, [router])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (!salon) return
    const iv = setInterval(() => fetch('/api/owner/salon').then(r=>r.json()).then(d => setSalon(d.salon)), 4000)
    return () => clearInterval(iv)
  }, [salon?.id])

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.replace('/')
  }

  const doAction = async (action) => {
    setBusy(true)
    try {
      const r = await fetch('/api/owner/queue', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ action })})
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Failed')
      setSalon(d.salon)
    } catch (e) { toast.error(e.message) }
    finally { setBusy(false) }
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-yellow-500" size={32}/></div>

  return (
    <main className="min-h-screen">
      <nav className="sticky top-0 z-30 glass border-b border-white/5 no-print">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-300 to-yellow-600 flex items-center justify-center text-black"><Scissors size={14}/></div>
            <span className="font-bold tracking-tight">Salon<span className="gold-text">Dekho</span></span>
            <Badge variant="outline" className="ml-2 border-yellow-500/30 text-yellow-400 text-[10px]">OWNER</Badge>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-400 hidden md:inline">{user?.email}</span>
            <Button variant="ghost" size="sm" onClick={logout}><LogOut size={14} className="mr-1"/>Logout</Button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-6 max-w-5xl">
        {!salon ? (
          <CreateSalonForm onCreated={(s) => setSalon(s)}/>
        ) : !salon.subscription_active ? (
          <PaywallBlock salon={salon} setSalon={setSalon} userEmail={user?.email}/>
        ) : (
          <SalonDashboard salon={salon} setSalon={setSalon} baseUrl={baseUrl} busy={busy} doAction={doAction}/>
        )}
      </div>
    </main>
  )
}

function CreateSalonForm({ onCreated }) {
  const [form, setForm] = useState({
    name: '', owner_name: '', phone: '', address: '',
    latitude: '', longitude: '', active_barbers: 2, average_haircut_duration: 30,
  })
  const [loading, setLoading] = useState(false)
  const [locLoading, setLocLoading] = useState(false)

  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const useLocation = () => {
    if (!navigator.geolocation) { toast.error('Geolocation not supported'); return }
    setLocLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => { upd('latitude', pos.coords.latitude.toFixed(6)); upd('longitude', pos.coords.longitude.toFixed(6)); setLocLoading(false); toast.success('Location captured') },
      () => { setLocLoading(false); toast.error('Could not get location') }
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const r = await fetch('/api/owner/salon', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(form)})
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Failed')
      toast.success('Salon created! Your public page is live.')
      onCreated(d.salon)
    } catch (e) { toast.error(e.message) }
    finally { setLoading(false) }
  }

  return (
    <Card className="gold-border bg-neutral-950/70">
      <CardContent className="p-6 md:p-8">
        <h1 className="text-2xl md:text-3xl font-bold">Create your salon profile</h1>
        <p className="text-sm text-neutral-400 mt-1">Once created, you'll get a public page, unique URL, and QR code instantly.</p>
        <form onSubmit={submit} className="mt-6 grid md:grid-cols-2 gap-4">
          <Field label="Salon Name" value={form.name} onChange={v=>upd('name',v)} placeholder="Royal Salon Panvel" required/>
          <Field label="Owner Name" value={form.owner_name} onChange={v=>upd('owner_name',v)} placeholder="Aakash Patil" required/>
          <Field label="Mobile Number" value={form.phone} onChange={v=>upd('phone',v)} placeholder="+91 98..." required/>
          <Field label="Address" value={form.address} onChange={v=>upd('address',v)} placeholder="Plot 14, Sector 5, Panvel" required className="md:col-span-2"/>
          <div className="md:col-span-2">
            <Button type="button" variant="outline" onClick={useLocation} disabled={locLoading} className="border-yellow-500/30 text-yellow-400">
              {locLoading ? <Loader2 className="animate-spin mr-2" size={14}/> : <Locate size={14} className="mr-2"/>}
              Use my current location
            </Button>
          </div>
          <Field label="Latitude" type="number" step="any" value={form.latitude} onChange={v=>upd('latitude',v)} placeholder="18.9894" required/>
          <Field label="Longitude" type="number" step="any" value={form.longitude} onChange={v=>upd('longitude',v)} placeholder="73.1175" required/>
          <Field label="Active Barbers" type="number" min="1" value={form.active_barbers} onChange={v=>upd('active_barbers',v)} required/>
          <Field label="Average Haircut Duration (mins)" type="number" min="5" value={form.average_haircut_duration} onChange={v=>upd('average_haircut_duration',v)} required/>
          <div className="md:col-span-2 mt-2">
            <Button type="submit" disabled={loading} className="w-full h-12 bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
              {loading ? <Loader2 className="animate-spin" size={16}/> : 'Create Salon & Get QR Code'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function Field({ label, value, onChange, className='', ...rest }) {
  return (
    <div className={className}>
      <label className="text-xs text-neutral-400">{label}</label>
      <Input value={value} onChange={e=>onChange(e.target.value)} {...rest} className="mt-1 bg-neutral-900 border-neutral-800 h-11"/>
    </div>
  )
}

function SalonDashboard({ salon, setSalon, baseUrl, busy, doAction }) {
  const publicUrl = `${baseUrl}/salon/${salon.slug}`
  const wait = salon.estimated_wait_minutes

  const copy = async () => {
    await navigator.clipboard.writeText(publicUrl)
    toast.success('Link copied')
  }

  return (
    <div className="space-y-6">
      {salon.subscription_days_remaining <= 7 && (
        <SubscriptionBanner salon={salon} setSalon={setSalon}/>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{salon.name}</h1>
          <div className="text-sm text-neutral-400 flex items-center gap-1.5 mt-1"><MapPin size={14}/>{salon.address}</div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="border-yellow-500/40 text-yellow-300 bg-yellow-500/5">
            <ShieldCheck size={12} className="mr-1"/> Active · {salon.subscription_days_remaining}d left
          </Badge>
          <Button variant="outline" size="sm" asChild className="border-neutral-700">
            <a href={publicUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} className="mr-1"/>View public page</a>
          </Button>
          <Button variant="outline" size="sm" onClick={copy} className="border-neutral-700"><Copy size={14} className="mr-1"/>Copy link</Button>
        </div>
      </div>

      <Tabs defaultValue="queue">
        <TabsList className="bg-neutral-900">
          <TabsTrigger value="queue">Queue Management</TabsTrigger>
          <TabsTrigger value="images"><ImageIcon size={14} className="mr-1"/>Images</TabsTrigger>
          <TabsTrigger value="qr"><QrCode size={14} className="mr-1"/>QR Code</TabsTrigger>
        </TabsList>

        <TabsContent value="queue" className="space-y-6 mt-6">
          {/* Stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="Waiting Customers" value={salon.waiting_customers} accent/>
            <StatCard label="Being Served" value={salon.serving_customers}/>
            <StatCard label="Active Barbers" value={salon.active_barbers}/>
            <StatCard label="Estimated Wait" value={salon.active_barbers > 0 ? `${wait}m` : '—'}/>
          </div>

          {/* Queue controls */}
          <Card className="bg-neutral-950/70 border-neutral-800">
            <CardContent className="p-5">
              <h2 className="text-base font-semibold mb-4">Queue Actions</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <ActionBtn icon={<Plus/>} label="Add Customer" onClick={() => doAction('add_customer')} busy={busy} primary/>
                <ActionBtn icon={<Play/>} label="Start Service" onClick={() => doAction('start_service')} busy={busy}/>
                <ActionBtn icon={<Check/>} label="Finish Service" onClick={() => doAction('finish_service')} busy={busy}/>
                <ActionBtn icon={<X/>} label="Remove Customer" onClick={() => doAction('remove_customer')} busy={busy} variant="destructive"/>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-neutral-950/70 border-neutral-800">
            <CardContent className="p-5">
              <h2 className="text-base font-semibold mb-4">Active Barbers</h2>
              <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" className="h-12 w-12 border-neutral-700" onClick={() => doAction('decrease_barbers')} disabled={busy}><Minus/></Button>
                <div className="text-4xl font-bold gold-text min-w-[60px] text-center">{salon.active_barbers}</div>
                <Button variant="outline" size="icon" className="h-12 w-12 border-yellow-500/40 text-yellow-400" onClick={() => doAction('increase_barbers')} disabled={busy}><Plus/></Button>
                <div className="text-xs text-neutral-500 ml-2">If 0, salon shows as “Currently unavailable”.</div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="images" className="mt-6">
          <ImagesSection salon={salon} setSalon={setSalon}/>
        </TabsContent>

        <TabsContent value="qr" className="mt-6">
          <QRSection salon={salon} publicUrl={publicUrl}/>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function StatCard({ label, value, accent }) {
  return (
    <div className={`rounded-xl p-4 ${accent?'bg-yellow-500/10 border border-yellow-500/30':'bg-neutral-900/60 border border-neutral-800'}`}>
      <div className="text-[10px] uppercase tracking-widest text-neutral-400">{label}</div>
      <div className={`text-3xl font-bold mt-1 ${accent?'text-yellow-400':''}`}>{value}</div>
    </div>
  )
}

function ActionBtn({ icon, label, onClick, busy, primary, variant }) {
  let cls = 'border-neutral-700 hover:bg-neutral-800'
  if (primary) cls = 'bg-yellow-500 hover:bg-yellow-400 text-black font-semibold'
  if (variant === 'destructive') cls = 'border-red-500/30 text-red-400 hover:bg-red-500/10'
  return (
    <Button onClick={onClick} disabled={busy} variant={primary?'default':'outline'} className={`h-14 ${cls}`}>
      <span className="mr-2">{icon}</span>{label}
    </Button>
  )
}

function QRSection({ salon, publicUrl }) {
  const qrRef = useRef(null)
  const [copied, setCopied] = useState(false)

  const getQRCanvas = () => {
    // QRCodeCanvas renders a <canvas> inside the wrapper div.
    return qrRef.current?.querySelector('canvas') || null
  }

  const downloadQR = () => {
    const canvas = getQRCanvas()
    if (!canvas) { toast.error('QR not ready yet'); return }
    try {
      const url = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      a.download = `${salon.slug}-salondekho-qr.png`
      document.body.appendChild(a); a.click(); a.remove()
      toast.success('QR code downloaded')
    } catch (e) {
      toast.error('Could not download. Try the Print option instead.')
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopied(true)
      toast.success('Public URL copied')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('Could not copy')
    }
  }

  const shareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${salon.name} · SalonDekho`,
          text: `Check live waiting time at ${salon.name} before walking in.`,
          url: publicUrl,
        })
      } catch { /* user cancelled */ }
    } else {
      copyLink()
    }
  }

  return (
    <div>
      {/* Screen view */}
      <Card className="bg-neutral-950/70 border-neutral-800 no-print">
        <CardContent className="p-6 md:p-8 grid md:grid-cols-2 gap-8 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-[11px] font-medium mb-3">
              <Scan size={12}/> Customer-facing QR
            </div>
            <h2 className="text-xl md:text-2xl font-bold mb-2">Your salon's QR code</h2>
            <p className="text-sm text-neutral-400 mb-5">
              Print this and place it at your salon entrance, mirror station, or billing counter.
              Customers scan once and instantly see your <span className="text-yellow-400">live wait time</span> and queue.
            </p>

            <div className="text-[11px] uppercase tracking-wider text-neutral-500 mb-1">Public URL</div>
            <div className="text-sm bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 break-all mb-5 font-mono">
              {publicUrl}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={downloadQR} className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
                <Download size={14} className="mr-1.5"/>Download PNG
              </Button>
              <Button variant="outline" onClick={() => window.print()} className="border-neutral-700">
                <Printer size={14} className="mr-1.5"/>Print A4 Poster
              </Button>
              <Button variant="outline" onClick={copyLink} className="border-neutral-700">
                <Copy size={14} className="mr-1.5"/>{copied ? 'Copied!' : 'Copy link'}
              </Button>
              <Button variant="outline" onClick={shareLink} className="border-neutral-700">
                <Share2 size={14} className="mr-1.5"/>Share
              </Button>
            </div>

            <div className="mt-5 text-[11px] text-neutral-500 leading-relaxed">
              Tip: Higher walk-in conversions when displayed at eye level near the entrance.
              QR works fully offline once printed.
            </div>
          </div>

          <div className="flex items-center justify-center">
            <div ref={qrRef} className="bg-white p-5 rounded-2xl shadow-[0_0_40px_rgba(234,179,8,0.15)]">
              <QRCodeCanvas
                value={publicUrl}
                size={256}
                level="H"
                includeMargin={false}
                bgColor="#ffffff"
                fgColor="#0a0a0a"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Print-only A4 poster */}
      <PrintPoster salon={salon} publicUrl={publicUrl}/>
    </div>
  )
}

function PrintPoster({ salon, publicUrl }) {
  return (
    <div className="print-area hidden print:block">
      <div style={{
        textAlign: 'center',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        maxWidth: '720px',
        margin: '0 auto',
        padding: '40px 30px',
      }}>
        {/* Top brand strip */}
        <div style={{
          display: 'inline-block',
          padding: '6px 14px',
          border: '2px solid #000',
          borderRadius: '999px',
          fontSize: '11px',
          letterSpacing: '3px',
          fontWeight: 700,
          marginBottom: '32px',
        }}>
          SALONDEKHO · LIVE QUEUE
        </div>

        <h1 style={{ fontSize: '44px', margin: '0 0 10px', fontWeight: 800, lineHeight: 1.1 }}>
          {salon.name}
        </h1>
        <p style={{ fontSize: '16px', color: '#444', margin: '0 0 36px' }}>
          {salon.address}
        </p>

        <div style={{
          display: 'inline-block',
          padding: '24px',
          border: '3px solid #000',
          borderRadius: '20px',
          background: '#fff',
        }}>
          <QRCodeCanvas
            value={publicUrl}
            size={340}
            level="H"
            includeMargin={false}
            bgColor="#ffffff"
            fgColor="#000000"
          />
        </div>

        <h2 style={{ fontSize: '30px', margin: '32px 0 6px', fontWeight: 800 }}>
          Scan to check live wait time
        </h2>
        <p style={{ fontSize: '15px', color: '#555', margin: '0 0 28px' }}>
          See how many people are in queue before walking in.
        </p>

        {/* Steps */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '24px',
          marginBottom: '36px',
          flexWrap: 'wrap',
        }}>
          {[
            { n: '1', t: 'Open camera' },
            { n: '2', t: 'Point at QR' },
            { n: '3', t: 'Tap link' },
          ].map((s) => (
            <div key={s.n} style={{ textAlign: 'center' }}>
              <div style={{
                width: '44px', height: '44px', borderRadius: '50%',
                border: '2px solid #000', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 6px', fontWeight: 800, fontSize: '18px',
              }}>{s.n}</div>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>{s.t}</div>
            </div>
          ))}
        </div>

        <div style={{
          borderTop: '1px dashed #999',
          paddingTop: '18px',
          fontSize: '12px',
          color: '#666',
          wordBreak: 'break-all',
        }}>
          Or visit: <strong style={{ color: '#000' }}>{publicUrl}</strong>
        </div>

        <div style={{ fontSize: '11px', color: '#888', marginTop: '24px', letterSpacing: '2px' }}>
          POWERED BY SALONDEKHO
        </div>
      </div>
    </div>
  )
}


async function resizeImageToDataUrl(file, maxWidth = 800, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const ratio = img.width > maxWidth ? maxWidth / img.width : 1
        const w = Math.round(img.width * ratio)
        const h = Math.round(img.height * ratio)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        resolve(dataUrl)
      }
      img.onerror = reject
      img.src = e.target.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function ImagesSection({ salon, setSalon }) {
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)
  const images = salon.images || []

  const onPick = () => fileRef.current?.click()

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return }
    if (file.size > 2 * 1024 * 1024) { toast.error('Image must be under 2 MB'); return }
    if (images.length >= 5) { toast.error('You can have at most 5 images'); return }
    setUploading(true)
    try {
      const dataUrl = await resizeImageToDataUrl(file, 800, 0.82)
      const r = await fetch('/api/owner/salon/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl })
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Upload failed')
      setSalon(d.salon)
      toast.success('Image uploaded')
    } catch (err) {
      toast.error(err.message || 'Upload failed')
    } finally { setUploading(false) }
  }

  const remove = async (imageId) => {
    if (!confirm('Remove this image?')) return
    try {
      const r = await fetch(`/api/owner/salon/images/${imageId}`, { method: 'DELETE' })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Failed')
      setSalon(d.salon)
      toast.success('Image removed')
    } catch (e) { toast.error(e.message) }
  }

  return (
    <Card className="bg-neutral-950/70 border-neutral-800">
      <CardContent className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2"><ImageIcon size={18} className="text-yellow-400"/>Salon Photos</h2>
            <p className="text-sm text-neutral-400 mt-1">Upload up to 5 photos of your salon. Customers will see these on your public page. Max 2 MB each — auto-resized for fast loading.</p>
          </div>
          <Button onClick={onPick} disabled={uploading || images.length >= 5} className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {uploading ? <Loader2 className="animate-spin mr-2" size={14}/> : <Upload size={14} className="mr-2"/>}
            {images.length >= 5 ? 'Limit reached (5/5)' : `Upload Photo (${images.length}/5)`}
          </Button>
          <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden"/>
        </div>

        {images.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-neutral-800 p-10 text-center">
            <ImageIcon size={32} className="mx-auto text-neutral-600 mb-2"/>
            <p className="text-sm text-neutral-400">No photos yet. Add interior, exterior, or service photos to attract more walk-ins.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {images.map((img) => (
              <div key={img.id} className="relative group rounded-xl overflow-hidden border border-neutral-800 aspect-[4/3] bg-neutral-900">
                <img src={img.data} alt="salon" className="w-full h-full object-cover"/>
                <button
                  onClick={() => remove(img.id)}
                  className="absolute top-2 right-2 bg-black/70 hover:bg-red-500 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label="Delete image"
                >
                  <Trash2 size={14}/>
                </button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

async function startRazorpayCheckout({ userEmail, salon, onSuccess }) {
  if (typeof window === 'undefined') return
  if (!window.Razorpay) {
    toast.error('Payment gateway is still loading. Please try again in a moment.')
    return
  }
  try {
    const orderRes = await fetch('/api/payment/create-order', { method: 'POST' })
    const orderData = await orderRes.json()
    if (!orderRes.ok) throw new Error(orderData.error || 'Failed to create order')

    const options = {
      key: orderData.key_id,
      amount: orderData.amount,
      currency: orderData.currency,
      name: 'SalonDekho',
      description: `Monthly subscription · ${orderData.salon_name || ''}`,
      order_id: orderData.order_id,
      prefill: {
        name: orderData.salon_name || '',
        email: userEmail || '',
        contact: orderData.owner_phone || '',
      },
      theme: { color: '#eab308' },
      handler: async function (response) {
        try {
          const verifyRes = await fetch('/api/payment/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response),
          })
          const verifyData = await verifyRes.json()
          if (!verifyRes.ok) throw new Error(verifyData.error || 'Verification failed')
          toast.success('Subscription activated! Your salon is now live.')
          onSuccess?.(verifyData.salon)
        } catch (e) {
          toast.error(e.message)
        }
      },
      modal: {
        ondismiss: () => toast.info('Payment cancelled'),
      },
    }
    const rzp = new window.Razorpay(options)
    rzp.on('payment.failed', function (resp) {
      toast.error(resp?.error?.description || 'Payment failed')
    })
    rzp.open()
  } catch (e) {
    toast.error(e.message)
  }
}

function PaywallBlock({ salon, setSalon, userEmail }) {
  const [loading, setLoading] = useState(false)
  const expired = !!salon.subscription_expires_at && new Date(salon.subscription_expires_at) < new Date()

  const pay = async () => {
    setLoading(true)
    await startRazorpayCheckout({
      userEmail,
      salon,
      onSuccess: (updated) => setSalon(updated),
    })
    setLoading(false)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="bg-gradient-to-b from-yellow-500/10 to-neutral-900 border-yellow-500/30">
        <CardContent className="p-8 text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-yellow-500/20 flex items-center justify-center">
            <Lock className="text-yellow-400" size={32}/>
          </div>
          <div>
            <h2 className="text-2xl md:text-3xl font-bold mb-2">
              {expired ? 'Subscription Expired' : 'Activate Your Salon'}
            </h2>
            <p className="text-neutral-400">
              {expired
                ? 'Your salon has been hidden from customers. Renew now to restore your listing.'
                : 'Pay your monthly subscription to make your salon discoverable to customers nearby.'}
            </p>
          </div>

          <div className="bg-black/40 rounded-xl p-5 border border-yellow-500/20">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-4xl font-bold gold-text">₹349</span>
              <span className="text-neutral-400 text-sm">/ month</span>
            </div>
            <div className="mt-4 grid gap-2 text-sm text-neutral-300 text-left max-w-xs mx-auto">
              <FeatureRow text="Live queue management dashboard"/>
              <FeatureRow text="Public salon page with QR code"/>
              <FeatureRow text="Customer image gallery (up to 5)"/>
              <FeatureRow text="Shown in nearby salon search"/>
              <FeatureRow text="Renew anytime — no auto-charge"/>
            </div>
          </div>

          {expired && salon.subscription_expires_at && (
            <div className="text-xs text-red-400 flex items-center justify-center gap-1.5">
              <AlertCircle size={12}/> Expired on {new Date(salon.subscription_expires_at).toLocaleDateString()}
            </div>
          )}

          <Button
            onClick={pay}
            disabled={loading}
            className="w-full bg-gradient-to-r from-yellow-400 to-yellow-600 text-black hover:from-yellow-300 hover:to-yellow-500 font-semibold h-12 text-base"
          >
            {loading ? <Loader2 className="animate-spin mr-2" size={18}/> : <CreditCard size={18} className="mr-2"/>}
            {expired ? 'Renew for ₹349' : 'Pay ₹349 to Activate'}
          </Button>

          <p className="text-xs text-neutral-500 flex items-center justify-center gap-1.5">
            <ShieldCheck size={12}/> Secured by Razorpay · UPI, Cards, Net Banking
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

function FeatureRow({ text }) {
  return (
    <div className="flex items-start gap-2">
      <Check size={14} className="text-yellow-400 mt-0.5 shrink-0"/>
      <span>{text}</span>
    </div>
  )
}

function SubscriptionBanner({ salon, setSalon }) {
  const [loading, setLoading] = useState(false)
  const days = salon.subscription_days_remaining

  const renew = async () => {
    setLoading(true)
    await startRazorpayCheckout({
      userEmail: '',
      salon,
      onSuccess: (updated) => setSalon(updated),
    })
    setLoading(false)
  }

  return (
    <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm">
        <Calendar size={16} className="text-yellow-400"/>
        <span>
          Subscription expires in <strong className="gold-text">{days} day{days !== 1 ? 's' : ''}</strong>.
          {' '}Renew to keep your salon visible.
        </span>
      </div>
      <Button
        size="sm"
        onClick={renew}
        disabled={loading}
        className="bg-yellow-500 text-black hover:bg-yellow-400 font-semibold"
      >
        {loading ? <Loader2 className="animate-spin mr-2" size={14}/> : <CreditCard size={14} className="mr-1.5"/>}
        Renew ₹349
      </Button>
    </div>
  )
}
