# Notification System - Documentation

## Overview
Modern, scalable notification system for the attendance portal (Absensi). Uses toast-style notifications with smooth animations and clean architecture.

## Architecture

### Design Principles
1. **Clean Code**: Modular, well-documented, single responsibility
2. **Scalability**: Easy to extend with new types, positions, or features
3. **Accessibility**: ARIA attributes for screen readers
4. **Responsive**: Works on all screen sizes (desktop, tablet, mobile)

### File Structure
```
utils/
├── notification.css      # Styles and animations
├── notification.js       # NotificationService module
└── README.md            # This documentation
```

## Usage

### Basic Usage

```javascript
// Show success notification
NotificationService.success(
    'Title',
    'Message text here',
    { duration: 5000 }
);

// Show error notification
NotificationService.error(
    'Error Title',
    'Error description',
    { duration: 7000 }
);

// Show warning notification
NotificationService.warning(
    'Warning Title',
    'Warning message',
    { duration: 6000 }
);

// Show info notification
NotificationService.info(
    'Info Title',
    'Information message',
    { duration: 5000 }
);
```

### Advanced Usage

```javascript
// Full customization
NotificationService.show({
    type: 'success',        // 'success' | 'error' | 'warning' | 'info'
    title: 'Custom Title',
    message: 'Custom message',
    duration: 8000,         // milliseconds (0 = no auto-dismiss)
    showClose: true         // show/hide close button
});

// Manual dismiss
const toast = NotificationService.success('Title', 'Message');
toast.dismiss();            // manually dismiss

// Dismiss all notifications
NotificationService.dismissAll();

// Update configuration
NotificationService.configure({
    duration: 6000,         // default: 4000ms
    maxToasts: 5,           // max notifications shown at once
    position: 'top-right',  // future: 'top-left', 'bottom-right', etc.
    closeButton: true,      // show close button by default
    progressBar: true       // show progress bar by default
});
```

## Features

### Visual Features
- ✅ Smooth slide-in/slide-out animations
- ✅ Progress bar showing auto-dismiss countdown
- ✅ Icon animations (bounce for success, shake for error)
- ✅ Hover effect (slight slide left)
- ✅ Gradient backgrounds
- ✅ Backdrop blur effect
- ✅ Responsive design (mobile-friendly)

### Functional Features
- ✅ Auto-dismiss after configurable duration
- ✅ Manual dismiss with close button
- ✅ Max toast limit (older ones auto-dismiss)
- ✅ Multiple notification types
- ✅ Click to dismiss
- ✅ ARIA accessibility attributes

### Clean Code Principles
- ✅ **Single Responsibility**: Only handles notifications
- ✅ **Module Pattern**: Encapsulated with IIFE
- ✅ **Immutability**: Config merging doesn't mutate originals
- ✅ **DRY**: Reusable helper functions
- ✅ **KISS**: Simple, straightforward API
- ✅ **SOLID**: Open for extension, closed for modification

## Integration

### In HTML Files

```html
<!-- Add CSS -->
<link rel="stylesheet" href="utils/notification.css" />

<!-- Add JS (before using NotificationService) -->
<script src="utils/notification.js"></script>

<!-- Use it -->
<script>
    NotificationService.success('Title', 'Message');
</script>
```

### Configuration on Page Load

```javascript
document.addEventListener('DOMContentLoaded', () => {
    NotificationService.configure({
        duration: 5000,
        maxToasts: 3,
    });
});
```

## API Reference

### Methods

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `show(options)` | `Object` | `{ dismiss, element }` | Show notification |
| `success(title, message, options?)` | `string, string, Object?` | `{ dismiss, element }` | Show success toast |
| `error(title, message, options?)` | `string, string, Object?` | `{ dismiss, element }` | Show error toast |
| `warning(title, message, options?)` | `string, string, Object?` | `{ dismiss, element }` | Show warning toast |
| `info(title, message, options?)` | `string, string, Object?` | `{ dismiss, element }` | Show info toast |
| `dismissAll()` | none | void | Dismiss all toasts |
| `configure(newConfig)` | `Object` | void | Update default config |
| `getConfig()` | none | `Object` | Get current config |

### Options Object

```typescript
interface NotificationOptions {
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message: string;
    duration?: number;        // ms, 0 = no auto-dismiss
    showClose?: boolean;
}

interface Config {
    position: string;         // future: 'top-right', 'top-left', etc.
    duration: number;         // default auto-dismiss time
    maxToasts: number;        // max toasts shown at once
    closeButton: boolean;     // show close button by default
    progressBar: boolean;     // show progress bar by default
}
```

## Testing

### Manual Testing
Open `test-notification.html` in browser to test all features:
- All notification types
- Animations
- Auto-dismiss
- Manual dismiss
- Multiple notifications
- Max limit enforcement

### Browser Compatibility
- ✅ Chrome/Edge (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Mobile browsers

## Future Enhancements

Potential improvements:
1. Multiple positions (top-left, bottom-right, etc.)
2. Custom icons (SVG, emoji, Font Awesome)
3. Action buttons in notifications
4. Sound effects
5. Notification queue/priority system
6. Persistence layer (save missed notifications)
7. Grouping similar notifications
8. Swipe to dismiss on mobile

## Examples in Production

### dashboard.html
The notification system is integrated in:
- Success: Absen masuk/keluar berhasil
- Error: Server connection failures
- Warning: Invalid location, incomplete data
- Error: Camera access denied

## License
Internal use only - PT Transportasi Banyumas Raya
