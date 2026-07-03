# Design Guidelines: Automated Dataset Cleaner & Visualizer

## Design Approach

**Selected Approach:** Design System + Reference Hybrid

Drawing inspiration from **Linear** (clean data interfaces, subtle interactions) and **Notion** (card-based layouts, generous whitespace) while following modern productivity app principles. This application is utility-focused with information-dense content requiring clarity and efficiency over visual flair.

**Key Design Principles:**
- Data clarity above all: Let content breathe, minimize decorative elements
- Progressive disclosure: Complex features revealed contextually
- Instant feedback: Visual confirmation for every action
- Spatial consistency: Predictable layouts across all pages

---

## Typography System

**Font Family:** Inter (Google Fonts)
- **Headings:** Inter Semi-Bold (600)
- **Body:** Inter Regular (400)
- **Data/Code:** Inter Medium (500) or JetBrains Mono for tabular data
- **UI Elements:** Inter Medium (500)

**Type Scale:**
- Page Titles: text-3xl (30px)
- Section Headings: text-xl (20px)
- Card Titles: text-lg (18px)
- Body Text: text-base (16px)
- Labels/Captions: text-sm (14px)
- Data Values: text-sm (14px)
- Helper Text: text-xs (12px)

**Line Heights:** Use relaxed leading for readability (leading-relaxed for body, leading-tight for headings)

---

## Layout System

**Spacing Primitives:** Consistent use of Tailwind units **2, 4, 6, 8, 12, 16**
- Micro spacing (between related items): p-2, gap-2
- Component internal padding: p-4, p-6
- Card padding: p-6, p-8
- Section spacing: py-12, py-16
- Page margins: px-8, px-12

**Container Strategy:**
- Max width: max-w-7xl (1280px) for main content
- Data grids: Can extend to max-w-screen-2xl when needed
- Centered layout: mx-auto
- Consistent page padding: px-8 md:px-12

**Grid Systems:**
- Dashboard: CSS Grid with 12-column system (grid-cols-12)
- Card grids: 2-3 columns on desktop (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)
- Two-panel layouts: 2:3 ratio for sidebar:main content

---

## Component Library

### Navigation
- **Top Navigation Bar:** Fixed position, height h-16, contains logo, page tabs, user menu
- **Breadcrumbs:** Show workflow progress (Upload → Analyze → Fix → Clean → Visualize → Export)
- **Tab Navigation:** Horizontal tabs with underline indicator for multi-section pages

### Cards
- **Primary Cards:** Rounded corners (rounded-lg), shadow-sm, border border-slate-200, padding p-6
- **Info Cards:** Smaller, compact cards for metrics (p-4)
- **Interactive Cards:** Subtle hover lift (hover:shadow-md transition-shadow)

### Data Display
- **Data Grid:** Full-featured table with:
  - Fixed header row (sticky top-0)
  - Alternating row backgrounds (stripe pattern)
  - Resizable columns with drag handles
  - Cell highlighting for edited values
  - Right-aligned numeric data
  - Compact row height (h-10)
  
- **Statistics Cards:** 3-4 column grid showing key metrics
  - Large number display (text-3xl)
  - Label below (text-sm)
  - Icon or visual indicator

### Forms & Inputs
- **Input Fields:** Height h-10, rounded-md, border focus state with ring
- **Dropdowns:** Custom styled with icons, max-height with scroll
- **Buttons:**
  - Primary: Solid fill, medium size (px-6 py-2.5)
  - Secondary: Outline style
  - Ghost: Text only with hover background
  - Icon buttons: Square (w-10 h-10)

### Upload Zone
- **Drag-drop Area:** Large dashed border (border-2 border-dashed), centered content, min-height min-h-64
- **States:** Default, hover (border solid), dragging over (background tint), uploading (progress bar)

### Visualizations
- **Chart Container:** Card wrapper with toolbar
  - Header: Chart title (left), actions (right: settings, download, maximize, delete)
  - Canvas: Full-width Plotly chart with responsive sizing
  - Footer: Optional chart description or data range
  
- **Dashboard Grid:** Drag-and-drop layout
  - Grid gaps: gap-6
  - Chart cards: Variable sizes (1x1, 2x1, 1x2 grid units)
  - Resize handles on corners

### Sidebar Panels
- **Left Sidebar (Tools):** Width w-64, fixed position, scrollable
  - Accordion sections for operation groups
  - Active state highlighting
  
- **Right Sidebar (Properties):** Width w-80, context-sensitive controls
  - Tabbed interface for multiple property groups
  - Form controls with immediate preview

### Modals & Overlays
- **Modal Dialogs:** Centered, max-w-2xl, backdrop blur
- **Slide-over Panels:** Right-side slide-in for detailed forms (w-96)
- **Tooltips:** Small, instant appearance on hover, max-w-xs

### Feedback Elements
- **Progress Bars:** Linear indicators with percentage, indeterminate for unknown duration
- **Toast Notifications:** Top-right position, auto-dismiss, stacked
- **Loading States:** Skeleton screens for data grids, spinner for buttons
- **Empty States:** Centered icon + message + action button

### Data Quality Display
- **Quality Score:** Circular progress ring (large, prominent)
  - Size: w-32 h-32
  - Score inside with large text
  - Label below
  
- **Issue Badges:** Pill-shaped counters with icons
  - Small size (px-3 py-1)
  - Icon + count + label

---

## Page-Specific Layouts

### Upload Page
- Centered single-column layout (max-w-2xl)
- Large dropzone taking 60% viewport height
- File preview appears below in expanding card

### Analysis Page
- Three-column grid (equal width) for detection cards
- Full-width preview table below with fixed header
- Sticky action bar at bottom

### Cleaning/Manual Operations Pages
- Three-panel layout: Left sidebar (w-64) + Main content (flex-1) + Right sidebar (w-80)
- Main content: Full data grid with toolbar above
- Sticky toolbars for quick access

### Visualization Page
- Top: Horizontal scrolling suggested charts (h-48 thumbnails)
- Main: Drag-drop dashboard canvas (full width)
- Right: Chart builder panel (slide-over when active)

### Export Page
- Centered three-column grid (max-w-5xl)
- Large action cards with icons and descriptions

---

## Interaction Patterns

- **Hover States:** Subtle elevation (shadow-md), background lightening
- **Active States:** Slight scale down (scale-[0.98])
- **Transitions:** Duration-200 for most interactions
- **Focus:** Ring-2 ring-offset-2 for keyboard navigation
- **Drag-and-drop:** Visual feedback (opacity-50 while dragging, dotted outline for drop zones)

---

## Animations

**Use Sparingly:**
- Slide-in for sidebars and modals (transform translateX)
- Fade-in for toast notifications
- Smooth transitions for accordion expand/collapse
- Data loading: Skeleton screens (no spinners unless button-level)

**No animations for:**
- Chart rendering (instant display)
- Table updates (instant, with highlight)
- Tab switching (instant content swap)

---

## Accessibility

- All interactive elements: min-height h-10 (40px touch target)
- Keyboard navigation: Clear focus indicators throughout
- Form inputs: Proper labels, error states, helper text
- Data tables: Semantic HTML with proper headers
- Screen reader: aria-labels for icon-only buttons

---

## Images

**Hero Images:** NOT APPLICABLE - This is a data tool, no marketing hero needed

**Functional Images:**
- **Empty State Illustrations:** Simple line art for "No data uploaded", "No charts created" (centered, w-48 h-48)
- **File Type Icons:** Small icons (w-8 h-8) next to file names in upload preview
- **Chart Type Icons:** Visual previews in suggested charts carousel (w-full h-32)

All functional images should be SVG icons from Heroicons or similar, not photos.