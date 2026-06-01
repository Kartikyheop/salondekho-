import './globals.css'
import { Providers } from './providers'
import { Toaster } from 'sonner'

export const metadata = {
  title: 'SalonDekho — Check Salon Waiting Time Before You Go',
  description: 'Discover nearby salons, check live waiting times and get directions before leaving home. Real-time queue updates from salon owners.',
  themeColor: '#000000',
  manifest: '/manifest.json',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        <script dangerouslySetInnerHTML={{__html:'window.addEventListener("error",function(e){if(e.error instanceof DOMException&&e.error.name==="DataCloneError"&&e.message&&e.message.includes("PerformanceServerTiming")){e.stopImmediatePropagation();e.preventDefault()}},true);'}} />
        <script src="https://checkout.razorpay.com/v1/checkout.js" async></script>
      </head>
      <body className="bg-black text-white antialiased">
        <Providers>{children}</Providers>
        <Toaster theme="dark" position="top-center" richColors />
      </body>
    </html>
  )
}
