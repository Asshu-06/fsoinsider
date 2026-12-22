# EbookFlipbookReader Testing Guide

## Quick Test Steps

### 1. Access the Reader
1. Start the dev server: `npm run dev`
2. Navigate to your books page (where you have purchased ebooks)
3. Click on any ebook to open the flipbook reader

### 2. Basic Navigation Tests
- ✅ Click **Next** button (bottom right) - should flip page forward
- ✅ Click **Previous** button (bottom left) - should flip page backward  
- ✅ Press **Right Arrow** key - should go to next page
- ✅ Press **Left Arrow** key - should go to previous page
- ✅ Click **First Page** button (double chevron left)
- ✅ Click **Last Page** button (double chevron right)
- ✅ Type a page number in the input box and press Enter

### 3. Flipbook Interaction Tests
- ✅ **Drag the page corner** from right to left - should flip page
- ✅ **Swipe left/right** on mobile - should flip pages
- ✅ **Click on the page** - should flip to next page
- ✅ Watch the **page curl animation** - should be smooth and realistic
- ✅ Observe **shadows** during flip - should be dynamic

### 4. Zoom Tests
- ✅ Click **Zoom In** button (+) - content should get larger
- ✅ Click **Zoom Out** button (-) - content should get smaller
- ✅ Press **+ key** - should zoom in
- ✅ Press **- key** - should zoom out
- ✅ Press **0 key** - should reset to 100%
- ✅ Check **zoom percentage** display - should show current zoom
- ✅ Verify **PDF clarity** remains sharp at all zoom levels

### 5. Thumbnail Sidebar Tests
- ✅ Click **Menu icon** (three lines) - should open sidebar
- ✅ Verify **thumbnails load** (may take a moment)
- ✅ **Click a thumbnail** - should jump to that page
- ✅ Check **current page highlighting** in purple
- ✅ See **bookmark indicators** (yellow star) on bookmarked pages
- ✅ Close sidebar by clicking **Menu icon** again

### 6. Bookmark Tests
- ✅ Click **Bookmark icon** - should add bookmark
- ✅ Click **Bookmark icon** again - should remove bookmark
- ✅ Navigate to different page
- ✅ Open **thumbnail sidebar** - previous bookmark should show yellow star
- ✅ Check **toast notification** appears

### 7. Fullscreen Tests
- ✅ Click **Fullscreen icon** (expand) - should enter fullscreen
- ✅ Press **Escape key** - should exit fullscreen
- ✅ Click **Exit Fullscreen icon** (minimize) - should exit fullscreen
- ✅ Verify **all controls work** in fullscreen mode

### 8. URL Hash Navigation Tests
- ✅ Open ebook reader
- ✅ Check browser URL - should show `#p=1`
- ✅ Navigate to page 5
- ✅ Check URL again - should show `#p=5`
- ✅ **Copy URL with #p=5**
- ✅ **Close reader and paste URL** - should open directly to page 5
- ✅ Use **browser back button** - should go to previous page

### 9. Reading Progress Tests
- ✅ Open an ebook
- ✅ Navigate to page 10
- ✅ Wait 2 seconds (debounce delay)
- ✅ **Close the reader**
- ✅ **Open the same ebook again**
- ✅ Verify it **opens at page 10** (saved progress)

### 10. Performance Tests with Large PDFs

#### Test with 10-page PDF
- ✅ Pages flip instantly
- ✅ No lag or stutter

#### Test with 100-page PDF  
- ✅ Initial load < 3 seconds
- ✅ Page flips remain smooth
- ✅ Thumbnails load on-demand
- ✅ Memory usage reasonable

#### Test with 500-page PDF
- ✅ Initial load < 5 seconds
- ✅ Page navigation still instant
- ✅ No memory leaks after 50+ page flips
- ✅ Cache eviction works (old pages removed)

### 11. Mobile/Touch Tests (use browser dev tools)
- ✅ **Swipe right** - previous page
- ✅ **Swipe left** - next page
- ✅ **Tap page corner** - flip page
- ✅ **Pinch zoom** may work (browser default)
- ✅ **Single page layout** on mobile
- ✅ All buttons are **touch-friendly**

### 12. Keyboard Shortcuts Tests
- ✅ **Left Arrow** - previous page
- ✅ **Right Arrow** - next page
- ✅ **Home** - first page
- ✅ **End** - last page
- ✅ **+ or =** - zoom in
- ✅ **-** - zoom out
- ✅ **0** - reset zoom
- ✅ **Escape** - exit fullscreen

### 13. Error Handling Tests

#### Test Invalid PDF URL
1. Temporarily break PDF URL in database
2. Try to open ebook
3. ✅ Should show error message
4. ✅ Should show troubleshooting tips
5. ✅ Should have "Close" button

#### Test Network Failure
1. Open ebook reader
2. Disconnect internet mid-load
3. ✅ Should show appropriate error
4. ✅ Should not crash

### 14. Memory Leak Tests
1. Open ebook with 200+ pages
2. Navigate through 50+ pages rapidly
3. Open Chrome DevTools > Performance > Memory
4. Check **heap size**:
   - ✅ Should not grow continuously
   - ✅ Should stabilize around 100-200MB
   - ✅ Should drop after closing reader

### 15. Visual Quality Tests
- ✅ **Text is sharp** and readable at 100% zoom
- ✅ **Images are clear** at all zoom levels
- ✅ **Page corners curl realistically**
- ✅ **Book spine visible** in center (desktop)
- ✅ **Shadows look natural**
- ✅ **Background is dark gradient**
- ✅ **Watermark visible** but subtle

### 16. Cross-Browser Tests
Test in:
- ✅ Chrome/Edge
- ✅ Firefox
- ✅ Safari
- ✅ Mobile Safari (iPhone)
- ✅ Chrome Mobile (Android)

### 17. Edge Cases
- ✅ **PDF with 1 page** - should handle gracefully
- ✅ **Very wide PDF** (landscape) - should fit properly
- ✅ **Very tall PDF** (legal size) - should fit properly
- ✅ **PDF with unusual dimensions** - should scale correctly
- ✅ **Opening multiple ebooks in sequence** - no conflicts

## Performance Benchmarks

### Expected Performance
| PDF Size | Initial Load | Page Flip | Memory Usage |
|----------|-------------|-----------|--------------|
| 10 pages | < 1s | Instant | ~50MB |
| 100 pages | < 3s | Instant | ~100MB |
| 500 pages | < 5s | Instant | ~150MB |
| 1000 pages | < 10s | Instant | ~200MB |

### Memory should NOT exceed:
- **250MB** for PDFs < 500 pages
- **400MB** for PDFs 500-1000 pages

## Common Issues & Solutions

### Issue: Pages not rendering
**Solution**: Check browser console for PDF.js errors. Verify storage CORS settings.

### Issue: Flip animation is jerky
**Solution**: Check if system is under load. Try reducing zoom level. Close other heavy tabs.

### Issue: Thumbnails not loading
**Solution**: Wait a few seconds. Check network tab for failed requests. Verify PDF is accessible.

### Issue: Progress not saving
**Solution**: Check if user is logged in. Verify database connection. Check browser console for errors.

### Issue: URL hash not working
**Solution**: Ensure hash format is correct (#p=5). Check browser history API support.

### Issue: High memory usage
**Solution**: Close and reopen reader to clear cache. Reduce cacheMaxSize in code if needed.

## Developer Tools Checklist

### Chrome DevTools Checks
1. **Console**: No errors (warnings from PDF.js are okay)
2. **Network**: PDF loads successfully (check Status 200)
3. **Performance**: Frame rate stays near 60fps during flips
4. **Memory**: Heap size stabilizes and doesn't grow infinitely
5. **Application > Local Storage**: Check for Supabase tokens

### Browser Console Commands
```javascript
// Check if PDF loaded
console.log(pdfDoc)

// Check cache size
console.log(Object.keys(pageCache).length)

// Check current page
console.log(currentPage)

// Force garbage collection (Chrome)
// Open with: chrome --enable-precise-memory-info
performance.memory
```

## Automated Testing (Future)
Consider adding:
- Cypress/Playwright E2E tests
- Jest unit tests for utility functions
- Performance regression tests
- Visual regression tests

## Sign-off Checklist

Before considering testing complete:
- ✅ All 17 test categories passed
- ✅ No console errors during normal operation
- ✅ Performance meets benchmarks
- ✅ Works on all target browsers
- ✅ Mobile experience is smooth
- ✅ No memory leaks detected
- ✅ Reading progress saves correctly
- ✅ Bookmarks work properly
- ✅ URL navigation works
- ✅ All keyboard shortcuts work
- ✅ All UI controls functional

## Production Readiness
✅ **Component is production-ready when all above tests pass**

## Questions/Issues?
1. Check browser console first
2. Verify network requests
3. Check Supabase logs
4. Review EBOOK_FLIPBOOK_UPGRADE_SUMMARY.md
5. Contact developer if issue persists

---

**Happy Testing! 🎉**
