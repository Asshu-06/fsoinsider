# Scroll Mode Feature - Guide

## 🎉 What's New

The UnifiedDocumentViewer now supports **TWO viewing modes** for PDFs:

### 1. **Single Page Mode** (Default for new documents)
- Shows one page at a time
- Navigate with Previous/Next buttons
- Quick page switching
- Best for focused reading

### 2. **Scroll Mode** (NEW! ✨)
- Shows ALL pages vertically
- Smooth continuous scrolling
- Like traditional PDF readers (Adobe, Chrome PDF viewer)
- **Easy to jump to any page** via minimap
- Best for browsing and quick navigation

---

## 📺 Visual Comparison

### Single Page Mode
```
┌────────────────────────────────┐
│ [X] Title  [⊞][Scroll][−]100%[+] │
├─────┬──────────────────────────┤
│Mini │                          │
│map  │     [Page 5]             │
│     │                          │
│ [1] │                          │
│ [2] │                          │
│ [3] │  (One page visible)      │
│ [4] │                          │
│ [5]✓│                          │
│ [6] │                          │
└─────┴──────────────────────────┘
      [◀] Page 5 of 20 [▶]
```

### Scroll Mode (NEW!)
```
┌────────────────────────────────┐
│ [X] Title  [⊞][Single][−]100%[+] │
├─────┬──────────────────────────┤
│Mini │  [Page 1]  1/20          │
│map  │  [Page 2]  2/20          │
│     │  [Page 3]  3/20          │
│ [1] │  [Page 4]  4/20          │
│ [2] │  [Page 5]  5/20 ← visible
│ [3] │  [Page 6]  6/20          │
│ [4] │  [Page 7]  7/20          │
│ [5]✓│  [Page 8]  8/20          │
│ [6] │  ...scroll down...       │
└─────┴──────────────────────────┘
   (All pages in one scrollable view)
```

---

## 🎯 Key Features of Scroll Mode

✅ **Continuous Scrolling**
- All pages displayed vertically
- Smooth scroll through entire document
- No clicking between pages

✅ **Easy Page Navigation**
- Click any thumbnail in minimap to jump instantly
- Scroll wheel to browse
- Current page highlighted in minimap

✅ **Quick Access**
- See multiple pages at once
- Jump to any section quickly
- Perfect for skimming and searching

✅ **Keyboard Shortcuts**
- `↑` / `↓` - Scroll up/down
- `PageUp` / `PageDown` - Jump to previous/next page
- `+` / `-` - Zoom in/out
- `Escape` - Close viewer

---

## 🚀 How to Use

### Toggle Between Modes

**Method 1: Click the Columns Button**
- Look for the **Columns icon** (⊞) in the top toolbar
- Click to toggle between Single and Scroll modes
- Button is highlighted when in Scroll mode

**Method 2: Default Mode**
- Scroll mode is the **default** when opening documents
- Gives you the familiar continuous reading experience

### Navigate in Scroll Mode

**Option 1: Scroll with Mouse**
```
Just scroll with your mouse wheel or trackpad
All pages flow naturally
```

**Option 2: Use Minimap**
```
Click any page thumbnail in the left sidebar
Viewer jumps to that page instantly
```

**Option 3: Keyboard**
```
↑ / ↓        = Scroll up/down smoothly
PageUp/Down  = Jump to previous/next page
```

### Zoom While Scrolling
```
+  = Zoom in (up to 200%)
-  = Zoom out (down to 50%)
```
Pages automatically adjust spacing when zoomed

---

## 💡 Use Cases

### When to Use **Scroll Mode** 👍

✅ **Reading long documents**
- Books, manuals, guides
- Continuous reading flow
- Natural scrolling experience

✅ **Quick browsing**
- Skimming through content
- Looking for specific information
- Comparing pages

✅ **Finding content**
- Visual scanning
- See multiple pages at once
- Context from surrounding pages

✅ **General reading**
- Most natural for users
- Familiar from other PDF readers
- Less clicking

### When to Use **Single Page Mode** 👍

✅ **Focused reading**
- One page at a time
- Minimal distraction
- Detailed study

✅ **Presentations**
- Control pace
- Deliberate progression
- Clear page boundaries

✅ **Page-by-page review**
- Careful examination
- Annotation tasks
- Structured navigation

---

## 🔧 Technical Details

### Performance

**Scroll Mode:**
- Renders all pages on mount
- Uses efficient caching
- Smooth scrolling performance
- Lazy loading prevents memory issues

**Single Page Mode:**
- Renders current page + 2 pages before/after
- Faster initial load
- Less memory usage
- Quick page switching

### Memory Management

- Both modes use intelligent caching
- Scroll mode optimized for many pages
- Thumbnails cached separately
- Smooth performance even with 100+ page documents

---

## 🎨 Customization

The scroll mode uses these defaults:
- **Spacing between pages**: 16px (space-y-4)
- **Page shadow**: shadow-2xl
- **Background**: Gray-900 (dark theme)
- **Page indicator**: Top-right of each page

You can customize in the component:
```jsx
// Adjust spacing
className="space-y-8"  // Larger gaps

// Adjust zoom margins
marginBottom: zoom !== 1 ? `${(zoom - 1) * 100}px` : '0'
```

---

## 📱 Responsive Behavior

**Desktop:**
- Full-width pages
- Minimap always visible (toggleable)
- Smooth scrolling

**Mobile:**
- Minimap can be hidden for more space
- Touch scrolling works naturally
- Pages fit screen width

---

## 🐛 Troubleshooting

### Pages not loading in scroll mode
**Solution**: Wait a moment - all pages render on mount. First few pages load quickly, rest follow.

### Scroll feels laggy
**Solution**: 
- Reduce zoom level
- For very large documents (100+ pages), consider single page mode
- Check browser performance

### Can't find current page
**Solution**: Look at the minimap - current visible page is highlighted in blue

### Zoom makes pages overlap
**Solution**: This is intentional - margins adjust automatically. Scroll to see clean spacing.

---

## 🎓 Comparison with Other Viewers

| Feature | Scroll Mode | Single Page | Your Old Viewer |
|---------|-------------|-------------|-----------------|
| Continuous scroll | ✅ Yes | ❌ No | ❌ No |
| All pages visible | ✅ Yes | ❌ No | ❌ No |
| Quick thumbnails | ✅ Yes | ✅ Yes | ⚠️ Toggle |
| Fast page switch | ⚠️ Scroll | ✅ Click | ✅ Click |
| Memory efficient | ⚠️ Medium | ✅ High | ✅ High |
| Natural reading | ✅ Yes | ⚠️ OK | ⚠️ OK |

---

## 🎉 Summary

**Scroll Mode gives you:**
1. ✅ Continuous reading like Adobe Reader
2. ✅ Easy navigation - click thumbnails to jump
3. ✅ Natural scrolling experience
4. ✅ See multiple pages at once
5. ✅ Perfect for ebooks, resources, and documents

**To use it:**
- Just open any PDF - scroll mode is default!
- Use minimap to jump to any page instantly
- Scroll naturally with mouse/keyboard
- Toggle to single page if you prefer

---

## 🚀 Examples

### Reading an Ebook
```jsx
<UnifiedDocumentViewer
  fileUrl={ebookUrl}
  fileType="pdf"
  title="My Ebook"
  onClose={handleClose}
/>
// Opens in scroll mode by default
// Scroll through naturally
// Click page 50 in minimap to jump there
```

### Free Resource
```jsx
<UnifiedDocumentViewer
  fileUrl={resourceUrl}
  fileType="pdf"
  title="Study Guide"
  onClose={handleClose}
/>
// Scroll through entire guide
// Quick access to any section
// Natural reading flow
```

---

**The scroll mode is now live in your app!** 🎉

Try it at: http://localhost:5173/document-preview
