import React, { useMemo, useRef } from "react";
import { StyleSheet, View } from "react-native";
import PagerView, {
  type PagerViewOnPageSelectedEvent,
  type PagerViewRef,
} from "rtl-pager-view";
import { Image } from "expo-image";
import { MushafImages } from "../constants/MushafImages";

interface MushafPagerProps {
  initialPage: number; // 1-indexed (Mushaf page number)
  onPageChange?: (page: number) => void;
  chapterPages: number[]; // List of mushaf page numbers for the current chapter
}

export default function MushafPager({
  initialPage,
  onPageChange,
  chapterPages,
}: MushafPagerProps) {
  const pagerRef = useRef<PagerViewRef>(null);

  // Pages stay in natural ascending Quran order; rtl-pager-view handles
  // left-to-right page turning natively (RTL book reading order).
  const initialIndex = useMemo(() => {
    const idx = chapterPages.indexOf(initialPage);
    return idx >= 0 ? idx : 0;
  }, [initialPage, chapterPages]);

  const onPageSelected = (e: PagerViewOnPageSelectedEvent) => {
    const index = e.nativeEvent.position;
    const mushafPage = chapterPages[index];
    if (onPageChange && mushafPage !== undefined) {
      onPageChange(mushafPage);
    }
  };

  return (
    <View style={styles.container}>
      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={initialIndex}
        layoutDirection="rtl"
        offscreenPageLimit={1}
        onPageSelected={onPageSelected}
      >
        {chapterPages.map((pageNumber) => (
          <View key={pageNumber} style={styles.page}>
            <View style={styles.imageWrapper}>
              <Image
                source={MushafImages[pageNumber]}
                style={styles.image}
                contentFit="contain"
                transition={200}
                placeholderContentFit="contain"
                priority="high"
                cachePolicy="memory-disk"
              />
            </View>
          </View>
        ))}
      </PagerView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000",
    overflow: "hidden",
  },
  imageWrapper: {
    width: "100%",
    height: "100%",
  },
  image: {
    width: "100%",
    height: "100%",
  },
});
