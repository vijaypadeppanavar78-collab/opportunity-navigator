# Opportunity Navigator — Design System

**Version:** 1.0  
**Status:** Initial design baseline  
**Purpose:** Single source of truth for the platform's visual design. Frontend work must follow these tokens and rules unless this document is deliberately updated.

---

## 1. Design direction

Opportunity Navigator should feel like a **discovery and exploration product**, not a school portal, corporate HR dashboard, or children's toy app.

- **Personality:** curious, energetic, trustworthy, optimistic, practical.
- **Audience:** students across age groups, primarily middle- and high-school students; guardian experiences should feel reassuring and clear.
- **Visual style:** clean layouts, editorial hierarchy, generous whitespace, expressive but restrained color, rounded cards, strong typography.
- **Avoid:** childish cartoon styling, overly corporate UI, excessive gradients, cluttered dashboards, fake progress/gamification, and visual pressure to choose a career too early.

### Design principles
1. **Exploration over pressure:** encourage browsing and trying things; avoid implying that students must commit to a career.
2. **Clarity over decoration:** information, next steps, age suitability, cost and safety details must be easy to find.
3. **Color with purpose:** use accents to highlight actions and category identity—not to color every surface.
4. **Accessible by default:** contrast, keyboard navigation, readable type, focus states, and touch targets are requirements.
5. **Trust:** verified opportunities, provider status and safety information must have consistent, unmistakable visual treatment.

---

## 2. Brand palette

```css
:root {
  --color-brand-900: #16324F;
  --color-brand-700: #245B78;
  --color-brand-500: #2D8195;
  --color-brand-100: #E5F3F5;
  --color-accent: #FFB454;
  --color-accent-strong: #E98B2A;
  --color-coral: #F07868;

  --color-background: #F7F9FC;
  --color-surface: #FFFFFF;
  --color-surface-muted: #EEF2F6;
  --color-border: #DCE4EC;
  --color-text: #172B3A;
  --color-text-muted: #5D6F7E;
  --color-text-subtle: #758493;

  --color-success: #237A55;
  --color-success-bg: #E7F5ED;
  --color-warning: #A65B12;
  --color-warning-bg: #FFF3DF;
  --color-danger: #B83C46;
  --color-danger-bg: #FCEBED;
  --color-info: #245B78;
  --color-info-bg: #E8F2F8;

  --font-sans: "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --radius-control: 10px;
  --radius-card: 14px;
  --radius-cta: 12px;
  --content-max-width: 1200px;
}
```

## 3. Typography, Spacing & Breakpoints

- Primary font: `Inter`, sans-serif fallback (`system-ui`, `-apple-system`, `BlinkMacSystemFont`, `"Segoe UI"`).
- Base grid: `4px` (`space-1` through `space-20`).
- Breakpoints: Mobile `<= 639px`, Tablet `640px–1023px`, Desktop `>= 1024px`, Wide `>= 1440px`.
- Interactive targets: `44px` standard height / `44x44px` minimum touch target.
- Accessibility: WCAG 2.2 AA target, visible keyboard focus rings, never convey status by color alone.
- Respect `prefers-reduced-motion`; transition duration `150–200ms`.
