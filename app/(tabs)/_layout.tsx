import React, { useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Pressable, ScrollView } from 'react-native';
import { LayoutDashboard, ShoppingCart, Map, BarChart3, Receipt, Menu, CreditCard, Banknote, X, ChevronRight, PackageX, Store, ReceiptText, Landmark, Target, TrendingUp } from 'lucide-react-native';
import { MotiView } from 'moti';
import { theme } from '../../src/theme';

interface SidebarDrawerProps {
  onClose: () => void;
}

function SidebarDrawer({ onClose }: SidebarDrawerProps) {
  const router = useRouter();
  const screenWidth = Dimensions.get('window').width;
  const drawerWidth = screenWidth * 0.78; // 78% of screen width

  const menuItems = [
    {
      title: 'Dashboard',
      icon: LayoutDashboard,
      route: '/(tabs)',
      description: 'Sales and AI prediction forecast'
    },
    {
      title: 'Target',
      icon: Target,
      route: '/target',
      description: 'Monthly target and route day plan'
    },
    {
      title: 'Demand Forecast',
      icon: TrendingUp,
      route: '/demand-forecast',
      description: 'Product demand of the planned routes'
    },
    {
      title: 'Credit Management',
      icon: CreditCard,
      route: '/credit-management',
      description: 'Manage credits and cheques'
    },
    {
      title: 'Cash Management',
      icon: Banknote,
      route: '/cash-management',
      description: 'Track income, expenses, and purchases'
    },
    {
      title: 'Slow Stock Clearance',
      icon: PackageX,
      route: '/slow-stock',
      description: 'Overstock and dead items'
    },
    {
      title: 'Shop Recovery',
      icon: Store,
      route: '/shop-recovery',
      description: 'Shops with no recent bill'
    },
    {
      title: 'Small Bills',
      icon: ReceiptText,
      route: '/small-bills',
      description: 'Bill size and falling bill values'
    },
    {
      title: 'Net Worth',
      icon: Landmark,
      route: '/net-worth',
      description: 'Monthly snapshots and trend'
    }
  ];

  const handleNavigate = (route: string) => {
    onClose();
    setTimeout(() => {
      if (route === '/(tabs)') {
        router.replace('/(tabs)');
      } else {
        router.push(route as any);
      }
    }, 150);
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Backdrop */}
      <MotiView
        from={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ type: 'timing', duration: 200 }}
        style={[styles.backdrop, { backgroundColor: '#000' }]}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} />
      </MotiView>

      {/* Sidebar Panel */}
      <MotiView
        from={{ translateX: -drawerWidth }}
        animate={{ translateX: 0 }}
        transition={{ type: 'timing', duration: 250 }}
        style={[styles.drawerContainer, { width: drawerWidth }]}
      >
        {/* Header */}
        <View style={styles.drawerHeader}>
          <View>
            <Text style={styles.brandTitle}>NM Stationaries</Text>
            <Text style={styles.brandSubtitle}>Sales & Ledger Hub</Text>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <X color="#ffffff" size={20} />
          </TouchableOpacity>
        </View>

        {/* Menu Items */}
        <ScrollView style={styles.menuContainer}>
          {menuItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity
                key={idx}
                style={styles.menuItem}
                onPress={() => handleNavigate(item.route)}
                activeOpacity={0.7}
              >
                <View style={styles.menuItemIconBg}>
                  <Icon color={theme.colors.blue} size={22} />
                </View>
                <View style={styles.menuItemTextContainer}>
                  <Text style={styles.menuItemTitle}>{item.title}</Text>
                  <Text style={styles.menuItemDesc}>{item.description}</Text>
                </View>
                <ChevronRight color={theme.colors.border} size={18} />
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Footer */}
        <View style={styles.drawerFooter}>
          <Text style={styles.footerText}>v1.2.0 (Stable)</Text>
          <Text style={styles.footerSubText}>Connected to Supabase Production</Text>
        </View>
      </MotiView>
    </View>
  );
}

export default function TabLayout() {
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: true,
          headerStyle: { backgroundColor: theme.colors.brand },
          headerTitleStyle: { fontFamily: 'Inter_600SemiBold', color: '#ffffff' },
          sceneStyle: { backgroundColor: theme.colors.background },
          headerShadowVisible: false,
          headerLeft: () => (
            // The touch area is the padding: hitSlop is clipped by the header on Android
            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => setIsSidebarOpen(true)}
              activeOpacity={0.5}
              accessibilityRole="button"
              accessibilityLabel="Open menu"
            >
              <Menu color="#ffffff" size={24} />
            </TouchableOpacity>
          ),
          tabBarStyle: {
            backgroundColor: theme.colors.card,
            borderTopColor: theme.colors.border,
            height: 64,
            paddingBottom: 10,
            paddingTop: 8,
          },
          tabBarActiveTintColor: theme.colors.blue,
          tabBarInactiveTintColor: theme.colors.textSecondary,
          tabBarLabelStyle: {
            fontFamily: 'Inter_500Medium',
            fontSize: 11,
            marginTop: 4,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ color, size }) => (
              <LayoutDashboard color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="reorder"
          options={{
            title: 'Reorder',
            tabBarIcon: ({ color, size }) => (
              <ShoppingCart color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="ordervalue"
          options={{
            title: 'Order Value',
            tabBarIcon: ({ color, size }) => (
              <Receipt color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="routes"
          options={{
            title: 'Routes',
            tabBarIcon: ({ color, size }) => (
              <Map color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="reports"
          options={{
            title: 'Reports',
            tabBarIcon: ({ color, size }) => (
              <BarChart3 color={color} size={size} />
            ),
          }}
        />
      </Tabs>

      {isSidebarOpen && (
        <SidebarDrawer onClose={() => setIsSidebarOpen(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  menuButton: {
    width: 56,
    height: 48,
    marginLeft: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  drawerContainer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: theme.colors.card,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 16,
    paddingBottom: 24,
    display: 'flex',
    flexDirection: 'column',
    zIndex: 1000,
  },
  drawerHeader: {
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 24,
    backgroundColor: theme.colors.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: '#ffffff',
  },
  brandSubtitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: theme.colors.brandSub,
    marginTop: 2,
  },
  closeButton: {
    padding: 8,
    borderRadius: theme.radius.full,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  menuContainer: {
    flex: 1,
    paddingTop: 24,
    paddingHorizontal: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: theme.radius.md,
    marginBottom: 8,
    backgroundColor: theme.colors.card,
  },
  menuItemIconBg: {
    width: 42,
    height: 42,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.blueBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  menuItemTextContainer: {
    flex: 1,
  },
  menuItemTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: theme.colors.text,
  },
  menuItemDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  drawerFooter: {
    paddingHorizontal: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  footerText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: theme.colors.text,
  },
  footerSubText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
});
