'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Scissors, ArrowLeft, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

export default function OwnerAuth() {
  const router = useRouter()
  const [tab, setTab] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/auth/me').then(r=>r.json()).then(d => {
      if (d.user) router.replace('/owner/dashboard')
    })
  }, [router])

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const r = await fetch(`/api/auth/${tab === 'login' ? 'login' : 'signup'}`, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ email, password })
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Failed')
      toast.success(tab === 'login' ? 'Welcome back!' : 'Account created')
      router.replace('/owner/dashboard')
    } catch (err) { toast.error(err.message) }
    finally { setLoading(false) }
  }

  return (
    <main className="min-h-screen flex flex-col">
      <nav className="sticky top-0 z-30 glass border-b border-white/5">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Button variant="ghost" asChild className="text-neutral-300"><Link href="/"><ArrowLeft size={16} className="mr-1"/>Back</Link></Button>
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-300 to-yellow-600 flex items-center justify-center text-black"><Scissors size={14}/></div>
            <span className="font-bold tracking-tight">Salon<span className="gold-text">Dekho</span></span>
          </Link>
          <div className="w-16"/>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md gold-border bg-neutral-950/80">
          <CardContent className="p-6 md:p-8">
            <h1 className="text-2xl font-bold mb-1">Salon Owner Portal</h1>
            <p className="text-sm text-neutral-400 mb-6">Manage your live queue and get more walk-ins.</p>
            <Tabs value={tab} onValueChange={setTab} className="w-full">
              <TabsList className="grid grid-cols-2 mb-6 bg-neutral-900">
                <TabsTrigger value="login">Log In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label className="text-xs text-neutral-400">Email</label>
                  <Input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="owner@salon.com" className="mt-1 bg-neutral-900 border-neutral-800 h-11"/>
                </div>
                <div>
                  <label className="text-xs text-neutral-400">Password</label>
                  <Input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="min 6 characters" className="mt-1 bg-neutral-900 border-neutral-800 h-11"/>
                </div>
                <Button type="submit" disabled={loading} className="w-full h-11 bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
                  {loading ? <Loader2 className="animate-spin" size={16}/> : (tab === 'login' ? 'Log In' : 'Create Account')}
                </Button>
              </form>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
