import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Alert,
  ScrollView,
  Dimensions,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, G, Text as SvgText } from 'react-native-svg';
import { useDashboardData, CashTransaction, FixedExpense } from '../../hooks/useDashboardData';
import { theme } from '../../theme';
import { MotiView } from 'moti';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Banknote,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowDown,
  ArrowUp,
  Wallet,
  CreditCard,
  Calendar,
  CloudLightning,
  Settings,
  ChevronRight,
  ChevronLeft,
  HelpCircle,
  Tag,
  Briefcase,
  ArrowRightLeft,
  TrendingUp,
  RefreshCw
} from 'lucide-react-native';
import { styles } from './styles';

const CATEGORY_COLORS = [
  '#4a90e2', // Sleek Blue
  '#bc6c89', // Muted Pink/Plum
  '#f0657a', // Coral Red
  '#fda78f', // Soft Peach/Orange
  '#77bfa3', // Mint Green
  '#12acb9', // Vibrant Teal
  '#5755ac', // Deep Purple
  '#ffcd56', // Yellow
  '#4bc0c0', // Teal
  '#9966ff', // Lavender
  '#ff9f40'  // Orange
];

interface CategoryDonutChartProps {
  data: { category: string; amount: number }[];
  total: number;
  formatCurrency: (val: number) => string;
}

const CategoryDonutChart = ({ data, total, formatCurrency }: CategoryDonutChartProps) => {
  if (!data || data.length === 0 || total <= 0) return null;

  const size = 180;
  const radius = 60;
  const strokeWidth = 22;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius; // 376.99

  let accumulatedPercentage = 0;

  return (
    <View style={styles.chartWrapper}>
      <View style={styles.svgWrapper}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Base gray ring background */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {/* Slices grouped in G rotated to start at 12 o'clock */}
          <G transform={`rotate(-90 ${center} ${center})`}>
            {data.map((item, idx) => {
              const percentage = item.amount / total;
              const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
              const strokeDasharray = `${percentage * circumference} ${circumference}`;
              const strokeDashoffset = -accumulatedPercentage * circumference;

              accumulatedPercentage += percentage;

              return (
                <Circle
                  key={idx}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                />
              );
            })}
          </G>

          {/* Slices percentage labels */}
          {(() => {
            let runningPercentage = 0;
            return data.map((item, idx) => {
              const percentage = item.amount / total;
              const startPercentage = runningPercentage;
              const endPercentage = runningPercentage + percentage;
              runningPercentage += percentage;

              // Only show text if slice is wide enough (>= 6%)
              if (percentage < 0.06) return null;

              const midPercentage = (startPercentage + endPercentage) / 2;
              const midAngle = (midPercentage * 360 - 90) * (Math.PI / 180);
              const tx = center + radius * Math.cos(midAngle);
              const ty = center + radius * Math.sin(midAngle) + 3; // vertical center shift

              return (
                <SvgText
                  key={idx}
                  x={tx}
                  y={ty}
                  fill="#ffffff"
                  fontSize={10}
                  fontWeight="bold"
                  textAnchor="middle"
                  alignmentBaseline="central"
                >
                  {`${Math.round(percentage * 100)}%`}
                </SvgText>
              );
            });
          })()}

          {/* Center text overlay */}
          <SvgText
            x={center}
            y={center}
            fill={theme.colors.text}
            fontSize={14}
            fontWeight="bold"
            textAnchor="middle"
            alignmentBaseline="central"
          >
            Expense
          </SvgText>
        </Svg>
      </View>

      {/* Legend wrapper on the right */}
      <View style={styles.legendWrapper}>
        <ScrollView style={styles.legendScroll} showsVerticalScrollIndicator={false} nestedScrollEnabled={true}>
          {data.map((item, idx) => {
            const percentage = total > 0 ? (item.amount / total) * 100 : 0;
            const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
            return (
              <View key={idx} style={styles.legendItem}>
                <View style={styles.legendTextContainer}>
                  <Text style={styles.legendCategoryName} numberOfLines={1}>
                    {item.category}
                  </Text>
                  <Text style={styles.legendCategoryValue}>
                    {formatCurrency(item.amount)} ({percentage.toFixed(0)}%)
                  </Text>
                </View>
                <View style={[styles.legendColorDot, { borderColor: color, marginLeft: 8, marginRight: 0 }]} />
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
};

export default CategoryDonutChart;
