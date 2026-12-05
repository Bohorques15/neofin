import { useEffect, useMemo, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Rect, type RectProps } from 'react-native-svg';
import { Text, View } from 'uniwind/components';

export interface BarChartBar {
  id: string;
  /** X-axis label, e.g. "May". */
  label: string;
  value: number;
  /** Per-bar color; falls back to defaultColor. */
  color?: string;
  /** Small caption above the bar, e.g. "+28%". */
  valueLabel?: string;
}

interface BarChartProps {
  bars: ReadonlyArray<BarChartBar>;
  /** Chart height in px (default 160). */
  height?: number;
  /** Scale maximum; defaults to the largest bar value. */
  maxValue?: number;
  /** Max bar width in px (default 28). */
  barWidth?: number;
  defaultColor?: string;
}

const DEFAULT_COLOR = '#2563EB';
const BAR_DURATION = 520;
const BAR_STAGGER = 70;
const LABEL_DURATION = 200;

const AnimatedRect = Animated.createAnimatedComponent(Rect);

interface BarColumnProps {
  bar: BarChartBar;
  chartHeight: number;
  scaleMax: number;
  barWidth: number;
  defaultColor: string;
  index: number;
  /** Serialized values; changing it re-runs the grow-in animation. */
  signature: string;
}

/** One column: bars grow from the baseline (height 0 -> target, y compensates). */
function BarColumn({
  bar,
  chartHeight,
  scaleMax,
  barWidth,
  defaultColor,
  index,
  signature,
}: BarColumnProps) {
  const reducedMotion = useReducedMotion();
  const [areaHeight, setAreaHeight] = useState(0);
  const progress = useSharedValue(0);
  const labelProgress = useSharedValue(0);

  const ratio = scaleMax > 0 ? Math.min(Math.max(bar.value / scaleMax, 0), 1) : 0;
  const targetHeight = ratio * areaHeight;

  useEffect(() => {
    const delay = index * BAR_STAGGER;
    if (reducedMotion) {
      progress.value = 1;
      labelProgress.value = 1;
      return;
    }
    progress.value = 0;
    labelProgress.value = 0;
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: BAR_DURATION, easing: Easing.out(Easing.cubic) }),
    );
    labelProgress.value = withDelay(
      delay + BAR_DURATION,
      withTiming(1, { duration: LABEL_DURATION, easing: Easing.out(Easing.quad) }),
    );
  }, [signature, index, reducedMotion, progress, labelProgress]);

  const animatedProps = useAnimatedProps<Partial<RectProps>>(() => {
    const height = progress.value * targetHeight;
    return { y: areaHeight - height, height };
  });

  const labelStyle = useAnimatedStyle(() => ({ opacity: labelProgress.value }));

  const onAreaLayout = (event: LayoutChangeEvent) => {
    setAreaHeight(event.nativeEvent.layout.height);
  };

  return (
    <View className="flex-1 flex-col items-center" style={{ height: chartHeight }}>
      <View className="h-4 items-center justify-center">
        {bar.valueLabel ? (
          <Animated.View style={labelStyle}>
            <Text className="text-[10px] font-semibold text-ink-secondary">
              {bar.valueLabel}
            </Text>
          </Animated.View>
        ) : null}
      </View>
      <View className="w-full flex-1 items-center justify-end" onLayout={onAreaLayout}>
        {areaHeight > 0 ? (
          <Svg width={barWidth} height={areaHeight}>
            <AnimatedRect
              x={0}
              width={barWidth}
              rx={8}
              fill={bar.color ?? defaultColor}
              animatedProps={animatedProps}
            />
          </Svg>
        ) : null}
      </View>
      <Text className="mt-2 text-[11px] text-ink-muted">{bar.label}</Text>
    </View>
  );
}

/** Pure presentational bar chart with rounded rects and per-bar colors. */
export function BarChart({
  bars,
  height = 160,
  maxValue,
  barWidth = 28,
  defaultColor = DEFAULT_COLOR,
}: BarChartProps) {
  const scaleMax = maxValue ?? Math.max(...bars.map((bar) => bar.value), 0);
  const signature = useMemo(() => bars.map((bar) => bar.value).join(','), [bars]);

  return (
    <View className="flex-row items-end justify-between gap-2" style={{ height }}>
      {bars.map((bar, index) => (
        <BarColumn
          key={bar.id}
          bar={bar}
          chartHeight={height}
          scaleMax={scaleMax}
          barWidth={barWidth}
          defaultColor={defaultColor}
          index={index}
          signature={signature}
        />
      ))}
    </View>
  );
}
