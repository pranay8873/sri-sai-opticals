# Final QA Report — Virtual Glasses Try-On Fix

## Date
December 22, 2026

## Scope
Fixed the Virtual Glasses Try-On feature so that only the actual eyeglass frame (with background removed) is overlaid on the customer's face, instead of the entire uploaded photograph.

## Changes Made

### 1. New Image Processing Utility (`src/lib/imageProcessing.ts`)
- Created a reusable browser-based image processing module.
- `removeBackground(source)`:
  - Loads the uploaded image onto a canvas.
  - Samples the background color from image corners.
  - Detects complex backgrounds (high corner variance) and returns a clear error requesting a plain, contrasting background.
  - Removes uniform/light backgrounds using color-distance segmentation with a threshold of 45.
  - Applies edge-aware alpha feathering for smoother edges.
  - Crops the result to the non-transparent bounding box (with small padding).
  - Exports the processed image as a transparent PNG blob + data URL.
- `findNonTransparentBounds` and `sampleBackgroundColor` helpers included.

### 2. Admin Dashboard (`src/pages/Admin.tsx`)
- Integrated `removeBackground` into the upload flow.
- The admin now sees a **processed transparent preview** (checkerboard background) before saving.
- If background removal fails (complex background or no frame detected), an understandable error is shown and the upload is blocked.
- Only the processed transparent PNG blob is saved to IndexedDB.
- Label updated to "Frame Photograph (front-facing on plain background)".

### 3. Virtual Try-On (`src/pages/TryOn.tsx`)
- Uses the processed transparent frame image (no full photograph overlay).
- MediaPipe Face Landmarker landmarks used for alignment:
  - Left eye outer/inner corners (indices 33, 133).
  - Right eye inner/outer corners (indices 362, 263).
  - Eye centers computed as averages.
- Calculates:
  - Distance between eye centers.
  - Midpoint between both eyes.
  - Angle of the eye line (head tilt).
- Overlay:
  - Frame width scaled proportionally to eye distance (base scale 2.4).
  - Frame rotated by eye-line angle.
  - Bridge positioned slightly above eye midpoint (toward nose bridge).
  - Exponential moving average (alpha 0.35) smooths landmark jitter.
- Controls:
  - Start Camera / Stop Camera.
  - Reset Alignment (resets smoothing and alignment offsets).
  - Loading indicator while face detector initializes.
  - No face detected message when face not in frame.
- Frame switching is instant (no camera restart) — image preloaded on selection change.

### 4. Cart (`src/pages/Cart.tsx`)
- Reverted to original (no changes needed; validation logic intact).

## Build & Lint Results
- `npm run build`: **PASS** (tsc -b && vite build, no errors).
- `npm run lint`: **PASS** with 2 pre-existing warnings:
  - `only-export-components` on `CartContext.tsx` (useCart hook co-located with provider).
  - `only-export-components` on `FramesContext.tsx` (useFrames hook co-located with provider).
  - These are pre-existing and require architectural refactoring (separate hook files) to resolve; not changed per instructions.

## Known Limitations
1. **Background removal is color-based**: Works well for white/uniform/plain backgrounds. Complex or busy backgrounds will fail with a clear error message asking for a better photo. Advanced ML-based segmentation (e.g., SAM, RemBG) is not included — no paid APIs used per restrictions.
2. **Frame alignment is heuristic**: The frame is scaled/rotated based on eye distance and angle. Manual "Reset Alignment" is provided but there are no per-frame manual offset controls.
3. **Camera requires browser permission**: HTTPS or localhost required for `getUserMedia`. MediaPipe model loads from CDN (requires internet on first run).
4. **Single face only**: `numFaces: 1` — only one face is tracked.
5. **No automated browser/E2E tests**: Manual testing in a browser is required to verify camera, face detection, and overlay behavior. The build and type checks pass but runtime behavior (camera access, MediaPipe WASM loading) cannot be verified in this environment.
6. **Seed frames are SVGs**: The bundled sample frames are SVGs with transparent backgrounds; they work directly. Admin-uploaded photos are processed before storage.

## Run Commands
```bash
npm install
npm run dev      # Start dev server (http://localhost:5173)
npm run build    # Production build
npm run lint     # Lint check
npm run preview  # Preview production build
```

## Manual Test Checklist
1. Upload a frame with a plain white background → verify background removed and transparent preview shown.
2. Upload a frame with a complex background → verify error message shown.
3. Save the processed frame → verify it appears in the uploaded frames list.
4. Navigate to Try On → select the uploaded frame.
5. Start Camera → verify only the glasses appear (no background).
6. Move head left/right → verify glasses follow.
7. Tilt head → verify rotation follows.
8. Move closer/farther → verify scaling follows.
9. Switch frames → verify instant switch without camera restart.
10. Stop Camera → verify camera stops.
11. Refresh page → verify frames persist in IndexedDB.