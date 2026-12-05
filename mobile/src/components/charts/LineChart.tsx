import { useEffect, useId, useMemo, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Polygon,
  Polyline,
  Stop,
  Text as SvgText,
  type CircleProps,
  type PolygonProps,
  type PolylineProps,
} from 'react-native-svg';
import { View } from 'uniwind/components';

export interface LineChartPoint {
  id: string;
  /** X-axis label, e.g. "May". */
  label: string;
  value: number;
}

interface LineChartProps {
  points: ReadonlyArray<LineChartPoint>;
  /** Chart height in px (default 160). */
  height?: number;
  /** Line + dots color (default brand blue). */
  color?: string;
  /** Scale bounds; default 0 to a 15% headroom over the max value. */
  minValue?: number;
  maxValue?: number;
  /** Render the gradient area under the line (default true). */
  showArea?: boolean;
  /** Index of the emphasized dot (defaults to the last point). */
  activeIndex?: number;
  /** Optional comparison series rendered as a dashed line under the main one. */
  comparePoints?: ReadonlyArray<LineChartPoint>;
  compareColor?: string;
}

const DEFAULT_COLOR = '#2563EB';
const DEFAULT_COMPARE_COLOR = '#CBD5E1';
const AXIS_LABEL_COLOR = '#64748B';
const PAD_X = 12;
const PAD_TOP = 10;
const PAD_BOTTOM = 24;
const DOT_RADIUS = 3.5;
const ACTIVE_DOT_RADIUS = 4.5;
const LINE_DURATION = 900;
const AREA_DELAY = LINE_DURATION + 80;
const COMPARE_DELAY = LINE_DURATION + 150;
const DOT_STAGGER = 60;
const FADE_DURATION = 260;

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const AnimatedPolygon = Animated.createAnimatedComponent(Polygon);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface PointCoord {
  point: LineChartPoint;
  x: number;
  y: number;
}

/** Sum of segment lengths for the polyline reveal (pathLength is web-only). */
function polylineLength(coords: ReadonlyArray<PointCoord>): number {
  return coords.reduce(
    (sum, coord, index) =>
      index === 0
        ? 0
        : sum + Math.hypot(coord.x - coords[index - 1].x, coord.y - coords[index - 1].y),
    0,
  );
}

interface LineDotProps {
  coord: PointCoord;
  radius: number;
  color: string;
  index: number;
  /** Serialized values; changing it re-runs the pop-in animation. */
  signature: string;
}

/** One data dot: pops in (r + opacity) after the line has drawn. */
function LineDot({ coord, radius, color, index, signature }: LineDotProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      progress.value = 1;
      return;
    }
    progress.value = 0;
    progress.value = withDelay(
      LINE_DURATION + index * DOT_STAGGER,
      withTiming(1, { duration: FADE_DURATION, easing: Easing.out(Easing.back(1.8)) }),
    );
  }, [signature, index, reducedMotion, progress]);

  const animatedProps = useAnimatedProps<Partial<CircleProps>>(() => ({
    r: progress.value * radius,
    opacity: Math.min(progress.value, 1),
  }));

  return (
    <AnimatedCircle
      cx={coord.x}
      cy={coord.y}
      fill={color}
      stroke="#FFFFFF"
      strokeWidth={2}
      animatedProps={animatedProps}
    />
  );
}

interface CompareDotProps {
  cx: number;
  cy: number;
  /** Shared progress of the compare series; the dot fades in with it. */
  progress: SharedValue<number>;
}

/** Small dot of the dashed comparison series. */
function CompareDot({ cx, cy, progress }: CompareDotProps) {
  const animatedProps = useAnimatedProps<Partial<CircleProps>>(() => ({
    opacity: progress.value,
  }));

  return (
    <AnimatedCircle
      cx={cx}
      cy={cy}
      r={2.5}
      fill="#94A3B8"
      animatedProps={animatedProps}
    />
  );
}

/** Pure presentational line chart: polyline + gradient area + dots + month labels. */
export function LineChart({
  points,
  height = 160,
  color = DEFAULT_COLOR,
  minValue = 0,
  maxValue,
  showArea = true,
  activeIndex,
  comparePoints,
  compareColor = DEFAULT_COMPARE_COLOR,
}: LineChartProps) {
  const gradientId = `line-area-${useId()}`;
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const lineProgress = useSharedValue(0);
  const areaProgress = useSharedValue(0);
  const compareProgress = useSharedValue(0);

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  const signature = useMemo(
    () =>
      `${points.map((point) => point.value).join(',')}|${
        comparePoints?.map((point) => point.value).join(',') ?? ''
      }`,
    [points, comparePoints],
  );

  const dataMax = Math.max(
    ...points.map((point) => point.value),
    ...(comparePoints?.map((point) => point.value) ?? []),
    0,
  );
  const scaleMax = maxValue ?? (dataMax > 0 ? dataMax * 1.15 : 1);
  const scaleMin = minValue;
  const span = scaleMax - scaleMin || 1;

  const plotHeight = height - PAD_TOP - PAD_BOTTOM;
  const plotWidth = Math.max(width - PAD_X * 2, 0);
  const emphasized = activeIndex ?? points.length - 1;

  const toCoords = (series: ReadonlyArray<LineChartPoint>): PointCoord[] =>
    series.map((point, index) => {
      const step = series.length > 1 ? plotWidth / (series.length - 1) : 0;
      const x = PAD_X + index * step;
      const ratio = (point.value - scaleMin) / span;
      const y = PAD_TOP + (1 - Math.min(Math.max(ratio, 0), 1)) * plotHeight;
      return { point, x, y };
    });

  const coords = toCoords(points);
  const compareCoords = comparePoints ? toCoords(comparePoints) : null;

  const linePoints = coords.map(({ x, y }) => `${x},${y}`).join(' ');
  const compareLinePoints = compareCoords
    ? compareCoords.map(({ x, y }) => `${x},${y}`).join(' ')
    : '';
  const baselineY = PAD_TOP + plotHeight;
  const areaPoints =
    coords.length > 0
      ? `${coords[0].x},${baselineY} ${linePoints} ${coords[coords.length - 1].x},${baselineY}`
      : '';

  const lineLength = polylineLength(coords);

  useEffect(() => {
    if (reducedMotion) {
      lineProgress.value = 1;
      areaProgress.value = 1;
      compareProgress.value = 1;
      return;
    }
    lineProgress.value = 0;
    areaProgress.value = 0;
    compareProgress.value = 0;
    lineProgress.value = withTiming(1, {
      duration: LINE_DURATION,
      easing: Easing.out(Easing.cubic),
    });
    areaProgress.value = withDelay(
      AREA_DELAY,
      withTiming(1, { duration: FADE_DURATION, easing: Easing.out(Easing.quad) }),
    );
    compareProgress.value = withDelay(
      COMPARE_DELAY,
      withTiming(1, { duration: FADE_DURATION + 120, easing: Easing.out(Easing.quad) }),
    );
  }, [signature, reducedMotion, lineProgress, areaProgress, compareProgress]);

  const lineAnimatedProps = useAnimatedProps<Partial<PolylineProps>>(() => ({
    strokeDashoffset: lineLength * (1 - lineProgress.value),
  }));

  const areaAnimatedProps = useAnimatedProps<Partial<PolygonProps>>(() => ({
    opacity: areaProgress.value,
  }));

  const compareAnimatedProps = useAnimatedProps<Partial<PolylineProps>>(() => ({
    opacity: compareProgress.value,
  }));

  return (
    <View style={{ height }} className="w-full" onLayout={onLayout}>
      {width > 0 && points.length > 1 ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.18} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {compareCoords ? (
            <AnimatedPolyline
              points={compareLinePoints}
              fill="none"
              stroke={compareColor}
              strokeWidth={1.8}
              strokeDasharray="3,3"
              strokeLinecap="round"
              animatedProps={compareAnimatedProps}
            />
          ) : null}
          {compareCoords
            ? compareCoords.map(({ point, x, y }) => (
                <CompareDot key={point.id} cx={x} cy={y} progress={compareProgress} />
              ))
            : null}
          {showArea ? (
            <AnimatedPolygon
              points={areaPoints}
              fill={`url(#${gradientId})`}
              animatedProps={areaAnimatedProps}
            />
          ) : null}
          <AnimatedPolyline
            points={linePoints}
            fill="none"
            stroke={color}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[lineLength, lineLength]}
            animatedProps={lineAnimatedProps}
          />
          {coords.map((coord, index) => (
            <LineDot
              key={coord.point.id}
              coord={coord}
              radius={index === emphasized ? ACTIVE_DOT_RADIUS : DOT_RADIUS}
              color={color}
              index={index}
              signature={signature}
            />
          ))}
          {coords.map(({ point, x }, index) => (
            <SvgText
              key={`${point.id}-label`}
              x={x}
              y={height - 6}
              fontSize={10}
              fontWeight={index === emphasized ? '700' : '600'}
              fill={index === emphasized ? color : AXIS_LABEL_COLOR}
              textAnchor="middle"
            >
              {point.label}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}
