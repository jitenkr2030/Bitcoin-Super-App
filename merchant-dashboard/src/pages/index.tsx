import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import { 
  BanknotesIcon, 
  ShoppingBagIcon, 
  UsersIcon, 
  ChartBarIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  QrCodeIcon,
} from '@heroicons/react/24/outline';
import { useMerchantStore } from '../store';
import { merchantApi } from '../services/api';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

interface StatCard {
  name: string;
  value: string;
  change: string;
  changeType: 'increase' | 'decrease';
  icon: React.ComponentType<any>;
}

export default function Dashboard() {
  const { 
    dashboardStats, 
    setDashboardStats, 
    paymentRequests,
    transactions,
    isLoading,
    setLoading,
  } = useMerchantStore();

  const [stats, setStats] = useState<StatCard[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [statsData, recentPayments] = await Promise.all([
        merchantApi.getDashboardStats(),
        merchantApi.getPaymentRequests(),
      ]);

      setDashboardStats(statsData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number, currency: string = 'BTC') => {
    return currency === 'USD' 
      ? `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : `${amount.toFixed(8)} BTC`;
  };

  const formatPercentage = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
  };

  // Prepare chart data
  const revenueChartData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Revenue',
        data: [1200, 1900, 3000, 5000, 2000, 3000, 4500],
        borderColor: '#F7931A',
        backgroundColor: '#F7931A20',
        tension: 0.4,
      },
    ],
  };

  const paymentMethodData = {
    labels: ['Bitcoin', 'Lightning'],
    datasets: [
      {
        data: [70, 30],
        backgroundColor: ['#F7931A', '#FFA500'],
        borderWidth: 0,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function(value: any) {
            return '$' + value.toLocaleString();
          },
        },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom' as const,
      },
    },
  };

  useEffect(() => {
    if (dashboardStats) {
      setStats([
        {
          name: 'Today\'s Revenue',
          value: formatCurrency(dashboardStats.todayRevenue, dashboardStats.currency),
          change: '+12.5%',
          changeType: 'increase',
          icon: BanknotesIcon,
        },
        {
          name: 'Transactions',
          value: dashboardStats.todayTransactions.toString(),
          change: '+8.2%',
          changeType: 'increase',
          icon: QrCodeIcon,
        },
        {
          name: 'Pending Payments',
          value: dashboardStats.pendingPayments.toString(),
          change: '-2.4%',
          changeType: 'decrease',
          icon: ShoppingBagIcon,
        },
        {
          name: 'Avg. Transaction',
          value: formatCurrency(dashboardStats.averageTransactionValue, dashboardStats.currency),
          change: '+5.1%',
          changeType: 'increase',
          icon: ChartBarIcon,
        },
      ]);
    }
  }, [dashboardStats]);

  if (isLoading) {
    return (
      <DashboardLayout activeTab="dashboard">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-bitcoin-500"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout activeTab="dashboard">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Welcome back! Here's what's happening with your business.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => (
            <div key={stat.name} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className="p-3 bg-bitcoin-50 rounded-lg">
                  <stat.icon className="h-6 w-6 text-bitcoin-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center">
                {stat.changeType === 'increase' ? (
                  <ArrowUpIcon className="h-4 w-4 text-green-500" />
                ) : (
                  <ArrowDownIcon className="h-4 w-4 text-red-500" />
                )}
                <span className={`text-sm font-medium ml-1 ${
                  stat.changeType === 'increase' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {stat.change}
                </span>
                <span className="text-sm text-gray-500 ml-1">from yesterday</span>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Chart */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend</h3>
            <Line data={revenueChartData} options={chartOptions} />
          </div>

          {/* Payment Methods */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Methods</h3>
            <div className="h-64 flex items-center justify-center">
              <Doughnut data={paymentMethodData} options={doughnutOptions} />
            </div>
          </div>
        </div>

        {/* Recent Activity and Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Transactions */}
          <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Transactions</h3>
            <div className="space-y-4">
              {paymentRequests.slice(0, 5).map((payment) => (
                <div key={payment.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                  <div className="flex items-center space-x-3">
                    <div className={`w-2 h-2 rounded-full ${
                      payment.status === 'paid' ? 'bg-green-500' :
                      payment.status === 'pending' ? 'bg-yellow-500' : 'bg-red-500'
                    }`} />
                    <div>
                      <p className="font-medium text-gray-900">{payment.description}</p>
                      <p className="text-sm text-gray-600">
                        {new Date(payment.createdAt).toLocaleDateString()} • {payment.currency}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(payment.amount, payment.currency)}</p>
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                      payment.status === 'paid' ? 'bg-green-100 text-green-800' :
                      payment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {payment.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button className="w-full bg-bitcoin-500 text-white py-3 px-4 rounded-lg font-medium hover:bg-bitcoin-600 transition-colors">
                <QrCodeIcon className="h-5 w-5 inline mr-2" />
                New Payment
              </button>
              <button className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors">
                <ShoppingBagIcon className="h-5 w-5 inline mr-2" />
                Add Product
              </button>
              <button className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors">
                <UsersIcon className="h-5 w-5 inline mr-2" />
                Manage Staff
              </button>
              <button className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors">
                <ChartBarIcon className="h-5 w-5 inline mr-2" />
                View Reports
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}