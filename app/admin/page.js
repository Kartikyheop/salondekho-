'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import {
  Shield,
  LogOut,
  Search,
  Building2,
  Users as UsersIcon,
  IndianRupee,
  Activity,
  TrendingUp,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Pencil,
  Trash2,
  CalendarPlus,
  Loader2,
} from 'lucide-react'

function fmtINR(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
}
function fmtDate(d) {
  if (!d) return '—'
  try { return new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) } catch { return d }
}

export default function AdminPage() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(d => {
      if (d?.user?.role === 'admin') setUser(d.user)
      setChecking(false)
    }).catch(() => setChecking(false))
  }, [])

  async function handleLogin(e) {
    e.preventDefault()
    setLoggingIn(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      if (data.user.role !== 'admin') {
        await fetch('/api/auth/logout', { method: 'POST' })
        throw new Error('This account is not an admin')
      }
      setUser(data.user)
      toast({ title: 'Welcome back', description: 'Admin session active' })
    } catch (err) {
      toast({ title: 'Login failed', description: err.message, variant: 'destructive' })
    } finally {
      setLoggingIn(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
        <Card className="w-full max-w-md shadow-2xl">
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-2xl">SalonDekho Admin</CardTitle>
            <p className="text-sm text-muted-foreground">Sign in to manage the platform</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@salondekho.local" />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <Button type="submit" className="w-full" disabled={loggingIn}>
                {loggingIn ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Sign In
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <AdminDashboard user={user} onLogout={handleLogout} />
}

function AdminDashboard({ user, onLogout }) {
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="bg-background border-b sticky top-0 z-10">
        <div className="container flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <div>
              <div className="font-bold leading-none">SalonDekho Admin</div>
              <div className="text-xs text-muted-foreground">{user.email}</div>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onLogout}>
            <LogOut className="h-4 w-4 mr-2" /> Logout
          </Button>
        </div>
      </header>

      <main className="container px-4 py-6">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview"><TrendingUp className="h-4 w-4 mr-2" />Overview</TabsTrigger>
            <TabsTrigger value="salons"><Building2 className="h-4 w-4 mr-2" />Salons</TabsTrigger>
            <TabsTrigger value="users"><UsersIcon className="h-4 w-4 mr-2" />Users</TabsTrigger>
            <TabsTrigger value="payments"><IndianRupee className="h-4 w-4 mr-2" />Payments</TabsTrigger>
          </TabsList>

          <TabsContent value="overview"><OverviewTab /></TabsContent>
          <TabsContent value="salons"><SalonsTab /></TabsContent>
          <TabsContent value="users"><UsersTab /></TabsContent>
          <TabsContent value="payments"><PaymentsTab /></TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

// ---------------- OVERVIEW ----------------
function OverviewTab() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    fetch('/api/admin/stats')
      .then(r => r.json())
      .then(d => { if (mounted) { setStats(d.stats); setLoading(false) } })
      .catch(() => setLoading(false))
    return () => { mounted = false }
  }, [])

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
  if (!stats) return <p className="text-muted-foreground">Failed to load stats.</p>

  const cards = [
    { label: 'Total Salons', value: stats.total_salons, icon: Building2, color: 'text-blue-500', sub: `${stats.owner_salons} owner • ${stats.demo_salons} demo` },
    { label: 'Active Subscriptions', value: stats.active_subscriptions, icon: CheckCircle2, color: 'text-emerald-500', sub: `${stats.expired_subscriptions} expired` },
    { label: 'Suspended', value: stats.suspended_salons, icon: Ban, color: 'text-amber-500', sub: 'Hidden from public discovery' },
    { label: 'Total Revenue', value: fmtINR(stats.total_revenue_inr), icon: IndianRupee, color: 'text-emerald-600', sub: `${stats.total_payments} payments` },
    { label: 'Revenue (30d)', value: fmtINR(stats.last_30d_revenue_inr), icon: TrendingUp, color: 'text-violet-500', sub: `${stats.last_30d_payments} payments` },
    { label: 'Users', value: stats.total_users, icon: UsersIcon, color: 'text-pink-500', sub: `${stats.total_owners} owners` },
    { label: 'Queue Waiting Now', value: stats.queue_waiting_now, icon: Activity, color: 'text-orange-500', sub: `${stats.queue_serving_now} being served` },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => (
        <Card key={c.label}>
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-sm text-muted-foreground">{c.label}</div>
                <div className="text-2xl font-bold mt-1">{c.value}</div>
                <div className="text-xs text-muted-foreground mt-1">{c.sub}</div>
              </div>
              <c.icon className={`h-6 w-6 ${c.color}`} />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// ---------------- SALONS ----------------
function SalonsTab() {
  const [salons, setSalons] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [type, setType] = useState('all')
  const [editSalon, setEditSalon] = useState(null)
  const [extendSalon, setExtendSalon] = useState(null)
  const [deleteSalon, setDeleteSalon] = useState(null)
  const { toast } = useToast()

  const fetchSalons = React.useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ type })
      if (q) params.set('q', q)
      const r = await fetch(`/api/admin/salons?${params.toString()}`)
      const d = await r.json()
      setSalons(d.salons || [])
    } finally { setLoading(false) }
  }, [q, type])

  useEffect(() => { fetchSalons() }, [fetchSalons])

  async function toggleSuspend(s) {
    const r = await fetch(`/api/admin/salons/${s.id}/suspend`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ suspended: !s.suspended }) })
    const d = await r.json()
    if (r.ok) {
      toast({ title: d.salon.suspended ? 'Salon suspended' : 'Salon reactivated', description: s.name })
      fetchSalons()
    } else {
      toast({ title: 'Failed', description: d.error, variant: 'destructive' })
    }
  }

  async function handleDelete() {
    if (!deleteSalon) return
    const r = await fetch(`/api/admin/salons/${deleteSalon.id}`, { method: 'DELETE' })
    const d = await r.json()
    if (r.ok) {
      toast({ title: 'Salon deleted', description: deleteSalon.name })
      setDeleteSalon(null)
      fetchSalons()
    } else {
      toast({ title: 'Failed', description: d.error, variant: 'destructive' })
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <CardTitle>Salons ({salons.length})</CardTitle>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, owner, address…" className="pl-8 w-full sm:w-72" />
            </div>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Salons</SelectItem>
                <SelectItem value="owner">Owner-created</SelectItem>
                <SelectItem value="demo">Demo / Seeded</SelectItem>
                <SelectItem value="active">Active Subscription</SelectItem>
                <SelectItem value="expired">Expired / No Sub</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : salons.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No salons found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Salon</th>
                  <th className="py-2 pr-4 font-medium">Owner</th>
                  <th className="py-2 pr-4 font-medium">Subscription</th>
                  <th className="py-2 pr-4 font-medium">Queue</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {salons.map((s) => (
                  <tr key={s.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-3 pr-4">
                      <div className="font-medium">{s.name}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[260px]">{s.address}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="text-xs">{s.owner_name || '—'}</div>
                      <div className="text-xs text-muted-foreground">{s.owner_email || (s.seeded ? 'demo' : '—')}</div>
                    </td>
                    <td className="py-3 pr-4">
                      {s.seeded ? (
                        <Badge variant="secondary">Demo</Badge>
                      ) : s.subscription_active ? (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Active</Badge>
                      ) : (
                        <Badge variant="destructive">Expired</Badge>
                      )}
                      <div className="text-xs text-muted-foreground mt-1">{s.subscription_expires_at ? `until ${fmtDate(s.subscription_expires_at)}` : 'no sub'}</div>
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <div>Waiting: <span className="font-medium">{s.waiting_customers || 0}</span></div>
                      <div className="text-muted-foreground">Serving: {s.serving_customers || 0}</div>
                    </td>
                    <td className="py-3 pr-4">
                      {s.suspended ? <Badge variant="destructive">Suspended</Badge> : <Badge variant="outline">Live</Badge>}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex justify-end gap-1 flex-wrap">
                        <Button variant="outline" size="sm" onClick={() => setEditSalon(s)} title="Edit">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setExtendSalon(s)} title="Extend subscription">
                          <CalendarPlus className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant={s.suspended ? 'default' : 'outline'} size="sm" onClick={() => toggleSuspend(s)} title={s.suspended ? 'Reactivate' : 'Suspend'}>
                          {s.suspended ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setDeleteSalon(s)} title="Delete" className="text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {/* Edit dialog */}
      <EditSalonDialog salon={editSalon} onClose={() => setEditSalon(null)} onSaved={fetchSalons} />
      {/* Extend dialog */}
      <ExtendDialog salon={extendSalon} onClose={() => setExtendSalon(null)} onSaved={fetchSalons} />
      {/* Delete confirm */}
      <Dialog open={!!deleteSalon} onOpenChange={(o) => !o && setDeleteSalon(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" />Delete salon?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will permanently delete <span className="font-semibold text-foreground">{deleteSalon?.name}</span> and its queue history. This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteSalon(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

function EditSalonDialog({ salon, onClose, onSaved }) {
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (salon) {
      setForm({
        name: salon.name || '',
        owner_name: salon.owner_name || '',
        phone: salon.phone || '',
        address: salon.address || '',
        latitude: salon.latitude ?? '',
        longitude: salon.longitude ?? '',
        active_barbers: salon.active_barbers ?? 1,
        average_haircut_duration: salon.average_haircut_duration ?? 25,
        waiting_customers: salon.waiting_customers ?? 0,
        serving_customers: salon.serving_customers ?? 0,
      })
    }
  }, [salon])

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const r = await fetch(`/api/admin/salons/${salon.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Save failed')
      toast({ title: 'Saved', description: salon.name })
      onSaved()
      onClose()
    } catch (err) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    } finally { setSaving(false) }
  }

  return (
    <Dialog open={!!salon} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Salon</DialogTitle>
        </DialogHeader>
        {salon && (
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label>Owner Name</Label><Input value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} /></div>
              <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div><Label>Latitude</Label><Input type="number" step="any" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} /></div>
              <div><Label>Longitude</Label><Input type="number" step="any" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} /></div>
              <div><Label>Active Barbers</Label><Input type="number" value={form.active_barbers} onChange={(e) => setForm({ ...form, active_barbers: e.target.value })} /></div>
              <div><Label>Avg Haircut (min)</Label><Input type="number" value={form.average_haircut_duration} onChange={(e) => setForm({ ...form, average_haircut_duration: e.target.value })} /></div>
              <div><Label>Waiting Now</Label><Input type="number" value={form.waiting_customers} onChange={(e) => setForm({ ...form, waiting_customers: e.target.value })} /></div>
              <div><Label>Serving Now</Label><Input type="number" value={form.serving_customers} onChange={(e) => setForm({ ...form, serving_customers: e.target.value })} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Save</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function ExtendDialog({ salon, onClose, onSaved }) {
  const [days, setDays] = useState(30)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  async function handleExtend() {
    setSaving(true)
    try {
      const r = await fetch(`/api/admin/salons/${salon.id}/extend`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ days: parseInt(days) || 30 }) })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Failed')
      toast({ title: `Extended by ${days} days`, description: `New expiry: ${fmtDate(d.salon.subscription_expires_at)}` })
      onSaved()
      onClose()
    } catch (err) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    } finally { setSaving(false) }
  }

  return (
    <Dialog open={!!salon} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Extend Subscription</DialogTitle>
        </DialogHeader>
        {salon && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Add free days to <span className="font-medium text-foreground">{salon.name}</span>.</p>
            <div>
              <Label>Days to add</Label>
              <Input type="number" min="1" value={days} onChange={(e) => setDays(e.target.value)} />
            </div>
            <p className="text-xs text-muted-foreground">Current expiry: {fmtDate(salon.subscription_expires_at)}</p>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={handleExtend} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Extend</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ---------------- USERS ----------------
function UsersTab() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')

  useEffect(() => {
    fetch('/api/admin/users').then(r => r.json()).then(d => { setUsers(d.users || []); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const filtered = users.filter(u => !q || u.email?.toLowerCase().includes(q.toLowerCase()))

  return (
    <Card>
      <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <CardTitle>Users ({filtered.length})</CardTitle>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email…" className="pl-8 w-full sm:w-72" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">Role</th>
                  <th className="py-2 pr-4 font-medium">Salons</th>
                  <th className="py-2 pr-4 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-3 pr-4">{u.email}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={u.role === 'admin' ? 'default' : u.role === 'owner' ? 'secondary' : 'outline'}>{u.role}</Badge>
                    </td>
                    <td className="py-3 pr-4">{u.salons_count}</td>
                    <td className="py-3 pr-4 text-xs text-muted-foreground">{fmtDate(u.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------- PAYMENTS ----------------
function PaymentsTab() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/payments').then(r => r.json()).then(d => { setPayments(d.payments || []); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payments ({payments.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : payments.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No payments yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Salon</th>
                  <th className="py-2 pr-4 font-medium">User</th>
                  <th className="py-2 pr-4 font-medium">Amount</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Razorpay Order</th>
                  <th className="py-2 pr-4 font-medium">Paid At</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-3 pr-4">{p.salon_name}</td>
                    <td className="py-3 pr-4 text-xs">{p.user_email}</td>
                    <td className="py-3 pr-4 font-medium">{fmtINR(p.amount_inr)}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={p.status === 'paid' ? 'default' : p.status === 'created' ? 'outline' : 'destructive'}>{p.status}</Badge>
                    </td>
                    <td className="py-3 pr-4 text-xs font-mono">{p.order_id || '—'}</td>
                    <td className="py-3 pr-4 text-xs text-muted-foreground">{fmtDate(p.paid_at || p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
