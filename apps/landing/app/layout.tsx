import type { Metadata } from 'next'
import { Inter_Tight, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const interTight = Inter_Tight({
  weight: ['400', '500', '600'],
  subsets: ['latin'],
  variable: '--font-sans-next',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  weight: ['400', '500'],
  subsets: ['latin'],
  variable: '--font-mono-next',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'AgriSence — Grow the Living Harvest',
  description:
    'Real-time ecosystem & farm intelligence powered by Gemini AI crop scanning, orbital NDVI vigor, soil NPK plans, live weather and bilingual voice guidance.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${interTight.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
