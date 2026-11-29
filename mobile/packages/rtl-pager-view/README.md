# rtl-pager-view

A drop-in RTL-first replacement for `react-native-pager-view`, built specifically for authentic **Mushaf (Quran) recitation** in React Native & Expo (iOS, Android, and Web).

## Why?

`react-native-pager-view` assumes an LTR page coordinate system where index `0` is on the far left. For a physical Mushaf (Arabic book), reading starts from the right and you turn pages **Left-to-Right** (`→`) to advance to the next page (Page 1 → Page 2 → Page 3) and **Right-to-Left** (`←`) to return to the previous page.

`rtl-pager-view` implements native-feeling, 60/120fps UI-thread horizontal paging powered by `react-native-gesture-handler` and `react-native-reanimated`, with `"rtl"` as the default `layoutDirection`:

- **No array reversal hacks**: Pass pages in natural ascending order `[1, 2, 3, ...]`.
- **Natural Left-to-Right page turns**: Swiping Left-to-Right advances to `page + 1`; swiping Right-to-Left returns to `page - 1`.
- **Drop-in `PagerView` API**: Supports `initialPage`, `onPageSelected`, `onPageScroll`, `onPageScrollStateChanged`, `scrollEnabled`, `overdrag`, `offscreenPageLimit`, `pageMargin`, and ref methods (`setPage`, `setPageWithoutAnimation`, `setScrollEnabled`).
- **Virtualized rendering**: Only mounts pages within `offscreenPageLimit` of the active page to keep memory low across long Surahs or the full 604-page Mushaf.
- **Cross-platform**: Works identically on iOS, Android, and Web (including Left/Right arrow keyboard navigation on Web).

## Usage

```tsx
import PagerView, { type PagerViewRef } from "rtl-pager-view";

const pagerRef = useRef<PagerViewRef>(null);

<PagerView
  ref={pagerRef}
  style={{ flex: 1 }}
  initialPage={0}
  layoutDirection="rtl"
  onPageSelected={(e) => {
    console.log("Logical page index:", e.nativeEvent.position);
  }}
>
  {pages.map((page) => (
    <View key={page}>{/* page content */}</View>
  ))}
</PagerView>;
```
