# Airbnb Design System Analysis

> Source: https://www.airbnb.com/  
> Measured: May 17, 2026  
> Analysis by DesignMD

---

---
name: Airbnb
url: https://www.airbnb.com/
colors:
  primary: '#ff385c'
  primary-darker: '#e00b41'
  background: '#ffffff'
  surface: '#f2f2f2'
  text-primary: '#222222'
  text-muted: '#6a6a6a'
  text-disabled: '#c1c1c1'
  text-inverse: '#ffffff'
  border: '#dddddd'
  border-muted: '#b0b0b0'
typography:
  display:
    family: 'Airbnb Cereal VF'
    size: 20px
    weight: 600
    line-height: 1.2
  body:
    family: 'Airbnb Cereal VF'
    size: 14px
    weight: 400
    line-height: 1.5
  heading:
    family: 'Airbnb Cereal VF'
    size: 16px
    weight: 600
    line-height: 1.4
  caption:
    family: 'Airbnb Cereal VF'
    size: 12px
    weight: 400
    line-height: 1.5
spacing:
  base: 4px
  scale: [4, 8, 12, 16, 20, 24, 32, 40, 48]
radius:
  sm: 8px
  md: 14px
  lg: 32px
  full: 9999px
elevation:
  card: 'rgba(0, 0, 0, 0.02) 0px 0px 0px 1px, rgba(0, 0, 0, 0.16) 0px 2px 4px 0px'
  search-bar: 'rgba(0, 0, 0, 0.02) 0px 0px 0px 1px, rgba(0, 0, 0, 0.04) 0px 2px 6px 0px, rgba(0, 0, 0, 0.1) 0px 4px 8px 0px'
  popover: 'rgba(0, 0, 0, 0.02) 0px 0px 0px 1px, rgba(0, 0, 0, 0.1) 0px 8px 24px 0px'
components:
  button-primary:
    bg: '{colors.primary}'
    text: '{colors.text-inverse}'
    radius: '{radius.sm}'
    padding: '14px 24px'
  card:
    bg: '{colors.background}'
    radius: '{radius.md}'
    shadow: '{elevation.card}'
  input:
    bg: '{colors.background}'
    border: '1px solid {colors.border}'
    radius: '{radius.lg}'
---

## 1. Visual Theme & Atmosphere
Airbnb's design system is built on a foundation of clarity, trust, and approachability. It uses its custom font, `Airbnb Cereal VF`, to create a friendly and recognizable voice across the entire platform. The visual hierarchy is driven by high-quality photography, which serves as the core content, framed by a clean, grid-based layout with generous whitespace. The color palette is predominantly neutral, using `#ffffff` for backgrounds and `#222222` for primary text, which makes the signature "Rausch" pink-red (`#ff385c`) a powerful and effective accent for key calls-to-action like the search button.

The interface feels light and responsive, with subtle CSS transitions on interactive elements. Depth is created through soft, multi-layered shadows, particularly on the floating search bar which uses a shadow of `rgba(0, 0, 0, 0.1) 0px 4px 8px 0px`. Rounded corners are used consistently across cards (`14px`), buttons (`8px`), and the main search input (`32px`), reinforcing the brand's soft and welcoming aesthetic. There are no gradients or heavy-handed visual effects; the focus is on showcasing content within a simple, intuitive, and trustworthy container.

**Key Characteristics:**
*   **Signature Font:** `Airbnb Cereal VF` is used for all typography, defining the brand's voice.
*   **Photography-first:** Large, high-quality images dominate the layout.
*   **Iconic Accent:** The `#ff385c` pink-red is used exclusively for primary actions.
*   **Soft Corners:** A consistent radius scale of `8px`, `14px`, and `32px` is applied throughout.
*   **Subtle Depth:** Soft shadows like `rgba(0, 0, 0, 0.16) 0px 2px 4px 0px` lift elements.
*   **Neutral Foundation:** The core palette is a simple `#ffffff` background with `#222222` text.
*   **Generous Whitespace:** Ample spacing between elements creates a calm, uncluttered feel.

## 2. Color Palette & Roles
The palette is minimal and functional, relying on a strong primary accent and a range of neutral grays for structure and text.

### Primary
*   **Rausch (`#ff385c`)**: The iconic brand pink-red. Used for primary calls-to-action, the logo, and key interactive highlights.
*   **Rausch Darker (`#e00b41`)**: A deeper shade of the primary color, used for accents or hover/active states.

### Neutral Scale
*   **Text Primary (`#222222`)**: The default color for all primary text, including headings and body copy.
*   **Text Muted (`#6a6a6a`)**: Used for secondary information, sub-labels, and descriptive text to create a clear hierarchy.
*   **Text Disabled (`#c1c1c1`)**: For placeholder text in inputs and disabled states. This color has poor contrast on white and should be used cautiously.
*   **Text Inverse (`#ffffff`)**: Used for text on dark or primary-colored backgrounds, such as within the primary button.
*   **Black (`#000000`)**: Used sparingly for high-emphasis text, such as the star rating icon.

### Surface & Borders
*   **Background (`#ffffff`)**: The primary background color for the entire application.
*   **Surface (`#f2f2f2`)**: A light gray used for subtle backgrounds on interactive elements like icon buttons on hover.
*   **Border (`#dddddd`)**: The standard color for dividers and subtle borders on elements like the search bar.
*   **Border Muted (`#b0b0b0`)**: A slightly darker gray for borders that need more definition.

## 3. Typography Rules
All typography is set in the custom variable font `Airbnb Cereal VF`, which gives the brand a unique and consistent voice. Weights are used to establish hierarchy, primarily `400` for body and `600` for headings.

*   **Font Family**: `Airbnb Cereal VF, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol'`
*   **Monospace Fallback**: `'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace`

### Hierarchy
| Role | Font | Size | Weight | Line Height | Letter Spacing | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Display** | Airbnb Cereal VF | 20px | 600 | 1.2 | normal | Used for section titles like "Popular homes". |
| **H2** | Airbnb Cereal VF | 16px | 600 | 1.4 | normal | Used for secondary headings. |
| **H3 / Card Title** | Airbnb Cereal VF | 14px | 600 | 1.3 | normal | Used for the titles of listing cards. |
| **Body (Large)** | Airbnb Cereal VF | 16px | 400 | 1.5 | normal | Used in some larger text blocks. |
| **Body (Default)** | Airbnb Cereal VF | 14px | 400 | 1.5 | normal | The most common text size for descriptions. |
| **Caption** | Airbnb Cereal VF | 12px | 400 | 1.5 | normal | Used for metadata, dates, and tertiary info. |
| **Small Caption** | Airbnb Cereal VF | 11px | 400 | 1.5 | normal | The smallest text size, for minor details. |

### Principles
*   **One Family, Many Voices**: The `Airbnb Cereal VF` variable font provides all necessary weights and styles, ensuring brand consistency without needing multiple font files.
*   **Clarity Through Contrast**: Hierarchy is created primarily through size and weight, not color. Most text is `#222222`.
*   **Comfortable Line Length**: Text blocks are kept at a reasonable width to ensure comfortable reading, supported by a generous line height of `1.5`.

## 4. Component Stylings

### Buttons
Airbnb's primary button is the circular search icon, while secondary actions are text-based with soft containers.

#### Primary Button (Search)
The main call-to-action, a circular icon button with the brand's primary color.

```css
.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 48px;
  width: 48px;
  padding: 16px;
  background: var(--color-primary, #ff385c);
  color: var(--color-text-inverse, #ffffff);
  border: none;
  border-radius: 9999px;
  cursor: pointer;
  transition: background-color 0.2s ease-out, transform 0.1s ease-out;
}

.btn-primary:hover {
  background: var(--color-primary-darker, #e00b41); /* inferred from screenshot */
}

.btn-primary:active {
  background: var(--color-primary-darker, #e00b41);
  transform: scale(0.95);
}

.btn-primary:disabled {
  background-color: #dddddd;
  cursor: not-allowed;
}
```

#### Secondary Button
Used for important but non-primary actions like "Become a host".

```css
.btn-secondary {
  padding: 11px 12px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-primary, #222222);
  background-color: var(--color-background, #ffffff);
  border: none;
  border-radius: 20px;
  cursor: pointer;
  transition: background-color 0.2s ease-out;
}

.btn-secondary:hover {
  background-color: var(--color-surface, #f2f2f2);
}

.btn-secondary:active {
  transform: scale(0.98);
  background-color: #dddddd; /* inferred from screenshot */
}

.btn-secondary:disabled {
  color: #b0b0b0;
  background-color: transparent;
  cursor: not-allowed;
}
```

#### Ghost Button
Used for tertiary actions and navigation elements that don't require a container.

```css
.btn-ghost {
  padding: 8px 12px;
  font-size: 14px;
  font-weight: 400;
  color: var(--color-text-primary, #222222);
  background-color: transparent;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s ease-out;
}

.btn-ghost:hover {
  background-color: var(--color-surface, #f2f2f2);
}

.btn-ghost:active {
  background-color: #dddddd; /* inferred from screenshot */
}

.btn-ghost:disabled {
  color: #b0b0b0;
  cursor: not-allowed;
}
```

### Cards & Containers
Cards are the primary way content is displayed, featuring large images and minimal text.

#### Listing Card
The standard card for displaying a property. It has a distinctive `14px` border radius.

```css
.card-listing {
  background: var(--color-background, #ffffff);
  border-radius: 14px;
  overflow: hidden;
  text-align: left;
  cursor: pointer;
  transition: transform 0.2s ease-out, box-shadow 0.2s ease-out;
}

.card-listing:hover {
  /* No significant hover effect on the card itself, interaction is on the image carousel */
}

.card-listing-image {
  width: 100%;
  aspect-ratio: 1 / 1.05;
  object-fit: cover;
  border-radius: 14px; /* Image itself is rounded */
}
```

#### Search Bar Container
The floating search bar is a key component with a prominent shadow and large radius.

```css
.container-search-bar {
  display: flex;
  align-items: center;
  background: var(--color-background, #ffffff);
  border: 1px solid var(--color-border, #dddddd);
  border-radius: 32px;
  box-shadow: var(--elevation-search-bar, rgba(0, 0, 0, 0.02) 0px 0px 0px 1px, rgba(0, 0, 0, 0.04) 0px 2px 6px 0px, rgba(0, 0, 0, 0.1) 0px 4px 8px 0px);
  transition: box-shadow 0.2s ease-in-out;
}

.container-search-bar:hover {
  box-shadow: var(--elevation-popover, rgba(0, 0, 0, 0.02) 0px 0px 0px 1px, rgba(0, 0, 0, 0.1) 0px 8px 24px 0px); /* inferred from screenshot */
}
```

### Inputs & Forms

#### Text Input (in Search Bar)
Inputs are visually simple, defined by their container and placeholder text.

```css
.input-text {
  width: 100%;
  padding: 14px 24px;
  font-family: 'Airbnb Cereal VF', sans-serif;
  font-size: 14px;
  font-weight: 400;
  color: var(--color-text-primary, #222222);
  background-color: transparent;
  border: none;
  outline: none;
}

.input-text::placeholder {
  color: var(--color-text-muted, #6a6a6a);
}

.input-container:focus-within {
  /* Focus is handled by the parent container, often with a shadow change */
  box-shadow: 0 0 0 2px rgba(34, 34, 34, 0.2); /* inferred from screenshot */
}

.input-text:disabled {
  color: var(--color-text-disabled, #c1c1c1);
  cursor: not-allowed;
}
```

### Navigation

#### Navigation Link
Simple text links used in the header for primary navigation.

```css
.nav-link {
  position: relative;
  padding: 10px 0;
  margin: 0 16px;
  font-size: 16px;
  font-weight: 400;
  color: var(--color-text-muted, #6a6a6a);
  text-decoration: none;
  background-color: transparent;
  border: none;
  cursor: pointer;
  transition: color 0.2s ease-out;
}

.nav-link:hover {
  color: var(--color-text-primary, #222222);
}

.nav-link.active {
  color: var(--color-text-primary, #222222);
  font-weight: 500;
}

.nav-link.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 2px;
  background-color: var(--color-text-primary, #222222);
}
```

### Links

#### Standard Link
Inline text links used within body copy.

```css
.link {
  color: var(--color-text-primary, #222222);
  font-weight: 500;
  text-decoration: underline;
  cursor: pointer;
  transition: color 0.2s ease-out;
}

.link:hover {
  color: var(--color-text-muted, #6a6a6a);
}

.link:visited {
  color: var(--color-text-primary, #222222); /* Visited links are not distinct */
}
```

### Badges

#### Status Badge
Used on listing cards to denote special status like "Guest favourite".

```css
.badge {
  display: inline-block;
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  color: var(--color-text-primary, #222222);
  background-color: var(--color-background, #ffffff);
  border-radius: 20px;
  box-shadow: 0px 2px 4px rgba(0,0,0,0.1);
}
```

## 5. Layout Principles

### Spacing System
The layout is built on a `4px` base unit. The scale is used for padding, margins, and gaps between elements, creating a consistent rhythm.
*   **Scale**: `4px, 8px, 12px, 16px, 20px, 24px, 32px, 40px, 48px`
*   **Usage Context**:
    *   `4px`: Micro-spacing within components.
    *   `8px`: Gaps between text and icons, small component padding.
    *   `12px`, `16px`: Standard padding for buttons and UI controls.
    *   `24px`: Gap between listing cards in the grid.
    *   `32px`, `40px`: Vertical spacing between page sections.
    *   `48px`: Large section padding.

### Grid & Container
The layout is a responsive grid that adapts to different viewport sizes. The main content area is centered with a generous max-width.
*   **Max Width**: `1440px` (inferred from screenshot)
*   **Columns**: 12-column grid (inferred from screenshot)
*   **Gutter**: `24px` (inferred from screenshot)
*   **Section Padding**: `40px` vertically, `24px` horizontally (inferred from screenshot)

### Whitespace Philosophy
Whitespace is a core element of the design. It's used generously to frame content, reduce cognitive load, and create a calm, organized browsing experience. It prevents the high density of visual information (photos) from feeling overwhelming.

### Border Radius Scale
*   **8px**: Standard buttons.
*   **14px**: Listing cards and image containers.
*   **32px**: The main search bar container.
*   **9999px (Full)**: Circular elements like the search button icon and user avatar.

## 6. Depth & Elevation
Depth is used sparingly to elevate interactive elements. Shadows are soft and multi-layered. Z-index values are managed systematically.

| Level | Treatment | Use | z-index |
| :--- | :--- | :--- | :--- |
| **z-0 (Flat)** | `box-shadow: none;` | Default page content, text, flat images. | `1` |
| **z-1 (Card)** | `rgba(0, 0, 0, 0.16) 0px 2px 4px 0px` | Listing cards, subtle interactive elements. | `2` |
| **z-2 (Search Bar)** | `rgba(0,0,0,0.1) 0px 4px 8px 0px` | The primary floating search bar. | `3` |
| **z-3 (Popover)** | `rgba(0,0,0,0.1) 0px 8px 24px 0px` | Dropdown menus, tooltips. | `99` |
| **z-4 (Modal)** | `rgba(0,0,0,0.28) 0px 8px 28px` (inferred) | Modals, overlays that cover the page. | `100` |

### Shadow Philosophy
Airbnb's shadow philosophy is about creating a subtle sense of layers and focus. Shadows are never pure black and often have multiple layers (e.g., a soft blur combined with a faint spread) to feel more natural. They are reserved for elements that float above the main content plane, like the search bar, or for interactive elements like popovers and modals.

## 7. Do's and Don'ts

### Do
*   **Do** use `Airbnb Cereal VF` for all text to maintain brand identity.
*   **Do** use `#ff385c` only for primary, high-value actions like search.
*   **Do** ensure body text is `#222222` on `#ffffff` for AAA contrast (15.91:1).
*   **Do** use a `14px` border radius for all property image cards.
*   **Do** use the `24px` spacing token for gutters between cards in a grid.
*   **Do** use the `32px` border radius for the main search bar container.
*   **Do** use `#6a6a6a` for secondary text on a `#ffffff` background (passes AA with 5.41:1).
*   **Do** ensure all interactive elements have a clear `:hover` and `:focus` state.
*   **Do** use the multi-layered `rgba(0, 0, 0, 0.1) 0px 4px 8px 0px` shadow for floating elements.

### Don't
*   **Don't** use `#c1c1c1` for text on a `#ffffff` background; its 1.8:1 ratio fails WCAG standards.
*   **Don't** use any border radius other than `8px`, `14px`, `32px`, or `9999px`.
*   **Don't** introduce new colors for text; stick to `#222222` and `#6a6a6a`.
*   **Don't** use shadows on static, non-interactive elements like text or flat images.
*   **Don't** use a font weight heavier than `600` for headings.
*   **Don't** forget to provide at least `40px` of vertical space between content sections.
*   **Don't** make the primary search button any color other than `#ff385c`.
*   **Don't** use sharp, 0px radius corners on any container or button.
*   **Don't** underline links unless they are inline with other text.

## 8. Responsive Behavior
The following breakpoints are measured directly from the site's CSS.

### Breakpoints
| Breakpoint Name | Width | Key Changes |
| :--- | :--- | :--- |
| **Mobile** | < 744px | Single-column layout for listings. Search bar collapses into a smaller, touch-friendly version. Navigation is behind a hamburger menu. |
| **Tablet** | ≥ 744px | Two or three-column grid for listings. Full search bar appears. Horizontal navigation becomes visible. |
| **Desktop** | ≥ 950px | Grid expands to accommodate more columns (3-4). More whitespace is introduced around the main container. |
| **Desktop Large** | ≥ 1128px | The main content container may widen. The grid can expand to 4 or 5 columns for listings. |
| **Desktop XL** | ≥ 1440px | Maximum content width is reached. Margins increase to keep the layout centered and comfortable. |

### Touch Targets
*   All primary buttons and interactive icons should have a minimum tap area of `44px` by `44px`.
*   Ensure at least `8px` of space between tappable elements to prevent accidental touches.
*   The primary search input fields are large and easy to tap on mobile.

### Collapsing Strategy
*   **Navigation**: The main text links ("Homes", "Experiences") collapse into an icon-based tab bar or a hamburger menu on mobile.
*   **Search Bar**: The detailed "Where/When/Who" search bar collapses into a single, prominent search button that opens a modal or new screen on tap.
*   **Cards**: The multi-column grid of listing cards reflows into a single vertical column on mobile.
*   **Typography**: Font sizes remain relatively consistent, but margins and padding are reduced on smaller screens.
*   **Spacing**: Vertical and horizontal spacing (`24px`, `40px`) is reduced to `16px` or `24px` to fit more content on the screen.

## 9. Agent Prompt Guide
Use these rules to generate components and layouts that align with the Airbnb design system.

### Quick Color Reference
*   **Primary Action**: `#ff385c`
*   **Background**: `#ffffff`
*   **Primary Text**: `#222222`
*   **Muted Text**: `#6a6a6a`
*   **Borders/Dividers**: `#dddddd`
*   **Inverse Text (on primary)**: `#ffffff`

### Iteration Guide
1.  **Typography**: All text MUST use the `Airbnb Cereal VF` font family. Headings are `600` weight, body text is `400` weight.
2.  **Primary CTA**: The main call-to-action on any page must be a button with a `#ff385c` background and `#ffffff` text.
3.  **Border Radius**: Use `14px` for cards/images, `32px` for the search bar, and `8px` or `9999px` for buttons. No other values.
4.  **Spacing**: Use the 4px-based scale `[4, 8, 12, 16, 24, 32, 40]`. The default gap between grid items is `24px`.
5.  **Shadows**: Apply shadows only to interactive, floating elements. Use `rgba(0, 0, 0, 0.16) 0px 2px 4px 0px` for cards and `rgba(0, 0, 0, 0.1) 0px 4px 8px 0px` for the search bar.
6.  **Color Usage**: Do not use color to convey information alone. The palette is neutral first, with `#ff385c` as the only major accent.
7.  **Contrast Check**: All body text must be `#222222` on `#ffffff`. Never use `#c1c1c1` for important text on a white background.
8.  **Layout**: Content should be in a centered container with a max-width of `1440px`.
9.  **Cards**: All property listings must be presented in a Card component with a `14px` radius on the container and the image.
10. **Inputs**: Form inputs should be contained within a parent element with a `32px` radius and a border of `1px solid #dddddd`.
11. **Icons**: Icons should be simple, line-based, and colored `#222222` or `#6a6a6a`.
12. **Mobile First**: Design for mobile (`<744px`) first, where content is in a single column, then expand to wider breakpoints.
