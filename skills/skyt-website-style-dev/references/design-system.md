# SKYT Systems Website — Design System Reference

Copy-paste foundation and component recipes extracted verbatim from the live site. When a value here disagrees with
the codebase at `/path/to/your/project`, the codebase wins.

## Contents
1. Color tokens (CSS variables)
2. Tailwind config extension
3. globals.css — full component & animation layer
4. Animated gradient background (the signature)
5. Poppins font setup (Next.js)
6. Component recipes (cards, buttons, badges, stats, header, hero, FAQ, scroll-reveal, marquee)

---

## 1. Color tokens

```css
:root {
  --background: #2b3327;       /* deep green-gray — dominant canvas */
  --foreground: #ffffff;       /* primary text */
  --green-primary: #2f3a2c;    /* deep green — secondary surfaces */
  --green-secondary: #475d43;  /* rich green — gradients, hovers */
  --accent-beige: #bbac8b;     /* beige/gold — primary CTAs, emphasis */
  --neutral-sand: #cbc4b8;     /* light sand — glow color, soft accents */
  --accent-blue: var(--green-primary); /* legacy alias — NOT actually blue */
}
```

---

## 2. Tailwind config extension

Merge into `theme.extend` (the site runs Tailwind 3.4):

```js
extend: {
  fontFamily: {
    // legacy name 'inter' maps to Poppins on purpose — keep it for codebase consistency
    inter: ['var(--font-poppins)', 'sans-serif'],
  },
  colors: {
    background: 'var(--background)',
    foreground: 'var(--foreground)',
    'accent-blue': 'var(--accent-blue)',
    green: {
      primary: 'var(--green-primary)',
      secondary: 'var(--green-secondary)',
    },
    beige: 'var(--accent-beige)',
    sand: 'var(--neutral-sand)',
  },
  backgroundImage: {
    'radial-gradient': 'radial-gradient(circle, var(--accent-blue) 0%, transparent 70%)',
  },
  animation: {
    marquee: 'marquee 20s linear infinite',
  },
  keyframes: {
    marquee: {
      '0%': { transform: 'translateX(0)' },
      '100%': { transform: 'translateX(-50%)' },
    },
  },
  container: {
    center: true,
    padding: { DEFAULT: '1rem', sm: '1.5rem', lg: '2rem' },
    screens: { sm: '640px', md: '768px', lg: '1024px', xl: '1280px', '2xl': '1536px', '3xl': '1800px' },
  },
}
```

---

## 3. globals.css — full component & animation layer

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --background: #2b3327;
  --foreground: #ffffff;
  --green-primary: #2f3a2c;
  --green-secondary: #475d43;
  --accent-beige: #bbac8b;
  --neutral-sand: #cbc4b8;
  --accent-blue: var(--green-primary);
}

@layer base {
  html { scroll-behavior: smooth; }
  body { @apply bg-background text-foreground; }
}

/* Soft breathing white glow — used on hero headings */
@keyframes minGlow {
  0%   { text-shadow: 0 0 9px #ffffff; }
  50%  { text-shadow: 0 0 5px #ffffff; }
  100% { text-shadow: 0 0 9px #ffffff; }
}
.min-glow { animation: minGlow 3s ease-in-out infinite; color: #ffffff; }

@layer components {
  .heading-1 {
    @apply text-4xl md:text-5xl lg:text-6xl font-bold text-foreground;
    letter-spacing: 0.5px;
  }
  .heading-2 { @apply text-3xl md:text-4xl font-bold text-foreground; letter-spacing: 0.3px; }
  .heading-3 { @apply text-2xl md:text-3xl font-bold text-foreground; }
  .paragraph { @apply text-base md:text-lg text-foreground/80; }

  .button-primary {
    @apply px-6 py-3 rounded-lg font-semibold transition-colors duration-200;
    background-color: var(--accent-beige);
    color: var(--background);
  }
  .button-primary:hover {
    background-color: color-mix(in oklab, var(--accent-beige) 85%, var(--green-secondary) 15%);
  }
  .button-primary:focus {
    @apply outline-none ring-2 ring-offset-2;
    --tw-ring-color: var(--accent-beige);
    --tw-ring-offset-color: var(--background);
  }

  .button-secondary {
    @apply px-6 py-3 rounded-lg font-semibold transition-colors duration-200;
    background-color: var(--green-primary);
    color: var(--accent-beige);
  }
  .button-secondary:hover {
    background-color: color-mix(in oklab, var(--green-primary) 85%, var(--accent-beige) 15%);
  }
  .button-secondary:focus {
    @apply outline-none ring-2 ring-offset-2;
    --tw-ring-color: var(--green-primary);
    --tw-ring-offset-color: var(--background);
  }
}

/* Drifting gradient keyframes — each background layer uses a different one */
@keyframes gradient-5 { 0%{background-position:40% 10%} 25%{background-position:5% 60%} 50%{background-position:80% 35%} 75%{background-position:20% 90%} 100%{background-position:40% 10%} }
@keyframes gradient-6 { 0%{background-position:0% 100%} 20%{background-position:100% 10%} 45%{background-position:70% 80%} 70%{background-position:10% 20%} 100%{background-position:0% 100%} }
@keyframes gradient-7 { 0%{background-position:90% 30%} 30%{background-position:30% 70%} 60%{background-position:60% 10%} 100%{background-position:90% 30%} }
@keyframes gradient-8 { 0%{background-position:10% 10%} 25%{background-position:90% 20%} 50%{background-position:40% 90%} 75%{background-position:80% 40%} 100%{background-position:10% 10%} }
@keyframes gradient-9 { 0%{background-position:50% 50%} 33%{background-position:0% 100%} 66%{background-position:100% 0%} 100%{background-position:50% 50%} }

.animate-gradient-5 { animation: gradient-5 35s ease-out infinite;    background-size: 400% 400%; }
.animate-gradient-6 { animation: gradient-6 34s ease-in-out infinite; background-size: 400% 400%; }
.animate-gradient-7 { animation: gradient-7 50s ease-in-out infinite; background-size: 400% 400%; }
.animate-gradient-8 { animation: gradient-8 42s ease-in-out infinite; background-size: 500% 500%; }
.animate-gradient-9 { animation: gradient-9 28s ease-in-out infinite; background-size: 400% 400%; }

/* Pulsing green CTA glow */
@keyframes buttonGlow {
  0%   { box-shadow: 0 0 5px rgba(56,105,49,0.5), 0 0 10px rgba(56,105,49,0.3); }
  50%  { box-shadow: 0 0 10px rgba(56,105,49,0.7), 0 0 20px rgba(56,105,49,0.5); }
  100% { box-shadow: 0 0 5px rgba(56,105,49,0.5), 0 0 10px rgba(56,105,49,0.3); }
}
.button-glow { animation: buttonGlow 1.5s ease-in-out infinite; }

/* Heading fade-up on reveal */
@keyframes heading-fade-in { 0%{opacity:0;transform:translateY(20px)} 100%{opacity:1;transform:translateY(0)} }
.heading-animate { opacity:0; transform:translateY(20px); transition: opacity .5s ease-out, transform .5s ease-out; }
.heading-animate.visible { opacity:1; transform:translateY(0); }

.bg-gradient-to-br, .bg-gradient-to-tr, .bg-gradient-to-bl { background-size: 200% 200%; background-position: center; }

/* Cursor-tracking radial glow overlay (optional flourish) */
.glow-overlay {
  --glow-size: 25rem;
  position: absolute; inset: 0; pointer-events: none; user-select: none;
  opacity: var(--glow-opacity, 0);
  mask: radial-gradient(var(--glow-size) var(--glow-size) at var(--glow-x) var(--glow-y), var(--glow-color) 1%, transparent 50%);
  transition: 400ms mask ease; will-change: mask;
}
```

---

## 4. Animated gradient background (the signature)

This fixed stack sits behind every page (`-z-10`). It's what makes the site feel alive. Place it once in the root
layout, then render page content in a `relative z-10` wrapper.

```jsx
{/* Fixed drifting multi-layer green gradient */}
<div className="fixed inset-0 -z-10">
  <div className="absolute inset-0 bg-gradient-to-bl from-[#2b3327]/100 via-[#2f3a2c]/30 to-[#ffffff]/10 animate-gradient-5"></div>
  <div className="absolute inset-0 bg-gradient-to-tr from-[#000000]/90 via-[#2f3a2c]/80 to-[#000000]/80 animate-gradient-6 mix-blend-screen"></div>
  <div className="absolute inset-0 bg-gradient-to-tr from-[#ffffff]/70 via-[#000000]/100 to-[#2f3a2c]/80 animate-gradient-7"></div>
  <div className="absolute inset-0 bg-gradient-to-br from-[#1a1f18]/0 via-[#2f3a2c]/25 to-transparent animate-gradient-8"></div>
  <div className="absolute inset-0 bg-gradient-to-tl from-transparent via-[#2b3327]/20 to-[#1a1f18]/0 animate-gradient-9"></div>
</div>

<div className="relative z-10">{children}</div>
```

Body must be the base green so seams never show: `<body className="min-h-screen overflow-y-auto bg-[#2b3327]">`.

---

## 5. Poppins font setup (Next.js App Router)

```tsx
import { Poppins } from 'next/font/google'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
})

// <html className={`${poppins.variable} scroll-smooth`}>
// <body className={`${poppins.className} min-h-screen overflow-y-auto bg-[#2b3327]`}>
```

For non-Next stacks: load Poppins 400–700 from Google Fonts and set it as the default sans family; map a `font-inter`
utility to it if you want to reuse the site's class names verbatim.

---

## 6. Component recipes

### Frosted card (workhorse surface)
```jsx
<div className="bg-[#2B3327] backdrop-blur-sm rounded-xl p-8 shadow-lg
                transform transition-all duration-300
                hover:scale-[1.02] hover:shadow-2xl hover:shadow-[#cbc4b8]/20">
  {/* ... */}
</div>
```
Lighter frosted variant (over the gradient): `bg-gray-800/50 backdrop-blur-sm rounded-xl p-8 shadow-lg`.
Hover-lift variant adds `transform: translateY(-5px)` + `box-shadow: 0 8px 30px rgba(203,196,184,0.15)`.

### Hero headings
```jsx
<h1 className="text-3xl md:text-4xl lg:text-5xl xl:text-7xl 2xl:text-8xl font-bold mb-6 font-inter min-glow">
  SYSTEMS.
</h1>
```
Stacked one-word lines, each with `min-glow`. Subhead in italic `text-base md:text-lg lg:text-xl xl:text-2xl`.

### Primary / secondary buttons (pill)
```jsx
<a href="#booking" className="button-primary px-6 py-4 rounded-full text-base transition-all duration-300 font-inter">
  Get Your Agency Systems Audit
</a>
<a href="#process" className="button-secondary px-6 py-4 rounded-full text-base transition-all duration-300 font-inter">
  See How It Works
</a>
```
Buttons override the base `rounded-lg` to `rounded-full` for the pill look. Add `button-glow` to make a CTA pulse.
Below CTAs, a small reassurance line: `text-sm text-[#bbac8b]/70 font-inter`.

### Section heading
```jsx
<h2 className="text-4xl font-bold text-center mb-16 text-white font-inter">Section Title</h2>
```
(`mb-12`/`mb-24` also used depending on density.)

### Number badge + step card (Process)
```jsx
<div className="bg-[#2B3327] backdrop-blur-sm rounded-xl p-8 shadow-lg hover:shadow-2xl hover:shadow-[#cbc4b8]/20 transition-all duration-300">
  <div className="flex items-center gap-4">
    <div className="w-16 h-16 bg-[#cbc4b8]/10 rounded-full flex items-center justify-center shrink-0">
      <span className="text-3xl font-bold text-[#cbc4b8]">1</span>
    </div>
    <div>
      <h3 className="text-2xl font-bold text-white font-inter">Audit</h3>
      <p className="text-gray-300 mt-2">Description…</p>
    </div>
  </div>
  <div className="border-t border-gray-700/50 pt-4 mt-6">
    {/* checklist items */}
    <li className="flex items-start">
      <svg className="w-5 h-5 text-[#cbc4b8] mr-2 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
      <span className="text-gray-300">item</span>
    </li>
  </div>
</div>
```

### Stat block
```jsx
<div className="text-center">
  <div className="text-2xl font-bold text-[#bbac8b]">40%</div>
  <div className="text-sm text-gray-400">Increased efficiency</div>
</div>
```
On a green strip: wrap in `<section className="py-8 bg-[#2f3a2c]/50 border-y border-white/10">`, values `text-[#bbac8b] font-bold text-2xl md:text-3xl`, sublabels `text-white/70 text-sm`.

### Sticky header
```jsx
<header className={`fixed w-full z-50 transition-all duration-300 ${
  isScrolled ? 'backdrop-blur-md shadow-md' : 'bg-transparent'
}`}>
  <nav className="container mx-auto px-6 py-2">
    {/* logo left, centered nav links, beige pill CTA right */}
    <a className="text-gray-300 hover:text-white transition-colors text-base md:text-lg font-inter">The Process</a>
  </nav>
</header>
```
`isScrolled` toggled by a `scroll` listener at `window.scrollY > 0`. Mobile menu panel: `bg-gray-900/80 backdrop-blur-md p-4 shadow-lg`.

### FAQ accordion
```jsx
<button onClick={toggle} className="w-full text-left bg-gray-800/50 backdrop-blur-sm p-6 rounded-lg flex justify-between items-center hover:bg-gray-700/50 transition-colors">
  <h3 className="text-xl font-semibold text-white font-inter">{question}</h3>
  <svg className={`w-6 h-6 text-white transform transition-transform ${open ? 'rotate-180' : ''}`} .../>
</button>
<div className={`overflow-hidden transition-all duration-300 ${open ? 'max-h-96 py-4' : 'max-h-0'}`}>
  <div className="bg-gray-800/30 backdrop-blur-sm p-6 rounded-b-lg">
    <p className="text-gray-300">{answer}</p>
  </div>
</div>
```

### Scroll-reveal (IntersectionObserver, smooth ratio fade)
```jsx
useEffect(() => {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const el = entry.target as HTMLElement
      el.style.opacity = Math.pow(entry.intersectionRatio, 0.5).toString()
    })
  }, { threshold: Array.from({ length: 40 }, (_, i) => i / 39), rootMargin: '50px 0px' })
  document.querySelectorAll('.reveal-step').forEach(s => observer.observe(s))
  return () => observer.disconnect()
}, [])
```
Pair with `.reveal-step { transition: opacity 1s ease-out; }` and an inner card that lifts on hover:
```css
.reveal-step:hover .card { transform: translateY(-5px); box-shadow: 0 8px 30px rgba(203,196,184,0.15); }
```
Simpler alternative: the `.heading-animate` / `.heading-animate.visible` class pair toggled by a basic observer.

### Marquee (logo strip)
```jsx
<div className="overflow-hidden">
  <div className="flex animate-marquee whitespace-nowrap">{/* duplicate the row so -50% wraps seamlessly */}</div>
</div>
```

---

## Quick application checklist
- [ ] `#2b3327` body background + fixed animated gradient stack behind `relative z-10` content
- [ ] Poppins loaded, set as default font
- [ ] Color CSS variables + Tailwind extension in place
- [ ] `globals.css` component layer (`.button-*`, `.heading-*`, glows, keyframes) copied
- [ ] Cards: `rounded-xl p-8 shadow-lg backdrop-blur-sm` + hover lift/glow
- [ ] Buttons: beige/green `rounded-full` pills
- [ ] Section headings: centered `text-4xl font-bold mb-16`
- [ ] Beige reserved for CTAs + emphasis numbers; sand used as glow only
- [ ] Gentle continuous motion (drifting bg, soft glows, scroll fade-up, hover lift)
