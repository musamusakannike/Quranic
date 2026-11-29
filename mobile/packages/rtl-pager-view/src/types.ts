import type React from "react";
import type { StyleProp, ViewStyle } from "react-native";

/**
 * Reading / paging layout direction:
 * - `"rtl"` (default): Quran / Arabic book order. Page 0 is the first page.
 *   Swiping Left-to-Right advances to the next page (index + 1);
 *   swiping Right-to-Left returns to the previous page (index - 1).
 * - `"ltr"`: Standard Western book order. Page 0 is the first page.
 *   Swiping Right-to-Left advances to the next page (index + 1);
 *   swiping Left-to-Right returns to the previous page (index - 1).
 */
export type LayoutDirection = "rtl" | "ltr";

export type PageScrollState = "idle" | "dragging" | "settling";

export interface PagerViewOnPageSelectedEventData {
  position: number;
}

export interface PagerViewOnPageSelectedEvent {
  nativeEvent: PagerViewOnPageSelectedEventData;
}

export interface PagerViewOnPageScrollEventData {
  position: number;
  offset: number;
}

export interface PagerViewOnPageScrollEvent {
  nativeEvent: PagerViewOnPageScrollEventData;
}

export interface PageScrollStateChangedNativeEventData {
  pageScrollState: PageScrollState;
}

export interface PageScrollStateChangedNativeEvent {
  nativeEvent: PageScrollStateChangedNativeEventData;
}

export interface RTLPagerViewRef {
  /** Smoothly animate to the given 0-indexed logical page. */
  setPage: (selectedPage: number) => void;
  /** Immediately jump to the given 0-indexed logical page without animation. */
  setPageWithoutAnimation: (selectedPage: number) => void;
  /** Dynamically enable or disable swipe gestures. */
  setScrollEnabled: (scrollEnabled: boolean) => void;
}

/** Alias matching `react-native-pager-view` naming conventions. */
export type PagerViewRef = RTLPagerViewRef;

export interface RTLPagerViewProps {
  /** Initial 0-indexed logical page to display. Defaults to `0`. */
  initialPage?: number;
  /**
   * Paging direction. Defaults to `"rtl"` so swiping Left-to-Right advances
   * to the next page, matching real-world Mushaf recitation.
   */
  layoutDirection?: LayoutDirection;
  /** Enable or disable swipe gestures. Defaults to `true`. */
  scrollEnabled?: boolean;
  /** Enable rubber-band overdrag past the first/last page. Defaults to `true`. */
  overdrag?: boolean;
  /**
   * Number of pages to keep mounted on each side of the active page.
   * Defaults to `1` (mounts previous, current, and next page).
   */
  offscreenPageLimit?: number;
  /** Blank horizontal spacing (in dp) between adjacent pages. Defaults to `0`. */
  pageMargin?: number;
  /**
   * Fraction of page width (0..1) a slow drag must cross to turn the page.
   * Defaults to `0.22`.
   */
  swipeThreshold?: number;
  /**
   * Horizontal swipe velocity (px/s) required for a quick flick to turn the page.
   * Defaults to `350`.
   */
  velocityThreshold?: number;
  /** Fired when a new logical page becomes selected. */
  onPageSelected?: (event: PagerViewOnPageSelectedEvent) => void;
  /** Fired continuously during page transitions with current position and offset. */
  onPageScroll?: (event: PagerViewOnPageScrollEvent) => void;
  /** Fired when the scroll state transitions between idle, dragging, and settling. */
  onPageScrollStateChanged?: (event: PageScrollStateChangedNativeEvent) => void;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  testID?: string;
}

/** Alias matching `react-native-pager-view` naming conventions. */
export type PagerViewProps = RTLPagerViewProps;
