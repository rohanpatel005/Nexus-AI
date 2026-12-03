# NEXUS AI — Design System

## Color Tokens (CSS Custom Properties)

### Dark Theme (Default)
| Token | Hex | Usage |
|---|---|---|
| `--bg-primary` | `#090B10` | Main canvas background |
| `--bg-secondary` | `#10141D` | Secondary panels, cards |
| `--bg-sidebar` | `#0C1018` | Left navigation sidebar |
| `--bg-elevated` | `#151B26` | Modals, dropdowns, popovers, hover surfaces |
| `--accent-primary` | `#8B7CFF` | Primary actions, active states, focus rings |
| `--accent-secondary` | `#42D6C5` | Secondary highlights, research/verified badges |
| `--text-primary` | `#F4F5FA` | Primary headings and body copy |
| `--text-secondary` | `#9299AA` | Metadata, timestamps, muted labels |
| `--border-subtle` | `rgba(255, 255, 255, 0.07)` | Hairline dividers and surface borders |
| `--border-strong` | `rgba(255, 255, 255, 0.14)` | Focused inputs and active containers |

### Light Theme
| Token | Hex | Usage |
|---|---|---|
| `--bg-primary` | `#F8F9FC` | Main canvas background |
| `--bg-secondary` | `#FFFFFF` | Cards and secondary surfaces |
| `--bg-sidebar` | `#F1F3F8` | Left navigation sidebar |
| `--bg-elevated` | `#FFFFFF` | Modals, dropdowns, popovers |
| `--accent-primary` | `#6D5DF6` | Primary actions |
| `--accent-secondary` | `#0D9488` | Secondary highlights |
| `--text-primary` | `#0F172A` | Primary text |
| `--text-secondary` | `#64748B` | Secondary text |
| `--border-subtle` | `rgba(15, 23, 42, 0.08)` | Hairline borders |
| `--border-strong` | `rgba(15, 23, 42, 0.16)` | Active borders |

## Typography
- **UI**: `Inter`, system-ui, -apple-system, sans-serif
- **Code**: `JetBrains Mono`, ui-monospace, SFMono-Regular, monospace
- **Radii**: Restrained (`6px` small, `8px` default, `12px` containers) — no pill-rounded bloat.

## Motion Language (`frontend/src/animations/variants.ts`)
- Physics-based springs (`stiffness: 380, damping: 32, mass: 0.8`) without excessive bounce.
- `prefers-reduced-motion` respected globally via `<MotionConfig reducedMotion="user">`.
- GPU-composited `transform` and `opacity` only for list/message entrances.
