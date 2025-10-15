# Refactoring Guide for Chronométrage Process App

## What Has Been Done

### 1. Directory Structure Created
```
src/
├── components/       # React components
├── hooks/           # Custom React hooks
├── utils/           # Utility functions
└── types/           # TypeScript type definitions
```

### 2. Files Created

#### Types (`src/types/index.ts`)
- All TypeScript interfaces and types
- Complete type definitions for the entire application

#### Utils
- `src/utils/time.ts` - Time formatting functions
- `src/utils/audio.ts` - Audio context, beep, and vibration functions
- `src/utils/storage.ts` - LocalStorage operations and JSON export
- `src/utils/stats.ts` - Statistics calculation and 7M categories

#### Hooks
- `src/hooks/useOnlineStatus.ts` - Online/offline detection
- `src/hooks/useTimer.ts` - Timer management logic

#### Components Created
- `src/components/Modal.tsx` - Main modal component
- `src/components/FieldModal.tsx` - Field input modal
- `src/components/MainTimer.tsx` - Main timer display and controls
- `src/components/Navigation.tsx` - Bottom navigation bar
- `src/components/OnlineStatus.tsx` - Online status indicator

## What Still Needs to Be Done

### 3. Additional Components to Create

#### Incident Components
```typescript
// src/components/IncidentTimer.tsx
- Individual incident timer card
- Form display/hide toggle
- Custom field inputs
- Stop/Remove buttons
```

#### Tab View Components
```typescript
// src/components/tabs/HistoryTab.tsx
- History list view
- Export buttons
- History item editing

// src/components/tabs/StatsTab.tsx
- Statistics display
- Custom stats management
- Category charts

// src/components/tabs/TemplatesTab.tsx
- Template list
- Load/Delete template actions

// src/components/tabs/SettingsTab.tsx
- All settings sections
- Custom field management
- Label customization
```

#### Additional Modals
```typescript
// src/components/TemplateModal.tsx
// src/components/CustomFieldModal.tsx
// src/components/CustomStatModal.tsx
```

### 4. Main App Component Refactor

The `src/App.tsx` needs to be rewritten to:
1. Import all created utilities and components
2. Manage state using the defined types
3. Delegate rendering to component files
4. Keep only orchestration logic

Example structure:
```typescript
import React, { useState, useEffect, useRef } from 'react';
import { AppState } from './types';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { playBeep, vibrate, createAudioContext } from './utils/audio';
import { loadFromStorage, saveToStorage } from './utils/storage';
import { calculateStats } from './utils/stats';
import { MainTimer } from './components/MainTimer';
import { Navigation } from './components/Navigation';
import { OnlineStatus } from './components/OnlineStatus';
import { Modal } from './components/Modal';
// ... import other components

const App = () => {
  // State management
  const [state, setState] = useState<AppState>({...});
  const isOnline = useOnlineStatus();
  const audioContext = useRef(createAudioContext());

  // Load/save from storage
  useEffect(() => {
    const data = loadFromStorage();
    // Apply loaded data
  }, []);

  useEffect(() => {
    saveToStorage({...});
  }, [/* dependencies */]);

  // Event handlers
  const handleStartTimer = () => {...};
  const handleStopTimer = () => {...};
  // ... other handlers

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-blue-100 to-pink-100 p-4 pb-24">
      <OnlineStatus isOnline={isOnline} />

      {/* Floating timer header when running */}

      {/* Main content based on current tab */}
      {state.currentTab === 'chronos' && (
        <>
          <MainTimer {...props} />
          {/* Incidents */}
        </>
      )}

      {/* Other tabs */}

      <Navigation currentTab={state.currentTab} onTabChange={...} />

      {/* All modals */}
      <Modal isOpen={state.showModal} config={state.modalConfig} />
    </div>
  );
};

export default App;
```

## Benefits of This Structure

1. **Single Responsibility**: Each file has one clear purpose
2. **Maintainability**: Easier to find and fix bugs
3. **Testability**: Components can be tested in isolation
4. **Reusability**: Components can be reused
5. **Readability**: Smaller files are easier to understand
6. **Team Collaboration**: Multiple developers can work on different files

## Migration Steps

1. ✅ Create directory structure
2. ✅ Extract types
3. ✅ Extract utility functions
4. ✅ Create custom hooks
5. ✅ Create basic components
6. ⏳ Create remaining components (incidents, tabs, modals)
7. ⏳ Refactor main App.tsx to use components
8. ⏳ Test all functionality
9. ⏳ Run build

## Original Code Location

The full original code was provided in the user's message and needs to be broken down into the component structure defined above.

## File Size Guidelines

- Keep components under 200-300 lines
- Extract complex logic into custom hooks
- Use utility functions for pure calculations
- Group related components in subdirectories (e.g., `tabs/`, `modals/`)
