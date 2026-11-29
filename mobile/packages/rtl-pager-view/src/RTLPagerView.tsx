import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Dimensions,
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import type {
  PageScrollState,
  RTLPagerViewProps,
  RTLPagerViewRef,
} from "./types";

const SPRING_CONFIG = {
  damping: 28,
  stiffness: 260,
  mass: 0.9,
  overshootClamping: true,
} as const;

const OVERDRAG_RESISTANCE = 0.25;
const MAX_OVERDRAG = 0.35;

function clamp(value: number, min: number, max: number): number {
  "worklet";
  return Math.min(Math.max(value, min), max);
}

interface PageSlotProps {
  index: number;
  progress: SharedValue<number>;
  pageWidthSV: SharedValue<number>;
  pageMargin: number;
  directionSign: 1 | -1;
  children: React.ReactNode;
}

const PageSlot = React.memo(function PageSlot({
  index,
  progress,
  pageWidthSV,
  pageMargin,
  directionSign,
  children,
}: PageSlotProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const stride = pageWidthSV.value + pageMargin;
    const translateX = directionSign * (progress.value - index) * stride;
    return {
      width: pageWidthSV.value,
      transform: [{ translateX }],
    };
  }, [index, pageMargin, directionSign]);

  return (
    <Animated.View style={[styles.pageSlot, animatedStyle]}>
      {children}
    </Animated.View>
  );
});

export const RTLPagerView = forwardRef<RTLPagerViewRef, RTLPagerViewProps>(
  function RTLPagerView(
    {
      initialPage = 0,
      layoutDirection = "rtl",
      scrollEnabled = true,
      overdrag = true,
      offscreenPageLimit = 1,
      pageMargin = 0,
      swipeThreshold = 0.22,
      velocityThreshold = 350,
      onPageSelected,
      onPageScroll,
      onPageScrollStateChanged,
      style,
      children,
      testID,
    },
    ref,
  ) {
    const pages = useMemo(() => React.Children.toArray(children), [children]);
    const pageCount = pages.length;
    const maxPage = Math.max(0, pageCount - 1);

    const clampedInitialPage = Math.min(Math.max(0, initialPage), maxPage);

    const [activePage, setActivePage] = useState<number>(clampedInitialPage);
    const [imperativeScrollEnabled, setImperativeScrollEnabled] =
      useState<boolean>(scrollEnabled);

    useEffect(() => {
      setImperativeScrollEnabled(scrollEnabled);
    }, [scrollEnabled]);

    const effectiveScrollEnabled = imperativeScrollEnabled && pageCount > 1;
    const directionSign: 1 | -1 = layoutDirection === "rtl" ? 1 : -1;

    const initialWidth = Dimensions.get("window").width;
    const pageWidthSV = useSharedValue<number>(initialWidth);
    const progress = useSharedValue<number>(clampedInitialPage);
    const startProgress = useSharedValue<number>(clampedInitialPage);
    const startPage = useSharedValue<number>(clampedInitialPage);
    const maxPageSV = useSharedValue<number>(maxPage);

    useEffect(() => {
      maxPageSV.value = maxPage;
    }, [maxPage, maxPageSV]);

    const lastSelectedPageRef = useRef<number>(clampedInitialPage);
    const onPageSelectedRef = useRef(onPageSelected);
    const onPageScrollRef = useRef(onPageScroll);
    const onPageScrollStateChangedRef = useRef(onPageScrollStateChanged);

    useEffect(() => {
      onPageSelectedRef.current = onPageSelected;
    }, [onPageSelected]);

    useEffect(() => {
      onPageScrollRef.current = onPageScroll;
    }, [onPageScroll]);

    useEffect(() => {
      onPageScrollStateChangedRef.current = onPageScrollStateChanged;
    }, [onPageScrollStateChanged]);

    // Keep activePage & progress in bounds if pageCount shrinks
    useEffect(() => {
      if (activePage > maxPage) {
        const next = maxPage;
        setActivePage(next);
        lastSelectedPageRef.current = next;
        progress.value = next;
      }
    }, [activePage, maxPage, progress]);

    const emitScrollState = useCallback((pageScrollState: PageScrollState) => {
      onPageScrollStateChangedRef.current?.({
        nativeEvent: { pageScrollState },
      });
    }, []);

    const emitPageScroll = useCallback((position: number, offset: number) => {
      onPageScrollRef.current?.({
        nativeEvent: { position, offset },
      });
    }, []);

    const commitSelectedPage = useCallback((nextPage: number) => {
      setActivePage(nextPage);
      if (lastSelectedPageRef.current !== nextPage) {
        lastSelectedPageRef.current = nextPage;
        onPageSelectedRef.current?.({
          nativeEvent: { position: nextPage },
        });
      }
    }, []);

    const hasOnPageScroll = Boolean(onPageScroll);

    useAnimatedReaction(
      () => progress.value,
      (current, previous) => {
        if (!hasOnPageScroll || previous === null || current === previous) {
          return;
        }
        const bounded = clamp(current, 0, maxPageSV.value);
        const position = Math.floor(bounded);
        const offset = bounded - position;
        scheduleOnRN(emitPageScroll, position, offset);
      },
      [hasOnPageScroll, emitPageScroll],
    );

    const animateToPage = useCallback(
      (target: number) => {
        const clampedTarget = Math.min(Math.max(0, Math.round(target)), maxPage);
        emitScrollState("settling");
        commitSelectedPage(clampedTarget);
        progress.value = withSpring(
          clampedTarget,
          SPRING_CONFIG,
          (finished) => {
            if (finished) {
              scheduleOnRN(emitScrollState, "idle");
            }
          },
        );
      },
      [maxPage, emitScrollState, commitSelectedPage, progress],
    );

    const jumpToPage = useCallback(
      (target: number) => {
        const clampedTarget = Math.min(Math.max(0, Math.round(target)), maxPage);
        cancelAnimation(progress);
        progress.value = clampedTarget;
        commitSelectedPage(clampedTarget);
        emitScrollState("idle");
      },
      [maxPage, progress, commitSelectedPage, emitScrollState],
    );

    useImperativeHandle(
      ref,
      () => ({
        setPage: animateToPage,
        setPageWithoutAnimation: jumpToPage,
        setScrollEnabled: (enabled: boolean) => {
          setImperativeScrollEnabled(enabled);
        },
      }),
      [animateToPage, jumpToPage],
    );

    // Keyboard navigation on Web (ArrowLeft = next page in RTL, ArrowRight = previous page in RTL)
    useEffect(() => {
      if (Platform.OS !== "web" || !effectiveScrollEnabled) {
        return;
      }
      if (typeof window === "undefined") {
        return;
      }

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "ArrowLeft") {
          const delta = layoutDirection === "rtl" ? 1 : -1;
          const next = Math.min(Math.max(0, lastSelectedPageRef.current + delta), maxPage);
          if (next !== lastSelectedPageRef.current) {
            animateToPage(next);
          }
        } else if (event.key === "ArrowRight") {
          const delta = layoutDirection === "rtl" ? -1 : 1;
          const next = Math.min(Math.max(0, lastSelectedPageRef.current + delta), maxPage);
          if (next !== lastSelectedPageRef.current) {
            animateToPage(next);
          }
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
      };
    }, [effectiveScrollEnabled, layoutDirection, maxPage, animateToPage]);

    const handleLayout = useCallback(
      (event: LayoutChangeEvent) => {
        const measuredWidth = event.nativeEvent.layout.width;
        if (measuredWidth > 0 && measuredWidth !== pageWidthSV.value) {
          pageWidthSV.value = measuredWidth;
        }
      },
      [pageWidthSV],
    );

    const panGesture = useMemo(() => {
      return Gesture.Pan()
        .enabled(effectiveScrollEnabled)
        .activeOffsetX([-10, 10])
        .failOffsetY([-20, 20])
        .onStart(() => {
          cancelAnimation(progress);
          startProgress.value = progress.value;
          startPage.value = clamp(
            Math.round(progress.value),
            0,
            maxPageSV.value,
          );
          scheduleOnRN(emitScrollState, "dragging");
        })
        .onUpdate((event) => {
          const stride = Math.max(1, pageWidthSV.value + pageMargin);
          const rawProgress =
            startProgress.value + (directionSign * event.translationX) / stride;

          if (rawProgress < 0) {
            progress.value = overdrag
              ? Math.max(-MAX_OVERDRAG, rawProgress * OVERDRAG_RESISTANCE)
              : 0;
          } else if (rawProgress > maxPageSV.value) {
            const excess = rawProgress - maxPageSV.value;
            progress.value = overdrag
              ? maxPageSV.value +
                Math.min(MAX_OVERDRAG, excess * OVERDRAG_RESISTANCE)
              : maxPageSV.value;
          } else {
            progress.value = rawProgress;
          }
        })
        .onEnd((event) => {
          const stride = Math.max(1, pageWidthSV.value + pageMargin);
          const directionalVelocity = directionSign * event.velocityX;
          const delta = progress.value - startPage.value;

          let target = startPage.value;
          if (
            directionalVelocity > velocityThreshold ||
            delta > swipeThreshold
          ) {
            target = Math.min(maxPageSV.value, startPage.value + 1);
          } else if (
            directionalVelocity < -velocityThreshold ||
            delta < -swipeThreshold
          ) {
            target = Math.max(0, startPage.value - 1);
          }

          scheduleOnRN(emitScrollState, "settling");
          scheduleOnRN(commitSelectedPage, target);

          progress.value = withSpring(
            target,
            {
              ...SPRING_CONFIG,
              velocity: directionalVelocity / stride,
            },
            (finished) => {
              if (finished) {
                scheduleOnRN(emitScrollState, "idle");
              }
            },
          );
        })
        .onFinalize((_, success) => {
          if (!success) {
            const target = clamp(
              Math.round(progress.value),
              0,
              maxPageSV.value,
            );
            progress.value = withSpring(target, SPRING_CONFIG, (finished) => {
              if (finished) {
                scheduleOnRN(emitScrollState, "idle");
              }
            });
          }
        });
    }, [
      effectiveScrollEnabled,
      directionSign,
      pageMargin,
      overdrag,
      swipeThreshold,
      velocityThreshold,
      progress,
      startProgress,
      startPage,
      maxPageSV,
      pageWidthSV,
      emitScrollState,
      commitSelectedPage,
    ]);

    const safeLimit = Math.max(1, offscreenPageLimit);
    const windowStart = Math.max(0, activePage - safeLimit);
    const windowEnd = Math.min(maxPage, activePage + safeLimit);

    const visibleIndices = useMemo(() => {
      if (pageCount === 0) return [];
      const indices: number[] = [];
      for (let i = windowStart; i <= windowEnd; i++) {
        indices.push(i);
      }
      return indices;
    }, [pageCount, windowStart, windowEnd]);

    return (
      <GestureDetector gesture={panGesture}>
        <View
          testID={testID}
          style={[styles.container, style]}
          onLayout={handleLayout}
        >
          {visibleIndices.map((index) => (
            <PageSlot
              key={index}
              index={index}
              progress={progress}
              pageWidthSV={pageWidthSV}
              pageMargin={pageMargin}
              directionSign={directionSign}
            >
              {pages[index]}
            </PageSlot>
          ))}
        </View>
      </GestureDetector>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
  },
  pageSlot: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
  },
});

export default RTLPagerView;
