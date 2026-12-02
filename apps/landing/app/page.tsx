/* eslint-disable @next/next/no-img-element */
'use client'

import { useEffect, useRef, useState } from 'react'

const VISION_LINES = ['From Field Uncertainty', 'to AI-Backed,', 'Actionable Harvests']
const ACCT_WORDS =
  'AgriSence translates leaf photos, orbital NDVI vigor, soil NPK chemistry and local weather into plain-spoken steps — in English, Hindi and Kannada.'.split(
    ' ',
  )

const FEAT_ITEMS = [
  { idx: '01', text: 'Gemini leaf disease camera scanner' },
  { idx: '02', text: 'Voice & chat advisor (EN · HI · KN)' },
  { idx: '03', text: 'Satellite NDVI vigor & field mapping' },
  { idx: '04', text: 'Live mandi prices & govt schemes' },
  { idx: '05', text: 'Soil NPK guide, weather & records' },
]

const HOTSPOT_ITEMS = [
  { left: '12%', top: '58%', label: 'Soil advisor', value: 'NPK & pH plan' },
  { left: '33%', top: '41%', label: 'Leaf scan', value: 'Gemini Vision' },
  { left: '70%', top: '66%', label: 'Satellite NDVI', value: 'Field vigor' },
  { left: '83%', top: '47%', label: 'Spray window', value: 'Live weather' },
]

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a))
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export default function Home() {
  const [activeHotspot, setActiveHotspot] = useState<number | null>(0)
  const [activeFeat, setActiveFeat] = useState(0)

  const storyRef = useRef<HTMLElement>(null)
  const camRef = useRef<HTMLDivElement>(null)
  const camFRef = useRef<HTMLDivElement>(null)
  const plateRef = useRef<HTMLImageElement>(null)
  const cvRef = useRef<HTMLCanvasElement>(null)
  const pushRef = useRef<HTMLVideoElement>(null)
  const fogRef = useRef<HTMLDivElement>(null)
  const l0Ref = useRef<HTMLDivElement>(null)
  const l1Ref = useRef<HTMLDivElement>(null)
  const l2Ref = useRef<HTMLDivElement>(null)
  const l3Ref = useRef<HTMLDivElement>(null)
  const l4Ref = useRef<HTMLDivElement>(null)
  const heroCopyRef = useRef<HTMLDivElement>(null)
  const heroTitleRef = useRef<HTMLHeadingElement>(null)
  const hudRef = useRef<HTMLDivElement>(null)
  const capRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const vChipRef = useRef<HTMLSpanElement>(null)
  const vSubRef = useRef<HTMLParagraphElement>(null)
  const vWordRefs = useRef<(HTMLSpanElement | null)[]>([])
  const acctWordRefs = useRef<(HTMLSpanElement | null)[]>([])
  const hotspotRefs = useRef<(HTMLDivElement | null)[]>([])
  const credRef = useRef<HTMLDivElement>(null)
  const island3dRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const cardNumRef = useRef<HTMLSpanElement>(null)
  const sparkRef = useRef<SVGPolylineElement>(null)
  const featRowRefs = useRef<(HTMLDivElement | null)[]>([])
  const rockRefs = useRef<(HTMLDivElement | null)[]>([])
  const progBarRef = useRef<HTMLDivElement>(null)
  const solRef = useRef<HTMLElement>(null)
  const statRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const cv = cvRef.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return

    const sparkEl = sparkRef.current
    const sparkLen = sparkEl?.getTotalLength ? sparkEl.getTotalLength() : 240
    if (sparkEl) {
      sparkEl.style.strokeDasharray = String(sparkLen)
      sparkEl.style.strokeDashoffset = String(sparkLen)
    }

    const imgHero = new Image()
    imgHero.src = '/landing/hero-still.webp'
    const imgClouds = new Image()
    imgClouds.src = '/landing/island-clouds.webp'
    const imgIsland3d = new Image()
    imgIsland3d.src = '/landing/agrisence-island-3d.png'
    const imgMast = new Image()
    imgMast.src = '/landing/mast-landscape.webp'

    const drawCover = (img: HTMLImageElement, zoom: number, offsetY: number, alpha: number) => {
      if (!img.complete || !img.naturalWidth || !cv || !ctx) return
      const cw = cv.width
      const ch = cv.height
      const bw = img.naturalWidth
      const bh = img.naturalHeight
      const scale = Math.max(cw / bw, ch / bh) * zoom
      const dw = bw * scale
      const dh = bh * scale
      const dx = (cw - dw) * 0.5
      const dy = (ch - dh) * 0.5 + offsetY * ch
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.drawImage(img, dx, dy, dw, dh)
      ctx.restore()
    }

    const FPS = 24
    let NF = 121
    let frames: (Blob | undefined)[] = []
    let useVideoFrames = false
    let busy = false
    let want = 0
    let shown = -1
    const grab = document.createElement('canvas')
    grab.width = 1600
    grab.height = 900
    const gctx = grab.getContext('2d')

    const resizeCanvas = () => {
      if (!cv) return
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      cv.width = Math.max(1, Math.round(cv.clientWidth * dpr))
      cv.height = Math.max(1, Math.round(cv.clientHeight * dpr))
      shown = -1
    }
    resizeCanvas()

    const nearestCached = (target: number) => {
      if (frames[target]) return target
      for (let k = 1; k < NF; k++) {
        if (target - k >= 0 && frames[target - k]) return target - k
        if (target + k < NF && frames[target + k]) return target + k
      }
      return -1
    }

    const drawWant = () => {
      if (!useVideoFrames || busy || !cv || !ctx) return
      const idx = nearestCached(want)
      const blob = idx >= 0 ? frames[idx] : undefined
      if (!blob || idx === shown) return
      busy = true
      createImageBitmap(blob)
        .then((bmp) => {
          const cw = cv.width
          const ch = cv.height
          const s = Math.max(cw / bmp.width, ch / bmp.height)
          const dw = bmp.width * s
          const dh = bmp.height * s
          ctx.clearRect(0, 0, cw, ch)
          ctx.drawImage(bmp, (cw - dw) * 0.5, (ch - dh) * 0.5, dw, dh)
          bmp.close()
          shown = idx
          busy = false
          if (nearestCached(want) !== shown) drawWant()
        })
        .catch(() => {
          busy = false
        })
    }

    const push = pushRef.current
    const initVideoCache = () => {
      if (!push || !gctx || !push.duration || !isFinite(push.duration)) return
      NF = Math.max(2, Math.round(push.duration * FPS))
      frames = new Array(NF)
      gctx.drawImage(push, 0, 0, grab.width, grab.height)
      grab.toBlob(
        (blob) => {
          if (blob) {
            frames[0] = blob
            useVideoFrames = true
            drawWant()
          }
        },
        'image/jpeg',
        0.9,
      )
    }
    if (push) {
      push.addEventListener('loadeddata', initVideoCache)
      if (push.readyState >= 2) initVideoCache()
    }

    const layoutHero = () => {
      const heroCopy = heroCopyRef.current
      const heroTitle = heroTitleRef.current
      if (!heroCopy || !heroTitle) return
      const W = window.innerWidth
      const H = window.innerHeight
      if (W <= 820) {
        heroCopy.style.top = ''
        heroTitle.style.fontSize = ''
        return
      }
      const bw = W * 1.06
      const bh = H * 1.12
      const k = Math.max(bw / 1600, bh / 900)
      const fernTop = -0.09 * H + (bh - 900 * k) * 0.5 + 245 * k + 0.06 * H
      let fs = Math.min(104, 72 * k)
      heroTitle.style.fontSize = `${fs}px`
      const span = heroTitle.querySelector('span')
      if (span) {
        const sw = span.getBoundingClientRect().width
        if (sw > W * 0.86) {
          fs = fs * ((W * 0.86) / sw)
          heroTitle.style.fontSize = `${fs}px`
        }
      }
      const bhCopy = heroCopy.getBoundingClientRect().height
      heroCopy.style.top = `${fernTop + 0.5 * fs - bhCopy}px`
    }

    const onResize = () => {
      resizeCanvas()
      layoutHero()
    }
    window.addEventListener('resize', onResize)
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(layoutHero)
    }
    layoutHero()

    const storyInit = storyRef.current
    const maxScrollInit = storyInit
      ? Math.max(1, storyInit.offsetHeight - window.innerHeight)
      : 1
    let sp = storyInit ? clamp(-storyInit.getBoundingClientRect().top / maxScrollInit) : 0
    let mx = 0
    let my = 0
    let sx = 0
    let sy = 0
    let statsDone = false
    let lastT = performance.now()
    let rafId = 0

    const onPointerMove = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5
      my = e.clientY / window.innerHeight - 0.5
    }
    window.addEventListener('pointermove', onPointerMove)

    const renderParallaxFlyIn = (vp: number) => {
      const cw = cv.width
      const ch = cv.height
      ctx.fillStyle = '#dfe3e0'
      ctx.fillRect(0, 0, cw, ch)

      const t1 = seg(vp, 0, 0.52)
      if (vp < 0.52) {
        drawCover(imgHero, 1 + t1 * 1.15, t1 * 0.06, 1 - ease(seg(vp, 0.18, 0.5)))
      }
      if (vp > 0.1 && vp < 0.58) {
        const cAlpha = ease(seg(vp, 0.1, 0.28)) * (1 - ease(seg(vp, 0.34, 0.56)))
        drawCover(imgClouds, 1.04 + t1 * 0.7, -0.02 + t1 * 0.04, cAlpha)
      }
      if (imgIsland3d.complete && imgIsland3d.naturalWidth && vp > 0.06 && vp < 0.5) {
        const dIn = ease(seg(vp, 0.06, 0.22)) * (1 - ease(seg(vp, 0.32, 0.5)))
        const dScale = (0.34 + t1 * 0.48) * (Math.min(cw, ch) / imgIsland3d.naturalHeight)
        const dw = imgIsland3d.naturalWidth * dScale
        const dh = imgIsland3d.naturalHeight * dScale
        ctx.save()
        ctx.globalAlpha = dIn * 0.95
        ctx.drawImage(imgIsland3d, (cw - dw) * 0.5, (ch - dh) * 0.54, dw, dh)
        ctx.restore()
      }
      if (vp >= 0.24) {
        const mIn = ease(seg(vp, 0.24, 0.54))
        const mZoom = 1.14 - ease(seg(vp, 0.24, 1.0)) * 0.14
        drawCover(imgMast, mZoom, (1 - mIn) * 0.04, mIn)
      }
    }

    const runStatsCountUp = () => {
      if (statsDone || !solRef.current) return
      if (solRef.current.getBoundingClientRect().top > window.innerHeight * 0.6) return
      statsDone = true
      const t0 = performance.now()
      const dur = 1600
      const stepStats = (now: number) => {
        const e = ease(clamp((now - t0) / dur))
        statRefs.current.forEach((el) => {
          if (!el) return
          const target = parseFloat(el.dataset.target || '0')
          const dec = parseInt(el.dataset.dec || '0', 10)
          const suffix = el.dataset.suffix || ''
          const val = target * e
          if (dec > 0) {
            el.textContent = val.toFixed(dec) + suffix
          } else {
            const rounded = Math.round(val)
            el.textContent = (target >= 1000 ? rounded.toLocaleString('en-US') : String(rounded)) + suffix
          }
        })
        if (e < 1) requestAnimationFrame(stepStats)
      }
      requestAnimationFrame(stepStats)
    }

    const tick = (now: number) => {
      const dt = Math.min(64, now - lastT)
      lastT = now

      const storyEl = storyRef.current
      if (storyEl) {
        const maxScroll = Math.max(1, storyEl.offsetHeight - window.innerHeight)
        const p = clamp(-storyEl.getBoundingClientRect().top / maxScroll)
        sp += (p - sp) * (1 - Math.pow(0.86, dt / 16.7))
        if (Math.abs(p - sp) < 0.0002) sp = p
      }

      sx += (mx - sx) * 0.06
      sy += (my - sy) * 0.06

      const vp = ease(seg(sp, 0.05, 0.7))
      if (useVideoFrames) {
        want = Math.round(vp * (NF - 1))
        drawWant()
      } else {
        renderParallaxFlyIn(vp)
      }

      const camT = `translate3d(${(-sx * 18).toFixed(2)}px,${(-sy * 12 + (1 - vp) * window.innerHeight * 0.06).toFixed(2)}px,0) scale(${(1 + 0.02 * (1 - vp)).toFixed(4)})`
      if (camRef.current) camRef.current.style.transform = camT
      if (camFRef.current) camFRef.current.style.transform = camT

      const ho = useVideoFrames
        ? shown < 0
          ? 0
          : shown === 0
            ? seg(sp, 0.06, 0.105)
            : 1
        : seg(sp, 0.05, 0.105)
      const plateOp = String(1 - ho)
      if (plateRef.current) {
        plateRef.current.style.opacity = plateOp
        plateRef.current.style.visibility = 1 - ho <= 0 ? 'hidden' : 'visible'
      }
      if (camFRef.current) {
        camFRef.current.style.opacity = plateOp
        camFRef.current.style.visibility = 1 - ho <= 0 ? 'hidden' : 'visible'
      }

      const h = seg(sp, 0.02, 0.1)
      if (heroCopyRef.current) {
        heroCopyRef.current.style.transform = `translate3d(${(-sx * 10).toFixed(2)}px,${(-h * 80 - sy * 6).toFixed(2)}px,0) scale(${(1 + h * 0.12).toFixed(4)})`
        heroCopyRef.current.style.filter = h > 0 ? `blur(${(h * 14).toFixed(2)}px)` : ''
        heroCopyRef.current.style.opacity = String(1 - h)
      }
      if (l0Ref.current) l0Ref.current.style.visibility = h >= 1 ? 'hidden' : 'visible'

      if (hudRef.current) {
        hudRef.current.style.transform = `translate3d(${(sx * 26).toFixed(2)}px,${(sy * 18 - h * 40).toFixed(2)}px,0)`
        hudRef.current.style.opacity = String(1 - seg(sp, 0.02, 0.08))
      }
      const capOp = String(1 - seg(sp, 0.01, 0.05))
      if (capRef.current) capRef.current.style.opacity = capOp
      if (hintRef.current) hintRef.current.style.opacity = capOp
      if (l1Ref.current) l1Ref.current.style.visibility = h >= 1 ? 'hidden' : 'visible'

      const fp = seg(sp, 0.02, 0.2)
      const fe = fp * fp
      rockRefs.current.forEach((rk) => {
        if (!rk) return
        if (fp >= 1) {
          rk.style.visibility = 'hidden'
          return
        }
        rk.style.visibility = 'visible'
        const x = parseFloat(rk.dataset.x || '0')
        const y = parseFloat(rk.dataset.y || '0')
        const d = parseFloat(rk.dataset.d || '1')
        rk.style.transform = `translate3d(${(x * fp * 70 + sx * -24 * d).toFixed(2)}vw,${(y * fp * 60 + sy * -16 * d).toFixed(2)}vh,0) scale(${(1 + fe * 1.6 * d).toFixed(4)})`
        rk.style.filter = fe > 0 ? `blur(${(fe * 5 * d).toFixed(2)}px)` : ''
      })

      const fg = ease(seg(sp, 0.38, 0.47))
      if (fogRef.current) {
        fogRef.current.style.visibility = fg <= 0 ? 'hidden' : 'visible'
        fogRef.current.style.opacity = String(fg)
        fogRef.current.style.transform = `translate3d(${((fg - 1) * 18 + sx * -10).toFixed(2)}vw,${(sy * -6).toFixed(2)}px,0)`
      }

      const vIn = seg(sp, 0.16, 0.27)
      const vOut = seg(sp, 0.34, 0.42)
      const vVis = vIn > 0 && vOut < 1
      if (l2Ref.current) l2Ref.current.style.visibility = vVis ? 'visible' : 'hidden'
      if (vVis) {
        vWordRefs.current.forEach((w, i) => {
          if (!w) return
          const k = clamp(vIn * 1.6 - i * 0.08)
          w.style.transform = `translate3d(0,${((1 - k) * 30 - vOut * 60).toFixed(2)}px,0)`
          w.style.filter = `blur(${((1 - k) * 12 + vOut * 14).toFixed(2)}px)`
          w.style.opacity = String(k * (1 - vOut))
        })
        const subOp = String(clamp(vIn * 2 - 0.6) * (1 - vOut))
        const lift = `translate3d(0,${(-vOut * 50).toFixed(2)}px,0)`
        if (vChipRef.current) {
          vChipRef.current.style.opacity = subOp
          vChipRef.current.style.transform = lift
        }
        if (vSubRef.current) {
          vSubRef.current.style.opacity = subOp
          vSubRef.current.style.transform = lift
        }
      }

      const aIn = seg(sp, 0.45, 0.55)
      const aOut = seg(sp, 0.63, 0.68)
      const aVis = aIn > 0 && aOut < 1
      if (l3Ref.current) l3Ref.current.style.visibility = aVis ? 'visible' : 'hidden'
      if (aVis) {
        const cnt = acctWordRefs.current.length || 1
        acctWordRefs.current.forEach((w, i) => {
          if (!w) return
          const k = clamp(aIn * 2.2 - (i / cnt) * 1.2)
          w.style.opacity = String((0.15 + 0.85 * k) * (1 - aOut))
          w.style.filter = `blur(${((1 - k) * 6 + aOut * 10).toFixed(2)}px)`
        })
        hotspotRefs.current.forEach((hs, i) => {
          if (!hs) return
          const k = seg(sp, 0.49 + i * 0.02, 0.53 + i * 0.02)
          hs.style.transform = `translate3d(${(sx * -30).toFixed(2)}px,${(sy * -20).toFixed(2)}px,0) scale(${(k * (1 - aOut)).toFixed(4)})`
        })
      }

      const sIn = seg(sp, 0.72, 0.82)
      const cIn = ease(seg(sp, 0.74, 0.86))
      if (l4Ref.current) l4Ref.current.style.visibility = sIn <= 0 ? 'hidden' : 'visible'
      if (sIn > 0) {
        if (credRef.current) {
          credRef.current.style.opacity = String(sIn)
          credRef.current.style.transform = `translate3d(0,${((1 - sIn) * 30).toFixed(2)}px,0)`
          credRef.current.style.filter = `blur(${((1 - sIn) * 8).toFixed(2)}px)`
        }
        if (island3dRef.current) {
          island3dRef.current.style.opacity = String(cIn)
          island3dRef.current.style.transform = `translate3d(${(sx * -10).toFixed(2)}px,${((1 - cIn) * 45 + sy * -8).toFixed(2)}px,0)`
        }
        if (cardRef.current) {
          cardRef.current.style.opacity = String(cIn)
          cardRef.current.style.transform = `perspective(900px) translate3d(${(sx * -14).toFixed(2)}px,${((1 - cIn) * 60 + sy * -10).toFixed(2)}px,0) rotateY(${(sx * 8).toFixed(2)}deg) rotateX(${(-sy * 8).toFixed(2)}deg)`
        }
        if (cardNumRef.current) {
          cardNumRef.current.textContent = String(Math.round(94 * seg(sp, 0.76, 0.9)))
        }
        if (sparkEl) {
          sparkEl.style.strokeDashoffset = (sparkLen * (1 - seg(sp, 0.77, 0.92))).toFixed(2)
        }
        featRowRefs.current.forEach((r, i) => {
          if (!r) return
          const k = ease(seg(sp, 0.76 + i * 0.025, 0.82 + i * 0.025))
          r.style.opacity = String(k)
          r.style.transform = `translateX(${((1 - k) * 40).toFixed(2)}px)`
        })
      }

      if (progBarRef.current) {
        progBarRef.current.style.transform = `scaleX(${sp.toFixed(4)})`
      }
      runStatsCountUp()
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [])

  const jumpToBeat = (e: React.MouseEvent<HTMLAnchorElement>, beat: number) => {
    e.preventDefault()
    const storyEl = storyRef.current
    if (!storyEl) return
    const maxScroll = Math.max(1, storyEl.offsetHeight - window.innerHeight)
    window.scrollTo({ top: storyEl.offsetTop + maxScroll * beat, behavior: 'smooth' })
  }

  let wordIdx = 0

  return (
    <>
      <nav className="moss-nav">
        <a className="logo" href="#story">
          <img
            src="/landing/agrisence-logo.png"
            alt="AgriSence official logo"
            width={30}
            height={30}
            className="logo-mark"
          />
          <span>AgriSence</span>
        </a>
        <div className="nav-menu">
          <a href="#sol">
            Solutions <span className="chev" />
          </a>
          <a href="#story" onClick={(e) => jumpToBeat(e, 0.8)}>
            Our tech <span className="chev" />
          </a>
          <a href="#ai-overview">
            Field AI <span className="chev" />
          </a>
          <a
            href="https://agrisence--agrisence-1dc30.us-central1.hosted.app"
            target="_blank"
            rel="noopener noreferrer"
          >
            Web App <span className="chev" />
          </a>
        </div>
        <a className="nav-cta" href="#download">
          <span>GET THE APP</span>
          <span className="nav-cta-sq">&rsaquo;</span>
        </a>
      </nav>

      <main>
        <section id="story" ref={storyRef}>
          <div className="stage">
            <div className="cam" ref={camRef}>
              <canvas id="cv" ref={cvRef} />
              <img
                className="plate"
                ref={plateRef}
                src="/landing/hero-still.webp"
                alt="Floating misty farm island"
              />
              <div className="mist" />
            </div>

            <video
              id="push"
              ref={pushRef}
              muted
              playsInline
              preload="auto"
              crossOrigin="anonymous"
              src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261106_025717_906b86d-9a9a-4dea-bab4-ae2454f8390e.mp4"
            />

            <div className="fog" ref={fogRef}>
              <div className="f0" />
              <div className="f1" />
              <div className="f2" />
            </div>

            <div className="layer" id="L0" ref={l0Ref}>
              <div className="hero-copy" ref={heroCopyRef}>
                <span className="chip">AI FARM INTELLIGENCE</span>
                <h1 ref={heroTitleRef}>
                  <span className="hero-line">
                    <span>Grow the Living Harvest</span>
                  </span>
                </h1>
              </div>
            </div>

            <div className="cam camF" ref={camFRef}>
              <img src="/landing/hero-cutout.webp" alt="" />
            </div>

            <div
              className="rock rk1"
              data-x="-.3"
              data-y="-.6"
              data-d="1.3"
              ref={(el) => {
                rockRefs.current[0] = el
              }}
            >
              <div className="bob">
                <img src="/landing/rocks-sheet.webp" alt="" />
              </div>
            </div>
            <div
              className="rock rk3"
              data-x="1"
              data-y=".55"
              data-d="1.8"
              ref={(el) => {
                rockRefs.current[1] = el
              }}
            >
              <div className="bob">
                <img src="/landing/rocks-sheet.webp" alt="" />
              </div>
            </div>

            <div className="layer" id="L1" ref={l1Ref}>
              <div className="hud" ref={hudRef}>
                <div className="hud-cross" />
                <span className="chip">AgriSence AI</span>
                <pre>{`CROP   LEAF SCANNER\nAI     GEMINI · GENKIT\nLANG   EN · HI · KN`}</pre>
                <div className="hud-frame" />
              </div>
              <div className="cap" ref={capRef}>
                Real-time farm intelligence.
                <br />
                Powered by Gemini AI, satellite
                <br />
                NDVI, and bilingual voice.
              </div>
              <div className="scroll-hint" ref={hintRef}>
                <span className="hint-circle">
                  <i />
                </span>
                <span>SCROLL TO EXPLORE</span>
              </div>
            </div>

            <div className="layer" id="L2" ref={l2Ref}>
              <div className="vision">
                <span className="chip" ref={vChipRef}>
                  Our vision
                </span>
                <h2>
                  {VISION_LINES.map((line, li) => (
                    <span key={line}>
                      {line.split(' ').map((word) => {
                        const cur = wordIdx++
                        return (
                          <span key={cur}>
                            <span
                              className="w"
                              ref={(el) => {
                                vWordRefs.current[cur] = el
                              }}
                            >
                              {word}
                            </span>{' '}
                          </span>
                        )
                      })}
                      {li < VISION_LINES.length - 1 ? <br /> : null}
                    </span>
                  ))}
                </h2>
                <p ref={vSubRef}>
                  16 farming tools built for every season — from soil prep to mandi sale.
                </p>
              </div>
            </div>

            <div className="layer" id="L3" ref={l3Ref}>
              <p className="acct">
                {ACCT_WORDS.map((word, idx) => (
                  <span key={idx}>
                    <span
                      className="w"
                      ref={(el) => {
                        acctWordRefs.current[idx] = el
                      }}
                    >
                      {word}
                    </span>{' '}
                  </span>
                ))}
              </p>
              {HOTSPOT_ITEMS.map((hs, i) => (
                <div
                  key={hs.label}
                  className={`hs${activeHotspot === i ? ' on' : ''}`}
                  style={{ left: hs.left, top: hs.top }}
                  onClick={() => setActiveHotspot(activeHotspot === i ? null : i)}
                  ref={(el) => {
                    hotspotRefs.current[i] = el
                  }}
                >
                  <span className="hs-dot" />
                  <span className="hs-lbl">
                    {hs.label} <em>{hs.value}</em>
                  </span>
                </div>
              ))}
            </div>

            <div className="layer" id="L4" ref={l4Ref}>
              <div className="cred" ref={credRef}>
                <span className="cred-tag">&#10005; AgriSence field station</span>
                <h3>Bilingual intelligence grounded in your land</h3>
              </div>

              <div className="island-3d-badge" ref={island3dRef}>
                <img
                  src="/landing/agrisence-island-3d.png"
                  alt="AgriSence 3D smart farm diorama"
                />
              </div>

              <div className="card" ref={cardRef}>
                <h4>
                  Field health &amp; yield
                  <br />
                  index
                </h4>
                <p className="card-sub">AgriSence · 12-month cycle</p>
                <div className="card-num-row">
                  <span className="card-num" ref={cardNumRef}>
                    0
                  </span>
                  <span className="card-unit">% index</span>
                </div>
                <span className="chip card-delta">+18% yield</span>
                <svg viewBox="0 0 220 70" width="220" height="70">
                  <polyline
                    ref={sparkRef}
                    fill="none"
                    stroke="#c6f35c"
                    strokeWidth="1.6"
                    points="0,60 30,55 60,57 90,44 120,46 150,30 180,24 214,10"
                  />
                  <circle cx="90" cy="44" r="2.4" fill="#fff" />
                  <circle cx="150" cy="30" r="2.4" fill="#fff" />
                  <circle cx="214" cy="10" r="3.4" fill="#c6f35c" />
                </svg>
                <div className="card-foot">KHARIF · RABI · ZAID · YEAR</div>
              </div>

              <div className="feats">
                {FEAT_ITEMS.map((item, i) => (
                  <div
                    key={item.idx}
                    className={`feat-row${activeFeat === i ? ' on' : ''}`}
                    onClick={() => setActiveFeat(i)}
                    ref={(el) => {
                      featRowRefs.current[i] = el
                    }}
                  >
                    <span className="idx">{item.idx}</span>
                    <span>{item.text}</span>
                    <span className="arr">&rarr;</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="prog">
              <div className="prog-bar" ref={progBarRef} />
            </div>
          </div>
        </section>

        <section id="sol" ref={solRef}>
          <div id="station" />
          <div className="sol-head">
            <div>
              <span className="chip">Our solutions</span>
              <h2>Validating every crop, field and harvest naturally</h2>
            </div>
            <p>
              Leaf camera diagnostics, orbital NDVI monitoring, soil nutrient advisory and local
              weather fused with live mandi pricing — built for Indian farmers on Android and Web.
            </p>
          </div>

          <div className="sol-grid">
            {[
              {
                tag: '[Crop Diagnostics]',
                title: ['Leaf disease &', 'soil NPK advisor'],
                desc: 'Snap a leaf photo to detect diseases, medicinal flora, and receive balanced fertilizer guidance even with intermittent connectivity.',
                bg: "url('/landing/mast-landscape.webp')",
                pos: '22% 70%',
                size: '260%',
              },
              {
                tag: '[Orbital & Weather]',
                title: ['Satellite NDVI &', 'spray verification'],
                desc: 'Map GPS plot boundaries to monitor canopy stress, water balance, and safe spraying weather windows in real time.',
                bg: "url('/landing/island-clouds.webp')",
                pos: '50% 50%',
                size: '190%',
              },
              {
                tag: '[Voice & Markets]',
                title: ['Bilingual AI &', 'live mandi rates'],
                desc: 'Speak or type in English, Hindi or Kannada to get step-by-step advice, compare mandi prices, and check subsidy eligibility.',
                bg: "url('/landing/editorial-fields.jpg')",
                pos: '62% 30%',
                size: '230%',
              },
            ].map((item) => (
              <div
                key={item.tag}
                className="sol-card"
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect()
                  const x = (e.clientX - r.left) / r.width - 0.5
                  const y = (e.clientY - r.top) / r.height - 0.5
                  e.currentTarget.style.transform = `perspective(1000px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`
                }}
                onPointerLeave={(e) => {
                  e.currentTarget.style.transform = ''
                }}
              >
                <div
                  className="sol-bg"
                  style={{
                    backgroundImage: item.bg,
                    backgroundPosition: item.pos,
                    backgroundSize: item.size,
                  }}
                />
                <div className="sol-ov" />
                <div className="sol-top">
                  <span className="mono">{item.tag}</span>
                  <span className="sol-arrow">&rarr;</span>
                </div>
                <div className="sol-bot">
                  <h3>
                    {item.title[0]}
                    <br />
                    {item.title[1]}
                  </h3>
                  <p>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="stats">
            {[
              { target: '16', dec: '0', suffix: '', label: 'AI tools in one app' },
              { target: '100', dec: '0', suffix: '+', label: 'Crops & mandis tracked' },
              { target: '3', dec: '0', suffix: '', label: 'Languages (EN · HI · KN)' },
              { target: '99.4', dec: '1', suffix: '%', label: 'Cloud sync uptime' },
            ].map((s, idx) => (
              <div key={s.label} className="stat">
                <div
                  className="stat-num"
                  data-target={s.target}
                  data-dec={s.dec}
                  data-suffix={s.suffix}
                  ref={(el) => {
                    statRefs.current[idx] = el
                  }}
                >
                  0
                </div>
                <div className="stat-lbl">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="agri-band" id="ai-overview">
            <div>
              <div className="brand-lockup" id="download">
                <img
                  src="/landing/agrisence-logo.png"
                  alt="AgriSence official logo"
                  width={28}
                  height={28}
                />
                <span className="chip">AgriSence Mobile + AI</span>
              </div>
              <h3>Smart farm operating system for every plot</h3>
              <p>
                Built on Gemini AI, Firebase real-time sync, Google Maps field polygon mapping, and
                Expo React Native — bringing transparent farm records, voice AI, and market
                visibility into every farmer&apos;s pocket.
              </p>
              <div className="stack-tags">
                <span className="stack-tag">Gemini AI</span>
                <span className="stack-tag">Genkit Flows</span>
                <span className="stack-tag">Firestore Sync</span>
                <span className="stack-tag">Google Maps GPS</span>
                <span className="stack-tag">Android 8+ Offline</span>
              </div>
              <div className="btn-row">
                <a
                  className="btn-primary"
                  href="https://github.com/balaraj74/AgriSence/releases/download/v1.0.1/app-release.apk"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Download Android APK</span>
                  <span className="btn-lime-dot">&rsaquo;</span>
                </a>
                <a
                  className="btn-secondary"
                  href="https://agrisence--agrisence-1dc30.us-central1.hosted.app"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Open Live Web App</span>
                  <span className="btn-lime-dot">&rsaquo;</span>
                </a>
                <a
                  className="mono"
                  href="https://github.com/balaraj74/AgriSence/releases/tag/v1.0.1"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#2c4434', textDecoration: 'underline', textUnderlineOffset: '4px' }}
                >
                  Release v1.0.1 &middot; Free &middot; Offline Ready
                </a>
              </div>
            </div>
            <div className="agri-3d-wrap">
              <img
                src="/landing/agrisence-island-3d.png"
                alt="AgriSence 3D smart crop and sensor plot"
              />
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
