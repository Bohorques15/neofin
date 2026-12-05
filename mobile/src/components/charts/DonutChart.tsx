import { useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, type CircleProps } from 'react-native-svg';
import { Text, View } from 'uniwind/components';

export interface DonutChartSegment {
  id: string;
  /** Segment weight; percentages are derived from the total. */
  value: number;
  color: string;
}

interface DonutChartProps {
  segments: ReadonlyArray<DonutChartSegment>;
  /** Outer diameter in px (default 176, mirrors the 44-unit design donut). */
  size?: number;
  strokeWidth?: number;
  /** Big label in the donut hole, e.g. "$1,450.75". */
  centerLabel?: string;
  /** Small uppercase caption under the center label, e.g. "Total". */
  centerCaption?: string;
}

const SEGMENT_DURATION = 650;
const SEGMENT_STAGGER = 90;
const CENTER_DURATION = 260;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface DonutArcProps {
  segment: DonutChartSegment;
  dash: number;
  offset: number;
  circumference: number;
  center: number;
  radius: number;
  strokeWidth: number;
  index: number;
  /** Serialized values; changing it re-runs the sweep animation. */
  signature: string;
}

/** One arc: sweeps in via animated dash length (arc progress) + opacity. */
function DonutArc({
  segment,
  dash,
  offset,
  circumference,
  center,
  radius,
  strokeWidth,
  index,
  signature,
}: DonutArcProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      progress.value = 1;
      return;
    }
    progress.value = 0;
    progress.value = withDelay(
      index * SEGMENT_STAGGER,
      withTiming(1, { duration: SEGMENT_DURATION, easing: Easing.out(Easing.cubic) }),
    );
  }, [signature, index, reducedMotion, progress]);

  const animatedProps = useAnimatedProps<Partial<CircleProps>>(() => {
    const visible = progress.value * dash;
    const rest = Math.max(circumference - visible, 0);
    return {
      strokeDasharray: `${visible} ${rest}`,
      opacity: progress.value,
    };
  });

  return (
    <AnimatedCircle
      cx={center}
      cy={center}
      r={radius}
      stroke={segment.color}
      strokeWidth={strokeWidth}
      fill="none"
      strokeLinecap="round"
      strokeDashoffset={-offset}
      animatedProps={animatedProps}
    />
  );
}

/** Pure presentational donut chart built from SVG circle stroke-dash segments. */
export function DonutChart({
  segments,
  size = 176,
  strokeWidth = 20,
  centerLabel,
  centerCaption,
}: DonutChartProps) {
  const reducedMotion = useReducedMotion();
  const centerProgress = useSharedValue(0);

  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const arcs = useMemo(
    () =>
      segments.reduce<Array<{ segment: DonutChartSegment; dash: number; offset: number }>>(
        (acc, segment) => {
          const fraction = total > 0 ? segment.value / total : 0;
          const dash = fraction * circumference;
          const offset = acc.reduce((sum, arc) => sum + arc.dash, 0);
          acc.push({ segment, dash, offset });
          return acc;
        },
        [],
      ),
    [segments, total, circumference],
  );

  const signature = useMemo(
    () => segments.map((segment) => segment.value).join(','),
    [segments],
  );

  useEffect(() => {
    if (reducedMotion) {
      centerProgress.value = 1;
      return;
    }
    const delay = Math.max(segments.length - 1, 0) * SEGMENT_STAGGER + CENTER_DURATION + 60;
    centerProgress.value = 0;
    centerProgress.value = withDelay(
      delay,
      withTiming(1, { duration: CENTER_DURATION, easing: Easing.out(Easing.quad) }),
    );
  }, [signature, segments.length, reducedMotion, centerProgress]);

  const centerStyle = useAnimatedStyle(() => ({
    opacity: centerProgress.value,
    transform: [{ scale: 0.9 + 0.1 * centerProgress.value }],
  }));

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke="#F0F4F9"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {arcs.map((arc, index) => (
          <DonutArc
            key={arc.segment.id}
            segment={arc.segment}
            dash={arc.dash}
            offset={arc.offset}
            circumference={circumference}
            center={center}
            radius={radius}
            strokeWidth={strokeWidth}
            index={index}
            signature={signature}
          />
        ))}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, centerStyle]}>
        <View className="flex-1 items-center justify-center">
          {centerLabel ? (
            <Text className="text-base font-bold text-ink" numberOfLines={1}>
              {centerLabel}
            </Text>
          ) : null}
          {centerCaption ? (
            <Text className="text-[10px] uppercase text-ink-secondary">{centerCaption}</Text>
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
}
