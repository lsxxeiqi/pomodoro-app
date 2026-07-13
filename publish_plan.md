# Play Store Publishing Plan

## 1. Web App Enhancements
- **PWA Manifest**: Add `manifest.json` with app icons, name, and standalone display mode.
- **Service Worker**: Implement offline support to cache assets.
- **Wake Lock API**: Keep the screen on while the timer is running.
- **Background Execution**: Adjust timer logic using `Date.now()` to handle background pausing.
- **State Persistence**: Save timer state and settings to `localStorage`.
- **Mobile UI**: Enhance responsiveness and touch targets.

## 2. Packaging for Android
- **Method**: Progressive Web App (PWA) via Trusted Web Activity (TWA).
- **Tool**: PWABuilder or Google Bubblewrap.
- **Process**: Generate the `.aab` (Android App Bundle) file.

## 3. Play Store Deployment
- **Developer Account**: Register a Google Play Developer Account ($25 fee).
- **Store Listing**: Prepare screenshots, description, high-res icon, and feature graphic.
- **Privacy Policy**: Host a privacy policy page and link it in the console.
- **Release**: Upload the `.aab` file and submit for review.
