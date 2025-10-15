# Project Structure

## Directory Layout

```
project/
├── src/
│   ├── components/              # React Components
│   │   ├── FieldModal.tsx      # Modal for adding custom fields
│   │   ├── IncidentTimer.tsx   # Individual incident timer display
│   │   ├── MainTimer.tsx       # Main process timer with full controls
│   │   ├── Modal.tsx           # Reusable modal component
│   │   ├── Navigation.tsx      # Bottom navigation bar
│   │   └── OnlineStatus.tsx    # Online/offline status indicator
│   │
│   ├── hooks/                   # Custom React Hooks
│   │   ├── useOnlineStatus.ts  # Hook for detecting online/offline
│   │   └── useTimer.ts         # Hook for timer management
│   │
│   ├── types/                   # TypeScript Type Definitions
│   │   └── index.ts            # All interfaces and types
│   │
│   ├── utils/                   # Utility Functions
│   │   ├── audio.ts            # Audio context, beeps, vibrations
│   │   ├── stats.ts            # Statistics calculations & 7M categories
│   │   ├── storage.ts          # LocalStorage and JSON export
│   │   └── time.ts             # Time formatting utilities
│   │
│   ├── App.tsx                  # Current simple App (original)
│   ├── App.refactored.tsx       # Refactored App using new components
│   ├── index.css                # Global styles
│   ├── main.tsx                 # Application entry point
│   └── vite-env.d.ts           # Vite environment types
│
├── public/                      # Static assets
├── REFACTORING_GUIDE.md         # Complete refactoring guide
├── REFACTORING_SUMMARY.md       # Summary of what was done
├── PROJECT_STRUCTURE.md         # This file
├── package.json                 # Dependencies and scripts
├── tsconfig.json               # TypeScript configuration
└── vite.config.ts              # Vite configuration
```

## Component Hierarchy

```
App
├── OnlineStatus
├── MainTimer
│   └── (Process name, custom fields, controls)
├── CompletedIncidents (summary)
├── IncidentTimer (x3 max)
│   └── (Category, description, custom fields)
├── Navigation
│   └── (5 tabs: Chronos, History, Stats, Templates, Settings)
└── Modals
    ├── Modal (confirmations/alerts)
    ├── FieldModal (add custom fields)
    └── (Other modals as needed)
```

## Data Flow

```
App State (AppState)
    ↓
Props passed to components
    ↓
User interactions
    ↓
Event handlers in App
    ↓
State updates (setState)
    ↓
LocalStorage sync (useEffect)
    ↓
Re-render with new data
```

## File Sizes (Approximate)

| File | Lines | Purpose |
|------|-------|---------|
| `types/index.ts` | 120 | Type definitions |
| `utils/time.ts` | 10 | Time formatting |
| `utils/audio.ts` | 40 | Audio & vibration |
| `utils/storage.ts` | 40 | Storage operations |
| `utils/stats.ts` | 40 | Statistics |
| `hooks/useOnlineStatus.ts` | 20 | Online detection |
| `hooks/useTimer.ts` | 30 | Timer hook |
| `components/Modal.tsx` | 40 | Modal component |
| `components/FieldModal.tsx` | 50 | Field modal |
| `components/MainTimer.tsx` | 200 | Main timer |
| `components/IncidentTimer.tsx` | 120 | Incident timer |
| `components/Navigation.tsx` | 50 | Navigation |
| `components/OnlineStatus.tsx` | 20 | Status indicator |
| `App.refactored.tsx` | 350 | Main app logic |

**Total: ~1,130 lines** (vs 2,000+ in original monolith)

## Key Features by File

### Components
- **Modal.tsx**: Reusable confirmation/alert dialogs
- **FieldModal.tsx**: Add custom field with Enter key support
- **MainTimer.tsx**: Full timer UI with all controls
- **IncidentTimer.tsx**: Incident card with form toggle
- **Navigation.tsx**: 5-tab bottom navigation
- **OnlineStatus.tsx**: Network status indicator

### Utils
- **time.ts**: `formatTime(ms)` → "HH:MM:SS"
- **audio.ts**: `playBeep()`, `vibrate()`, `createAudioContext()`
- **storage.ts**: `loadFromStorage()`, `saveToStorage()`, `exportToJSON()`
- **stats.ts**: `calculateStats()`, `CATEGORIES_7M`

### Hooks
- **useOnlineStatus**: Returns `isOnline: boolean`
- **useTimer**: Manages timer intervals (extensible)

### Types
- All TypeScript interfaces for type safety
- 20+ interfaces covering entire app

## Import Patterns

### In Components
```typescript
import React from 'react';
import { SomeType } from '../types';
import { formatTime } from '../utils/time';
import { SomeIcon } from 'lucide-react';
```

### In App
```typescript
import { MainTimer } from './components/MainTimer';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { calculateStats } from './utils/stats';
import { AppState } from './types';
```

## State Management

### Current: Lifted State
- All state in `App` component
- Props passed down to children
- Callbacks passed for state updates

### Future Options
- **React Context**: For global settings
- **Zustand**: Lightweight state management
- **Redux Toolkit**: For complex state
- **React Query**: For server state (if using Supabase)

## Styling Approach

- **Tailwind CSS**: Utility-first styling
- **Responsive**: Mobile-first design
- **Theme**: Purple/Blue/Pink gradient
- **Components**: Self-contained styles
- **No CSS modules**: Tailwind handles specificity

## Build Output

```
dist/
├── index.html                    0.48 kB
├── assets/
│   ├── index-[hash].css        17.17 kB (gzip: 3.74 kB)
│   └── index-[hash].js        142.63 kB (gzip: 45.84 kB)
```

## Development Scripts

```bash
npm run dev        # Start dev server
npm run build      # Build for production
npm run preview    # Preview production build
npm run lint       # Run ESLint
npm run typecheck  # TypeScript type checking
```

## Next Steps

1. **Replace App.tsx** with `App.refactored.tsx`
2. **Complete tabs**: History, Stats, Templates, Settings
3. **Add remaining modals**: Template, CustomStat, etc.
4. **Implement full incident logic**: Stop, pause, resume
5. **Test thoroughly**: All features and edge cases
6. **Optional**: Add Supabase for data persistence

## Benefits of This Structure

✅ **Organized**: Clear file structure
✅ **Maintainable**: Small, focused files
✅ **Type-Safe**: Full TypeScript support
✅ **Reusable**: Components can be reused
✅ **Testable**: Easy to unit test
✅ **Scalable**: Ready for growth
✅ **Team-Friendly**: Multiple devs can work together
✅ **Documented**: Clear guides and comments
