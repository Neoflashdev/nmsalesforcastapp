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
  Switch,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useDashboardData, SupplierCredit, SupplierCheque } from '../../hooks/useDashboardData';
import { useCustomerPhones } from '../../hooks/useCustomerPhones';
import { theme } from '../../theme';
import { MotiView } from 'moti';
import {
  ArrowLeft,
  Search,
  ChevronDown,
  ChevronUp,
  Receipt,
  Users,
  CreditCard,
  Banknote,
  Calendar,
  MapPin,
  Edit2,
  Check,
  X,
  Plus,
  CheckCircle2,
  CloudLightning,
  Phone,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native';
import { styles } from './styles';

interface CustomCalendarModalProps {
  visible: boolean;
  onClose: () => void;
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}

const CustomCalendarModal = ({ visible, onClose, selectedDate, onSelectDate }: CustomCalendarModalProps) => {
  const todayStr = new Date().toLocaleDateString('en-CA');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  // Reset month/year to selected date if it changes and is opened
  useEffect(() => {
    if (visible && selectedDate) {
      const parts = selectedDate.split('-');
      if (parts.length === 3) {
        setCurrentYear(parseInt(parts[0]));
        setCurrentMonth(parseInt(parts[1]) - 1);
      }
    }
  }, [visible, selectedDate]);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const getDaysGrid = () => {
    const cells = [];
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const currentMonthDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const m = currentMonth === 0 ? 11 : currentMonth - 1;
      const y = currentMonth === 0 ? currentYear - 1 : currentYear;
      cells.push({
        day: d,
        isCurrentMonth: false,
        dateString: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      });
    }

    for (let i = 1; i <= currentMonthDays; i++) {
      cells.push({
        day: i,
        isCurrentMonth: true,
        dateString: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`
      });
    }

    const totalCells = cells.length <= 35 ? 35 : 42;
    const remaining = totalCells - cells.length;
    for (let i = 1; i <= remaining; i++) {
      const m = currentMonth === 11 ? 0 : currentMonth + 1;
      const y = currentMonth === 11 ? currentYear + 1 : currentYear;
      cells.push({
        day: i,
        isCurrentMonth: false,
        dateString: `${y}-${String(m + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`
      });
    }

    return cells;
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const handleSelect = (dateStr: string) => {
    onSelectDate(dateStr);
    onClose();
  };

  const handleShowAll = () => {
    onSelectDate(null);
    onClose();
  };

  const handleToday = () => {
    onSelectDate(todayStr);
    onClose();
  };

  const gridCells = getDaysGrid();

  return (
    <Modal visible={visible} transparent={true} animationType="fade" onRequestClose={onClose}>
      <View style={styles.calModalBackdrop}>
        <MotiView
          from={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          style={styles.calModalCard}
        >
          {/* Calendar Header */}
          <View style={styles.calHeader}>
            <TouchableOpacity onPress={handlePrevMonth} style={styles.calNavButton}>
              <ChevronLeft size={16} color={theme.colors.text} />
            </TouchableOpacity>
            <Text style={styles.calHeaderTitle}>
              {months[currentMonth]} {currentYear}
            </Text>
            <TouchableOpacity onPress={handleNextMonth} style={styles.calNavButton}>
              <ChevronRight size={16} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          {/* Weekday Labels */}
          <View style={styles.calWeekdaysRow}>
            {weekdays.map((w, idx) => (
              <Text key={idx} style={styles.calWeekdayText}>
                {w}
              </Text>
            ))}
          </View>

          {/* Days Grid */}
          <View style={styles.calGrid}>
            {gridCells.map((cell, idx) => {
              const isSelected = cell.dateString === selectedDate;
              const isToday = cell.dateString === todayStr;
              
              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.calCell,
                    !cell.isCurrentMonth && styles.calCellInactive,
                    isToday && styles.calCellToday,
                    isSelected && styles.calCellSelected,
                  ]}
                  onPress={() => handleSelect(cell.dateString)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.calCellText,
                      !cell.isCurrentMonth && styles.calCellTextInactive,
                      isToday && styles.calCellTextToday,
                      isSelected && styles.calCellTextSelected,
                    ]}
                  >
                    {cell.day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Calendar Footer Buttons */}
          <View style={styles.calFooter}>
            <TouchableOpacity onPress={handleShowAll} style={styles.calFooterButtonOutline}>
              <Text style={styles.calFooterButtonTextOutline}>Show All Dates</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={handleToday} style={styles.calFooterButtonSolid}>
              <Text style={styles.calFooterButtonTextSolid}>Today</Text>
            </TouchableOpacity>
          </View>

          {/* Close Button */}
          <TouchableOpacity onPress={onClose} style={styles.calCloseButton}>
            <Text style={styles.calCloseButtonText}>Cancel</Text>
          </TouchableOpacity>
        </MotiView>
      </View>
    </Modal>
  );
};

export default CustomCalendarModal;
