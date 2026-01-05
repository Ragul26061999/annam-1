'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  Search, 
  Receipt, 
  DollarSign, 
  ArrowLeft,
  Calendar,
  CreditCard,
  TrendingUp,
  IndianRupee,
  CheckCircle,
  Eye,
  Download,
  X,
  Plus,
  Stethoscope
} from 'lucide-react'
import { supabase } from '@/src/lib/supabase'

interface ServiceBill {
  id: string
  bill_number: string
  patient_name: string
  patient_uhid: string
  service_type: string
  subtotal: number
  discount: number
  tax_amount: number
  total_amount: number
  payment_method: string
  payment_status: string
  amount_paid: number
  balance_due: number
  created_at: string
  encounter_id?: string
  doctor_name?: string
}

interface DashboardStats {
  todayCollection: number
  pendingPayments: number
  monthlyCollection: number
  totalPayments: number
}

interface Payment {
  method: 'cash' | 'card' | 'upi' | 'credit' | 'others'
  amount: number
  reference?: string
}

export default function OutpatientBillingPage() {
  const [bills, setBills] = useState<ServiceBill[]>([])
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedBill, setSelectedBill] = useState<ServiceBill | null>(null)
  const [payments, setPayments] = useState<Payment[]>([{ method: 'cash', amount: 0, reference: '' }])
  const [processingPayment, setProcessingPayment] = useState(false)
  const embedded = false
  const [showViewModal, setShowViewModal] = useState(false)
  const [viewItems, setViewItems] = useState<any[]>([])
  const [viewLoading, setViewLoading] = useState(false)
  const [paymentHistory, setPaymentHistory] = useState<any[]>([])

  useEffect(() => {
    loadBillingData()
  }, [])

  const loadBillingData = async () => {
    try {
      setLoading(true)
      
      // Fetch outpatient bills
      const { data: billsData, error: billsError } = await supabase
        .from('service_bills')
        .select(`
          id,
          bill_number,
          service_type,
          patient_id,
          doctor_id,
          encounter_id,
          subtotal,
          discount,
          tax_amount,
          total_amount,
          payment_method,
          payment_status,
          amount_paid,
          balance_due,
          created_at,
          patients!inner(name, patient_id),
          users(name)
        `)
        .eq('service_type', 'outpatient')
        .order('created_at', { ascending: false })

      if (billsError) throw billsError

      // Map bills data
      const mappedBills = (billsData || []).map((bill: any) => ({
        id: bill.id,
        bill_number: bill.bill_number || `OP-${bill.id.slice(-8)}`,
        patient_name: bill.patients?.name || 'Unknown',
        patient_uhid: bill.patients?.patient_id || 'Unknown',
        service_type: bill.service_type,
        subtotal: bill.subtotal || 0,
        discount: bill.discount || 0,
        tax_amount: bill.tax_amount || 0,
        total_amount: bill.total_amount || 0,
        payment_method: bill.payment_method || 'cash',
        payment_status: bill.payment_status || 'pending',
        amount_paid: bill.amount_paid || 0,
        balance_due: bill.balance_due || 0,
        created_at: bill.created_at,
        encounter_id: bill.encounter_id,
        doctor_name: bill.users?.name || 'N/A'
      }))
      
      setBills(mappedBills)
      
      // Calculate KPI stats
      const today = new Date()
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
      
      const todayCollection = mappedBills
        .filter(bill => new Date(bill.created_at) >= startOfToday)
        .reduce((sum, bill) => sum + bill.amount_paid, 0)
      
      const monthlyCollection = mappedBills
        .filter(bill => new Date(bill.created_at) >= startOfMonth)
        .reduce((sum, bill) => sum + bill.amount_paid, 0)
      
      const pendingPayments = mappedBills
        .filter(bill => bill.payment_status === 'pending' || bill.payment_status === 'partial')
        .reduce((sum, bill) => sum + bill.balance_due, 0)
      
      const totalPayments = mappedBills
        .filter(bill => bill.payment_status === 'paid')
        .reduce((sum, bill) => sum + bill.total_amount, 0)
      
      setDashboardStats({
        todayCollection,
        pendingPayments,
        monthlyCollection,
        totalPayments
      })
    } catch (err) {
      setError('Failed to load billing data')
      console.error('Error loading billing data:', err)
    } finally {
      setLoading(false)
    }
  }

  const openPaymentModal = (bill: ServiceBill) => {
    setSelectedBill(bill)
    // Pre-fill with remaining balance
    setPayments([{ method: 'cash', amount: bill.balance_due, reference: '' }])
    setShowPaymentModal(true)
  }

  const handleRecordPayment = async () => {
    if (!selectedBill) return

    const totalPaymentAmount = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    
    if (totalPaymentAmount <= 0) {
      alert('Please enter a valid payment amount')
      return
    }

    if (totalPaymentAmount > selectedBill.balance_due) {
      alert(`Payment amount (₹${totalPaymentAmount}) exceeds balance due (₹${selectedBill.balance_due})`)
      return
    }

    try {
      setProcessingPayment(true)

      // Record each payment
      for (const payment of payments) {
        if (!payment.amount || payment.amount <= 0) continue

        const { error: paymentError } = await supabase
          .from('service_payment_history')
          .insert({
            bill_id: selectedBill.id,
            amount_paid: payment.amount,
            payment_method: payment.method,
            transaction_id: payment.reference || null
          })

        if (paymentError) throw paymentError
      }

      // The database trigger will automatically update the bill's amount_paid, balance_due, and payment_status
      
      await loadBillingData()
      setShowPaymentModal(false)
      setSelectedBill(null)
      setPayments([{ method: 'cash', amount: 0, reference: '' }])
      alert('Payment recorded successfully!')
    } catch (err: any) {
      setError('Failed to record payment: ' + (err?.message || 'Unknown error'))
      console.error('Error recording payment:', err)
    } finally {
      setProcessingPayment(false)
    }
  }

  const openViewBill = async (bill: ServiceBill) => {
    setSelectedBill(bill)
    setShowViewModal(true)
    setViewLoading(true)
    
    try {
      // Fetch bill items
      const { data: itemsData, error: itemsError } = await supabase
        .from('service_bill_items')
        .select('*')
        .eq('bill_id', bill.id)
      if (itemsError) throw itemsError
      setViewItems(itemsData || [])

      // Fetch payment history
      const { data: paymentData, error: paymentError } = await supabase
        .from('service_payment_history')
        .select('*')
        .eq('bill_id', bill.id)
        .order('payment_date', { ascending: true })

      if (paymentError) {
        console.warn('Failed to load payment history:', paymentError)
        setPaymentHistory([])
      } else {
        setPaymentHistory(paymentData || [])
      }
    } catch (e) {
      console.error('Failed to load bill data', e)
      setViewItems([])
      setPaymentHistory([])
    } finally {
      setViewLoading(false)
    }
  }

  const printBill = () => {
    if (!selectedBill) return
    
    const paymentDetailsHtml = paymentHistory.length > 0 ? `
      <div style="margin: 16px 0; padding: 12px; background: #f9fafb; border-radius: 6px;">
        <h4 style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600;">Payment History</h4>
        ${paymentHistory.map(payment => `
          <div style="display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px;">
            <div>
              <span style="font-weight: 500;">${payment.payment_method.toUpperCase()}</span>
              ${payment.transaction_id ? `<span style="color: #6b7280;"> (${payment.transaction_id})</span>` : ''}
              <span style="color: #6b7280;"> - ${new Date(payment.payment_date).toLocaleDateString()}</span>
            </div>
            <span style="font-weight: 600; color: #059669;">₹${Number(payment.amount_paid || 0).toFixed(2)}</span>
          </div>
        `).join('')}
        <div style="display: flex; justify-content: space-between; padding: 8px 0; margin-top: 4px; border-top: 1px solid #e5e7eb; font-weight: 600;">
          <span>Total Paid</span>
          <span style="color: #2563eb;">₹${selectedBill.amount_paid.toFixed(2)}</span>
        </div>
        ${selectedBill.balance_due > 0 ? `
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-top: 1px solid #e5e7eb; font-weight: 600; color: #dc2626;">
            <span>Balance Due</span>
            <span>₹${selectedBill.balance_due.toFixed(2)}</span>
          </div>
        ` : ''}
      </div>
    ` : ''

    const itemsHtml = viewItems.map((it: any, idx: number) => `
      <tr style="border-bottom:1px solid #e5e7eb">
        <td style="padding:6px">${idx + 1}</td>
        <td style="padding:6px">${it.description || ''}</td>
        <td style="padding:6px;text-align:center">${it.quantity}</td>
        <td style="padding:6px;text-align:right">₹${Number(it.unit_price || 0).toFixed(2)}</td>
        <td style="padding:6px;text-align:right">₹${Number(it.total_amount || 0).toFixed(2)}</td>
      </tr>
    `).join('')
    
    const w = window.open('', 'printwin')
    if (!w) return
    w.document.write(`
      <html>
        <head>
          <title>Bill ${selectedBill.bill_number}</title>
          <style>
            @page{margin:10mm}
            body{font-family:Arial,sans-serif;color:#111827}
            table{border-collapse:collapse;width:100%}
            .invoice-header{text-align:center;margin-bottom:20px}
            .bill-info{margin-bottom:20px}
            th{background:#f3f4f6;padding:8px;text-align:left;border:1px solid #e5e7eb}
            td{padding:8px;border:1px solid #e5e7eb}
            .totals{margin-top:20px;text-align:right}
          </style>
        </head>
        <body>
          <div class="invoice-header">
            <h2>ANNAM HOSPITAL</h2>
            <p>Outpatient Department</p>
            <h3>INVOICE</h3>
          </div>

          <div class="bill-info">
            <p><strong>Bill No:</strong> ${selectedBill.bill_number}</p>
            <p><strong>Patient:</strong> ${selectedBill.patient_name} (${selectedBill.patient_uhid})</p>
            <p><strong>Doctor:</strong> ${selectedBill.doctor_name}</p>
            <p><strong>Date:</strong> ${new Date(selectedBill.created_at).toLocaleString()}</p>
            <p><strong>Status:</strong> ${selectedBill.payment_status.toUpperCase()}</p>
          </div>

          ${paymentDetailsHtml}

          <table>
            <thead>
              <tr>
                <th>S.No</th>
                <th>Description</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>

          <div class="totals">
            <p><strong>Subtotal:</strong> ₹${selectedBill.subtotal.toFixed(2)}</p>
            ${selectedBill.discount > 0 ? `<p><strong>Discount:</strong> -₹${selectedBill.discount.toFixed(2)}</p>` : ''}
            <p><strong>Tax:</strong> ₹${selectedBill.tax_amount.toFixed(2)}</p>
            <p><strong>Total Amount:</strong> ₹${selectedBill.total_amount.toFixed(2)}</p>
            <p style="color:#059669"><strong>Amount Paid:</strong> ₹${selectedBill.amount_paid.toFixed(2)}</p>
            ${selectedBill.balance_due > 0 ? `<p style="color:#dc2626"><strong>Balance Due:</strong> ₹${selectedBill.balance_due.toFixed(2)}</p>` : ''}
          </div>

          <script>window.onload=() => {window.print(); setTimeout(()=>window.close(), 300);}</script>
        </body>
      </html>
    `)
    w.document.close()
  }

  const filteredBills = bills.filter(bill => {
    const matchesSearch = (bill.patient_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (bill.patient_uhid || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (bill.bill_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (bill.doctor_name || '').toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === 'all' || bill.payment_status === statusFilter
    const matchesPayment = paymentFilter === 'all' || bill.payment_method === paymentFilter
    
    return matchesSearch && matchesStatus && matchesPayment
  })

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return 'bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium'
      case 'partial':
        return 'bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium'
      case 'pending':
        return 'bg-orange-100 text-orange-800 px-2 py-1 rounded-full text-xs font-medium'
      default:
        return 'bg-gray-100 text-gray-800 px-2 py-1 rounded-full text-xs font-medium'
    }
  }

  const getPaymentMethodIcon = (method: string) => {
    switch (method.toLowerCase()) {
      case 'cash':
        return <IndianRupee className="w-4 h-4 text-green-600" />
      case 'card':
        return <CreditCard className="w-4 h-4 text-blue-600" />
      case 'upi':
        return <Receipt className="w-4 h-4 text-purple-600" />
      case 'split':
        return <Receipt className="w-4 h-4 text-indigo-600" />
      case 'credit':
        return <DollarSign className="w-4 h-4 text-orange-600" />
      default:
        return <Receipt className="w-4 h-4 text-gray-600" />
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading billing data...</div>
      </div>
    )
  }

  return (
    <div className={embedded ? "space-y-6" : "container mx-auto p-6 space-y-6"}>
      {/* Header */}
      {!embedded && (
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link href="/outpatient">
              <button className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50">
                <ArrowLeft className="w-4 h-4" />
              </button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Outpatient Billing</h1>
              <p className="text-gray-600 mt-1">Manage outpatient consultation bills and payments</p>
            </div>
          </div>
          <Link href="/outpatient/billing/create">
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              <Plus className="w-4 h-4" />
              New Bill
            </button>
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      {dashboardStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Today's Collection</p>
                <p className="text-2xl font-bold text-green-600">₹{dashboardStats.todayCollection.toLocaleString()}</p>
              </div>
              <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Monthly Collection</p>
                <p className="text-2xl font-bold text-blue-600">₹{dashboardStats.monthlyCollection.toLocaleString()}</p>
              </div>
              <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Payments</p>
                <p className="text-2xl font-bold text-orange-600">₹{dashboardStats.pendingPayments.toLocaleString()}</p>
              </div>
              <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Payments</p>
                <p className="text-2xl font-bold text-purple-600">₹{dashboardStats.totalPayments.toLocaleString()}</p>
              </div>
              <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Receipt className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search bills, patients, or doctors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="pending">Pending</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Payment Methods</option>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="upi">UPI</option>
            <option value="split">Split</option>
            <option value="credit">Credit</option>
          </select>

          <div className="text-sm text-gray-600 flex items-center">
            Showing {filteredBills.length} of {bills.length} bills
          </div>
        </div>
      </div>

      {/* Bills Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bill #</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Doctor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Balance</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredBills.map((bill) => (
                <tr key={bill.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {bill.bill_number}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>
                      <div className="font-medium">{bill.patient_name}</div>
                      <div className="text-xs text-gray-500">{bill.patient_uhid}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {bill.doctor_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    ₹{bill.total_amount.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                    ₹{bill.amount_paid.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-orange-600">
                    ₹{bill.balance_due.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={getStatusBadge(bill.payment_status)}>
                      {bill.payment_status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(bill.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex gap-2">
                      <button 
                        className="text-blue-600 hover:text-blue-800" 
                        onClick={() => openViewBill(bill)} 
                        title="View Bill"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button 
                        className="text-green-600 hover:text-green-800" 
                        onClick={async () => { await openViewBill(bill); setTimeout(() => printBill(), 150); }} 
                        title="Print"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      {bill.balance_due > 0 && (
                        <button 
                          onClick={() => openPaymentModal(bill)}
                          className="text-purple-600 hover:text-purple-800"
                          title="Record Payment"
                        >
                          <DollarSign className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredBills.length === 0 && (
          <div className="text-center py-12">
            <Stethoscope className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No bills found</h3>
            <p className="text-gray-500">Try adjusting your search or filter criteria.</p>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Bill View Modal - Same as Inpatient */}
      {showViewModal && selectedBill && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowViewModal(false)}>
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Bill {selectedBill.bill_number}</h3>
              <button className="text-gray-400 hover:text-gray-600" onClick={() => setShowViewModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm text-gray-700 mb-4 grid grid-cols-2 gap-2">
              <div><span className="font-medium">Patient:</span> {selectedBill.patient_name}</div>
              <div><span className="font-medium">UHID:</span> {selectedBill.patient_uhid}</div>
              <div><span className="font-medium">Doctor:</span> {selectedBill.doctor_name}</div>
              <div><span className="font-medium">Date:</span> {new Date(selectedBill.created_at).toLocaleString()}</div>
              <div className="col-span-2"><span className="font-medium">Status:</span> <span className={getStatusBadge(selectedBill.payment_status)}>{selectedBill.payment_status}</span></div>
            </div>

            {/* Payment History */}
            {paymentHistory.length > 0 && (
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-900 mb-2">Payment History</h4>
                <div className="space-y-2">
                  {paymentHistory.map((payment, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-gray-50 rounded p-2 text-sm">
                      <div className="flex items-center gap-2">
                        {getPaymentMethodIcon(payment.payment_method)}
                        <span className="capitalize">{payment.payment_method}</span>
                        {payment.transaction_id && (
                          <span className="text-gray-500">({payment.transaction_id})</span>
                        )}
                        <span className="text-gray-500 text-xs">{new Date(payment.payment_date).toLocaleDateString()}</span>
                      </div>
                      <span className="font-medium text-green-600">₹{Number(payment.amount_paid || 0).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-blue-50 rounded p-2 text-sm font-medium">
                    <span>Total Paid</span>
                    <span className="text-blue-600">₹{selectedBill.amount_paid.toFixed(2)}</span>
                  </div>
                  {selectedBill.balance_due > 0 && (
                    <div className="flex items-center justify-between bg-red-50 rounded p-2 text-sm font-medium">
                      <span>Balance Due</span>
                      <span className="text-red-600">₹{selectedBill.balance_due.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="border rounded-md overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-3 py-2 border-b">Item</th>
                    <th className="px-3 py-2 border-b">Qty</th>
                    <th className="text-right px-3 py-2 border-b">Rate</th>
                    <th className="text-right px-3 py-2 border-b">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {viewLoading ? (
                    <tr><td className="px-3 py-3 text-center" colSpan={4}>Loading items...</td></tr>
                  ) : viewItems.length === 0 ? (
                    <tr><td className="px-3 py-3 text-center" colSpan={4}>No items</td></tr>
                  ) : (
                    viewItems.map((it: any, i: number) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="px-3 py-2">{it.description}</td>
                        <td className="px-3 py-2 text-center">{it.quantity}</td>
                        <td className="px-3 py-2 text-right">₹{Number(it.unit_price || 0).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right">₹{Number(it.total_amount || 0).toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span>₹{selectedBill.subtotal.toFixed(2)}</span>
              </div>
              {selectedBill.discount > 0 && (
                <div className="flex justify-between text-sm">
                  <span>Discount:</span>
                  <span className="text-red-600">-₹{selectedBill.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span>Tax:</span>
                <span>₹{selectedBill.tax_amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-semibold text-lg border-t pt-2">
                <span>Total:</span>
                <span>₹{selectedBill.total_amount.toFixed(2)}</span>
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              <button onClick={printBill} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Print</button>
              <button onClick={() => setShowViewModal(false)} className="px-4 py-2 border rounded-lg">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal - Same as Inpatient */}
      {showPaymentModal && selectedBill && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Record Payment</h3>
              <button onClick={() => setShowPaymentModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4 p-4 bg-blue-50 rounded-lg">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Bill Number:</span>
                  <span className="font-medium ml-2">{selectedBill.bill_number}</span>
                </div>
                <div>
                  <span className="text-gray-600">Patient:</span>
                  <span className="font-medium ml-2">{selectedBill.patient_name}</span>
                </div>
                <div>
                  <span className="text-gray-600">Total Amount:</span>
                  <span className="font-medium ml-2">₹{selectedBill.total_amount.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-gray-600">Amount Paid:</span>
                  <span className="font-medium ml-2 text-green-600">₹{selectedBill.amount_paid.toFixed(2)}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-600">Balance Due:</span>
                  <span className="font-bold ml-2 text-orange-600 text-lg">₹{selectedBill.balance_due.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-medium">Payment Methods</h4>
                {payments.length < 3 && (
                  <button
                    onClick={() => setPayments([...payments, { method: 'cash', amount: 0, reference: '' }])}
                    className="flex items-center gap-2 px-3 py-1 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4" />
                    Add Payment
                  </button>
                )}
              </div>

              {payments.map((p, idx) => (
                <div key={idx} className="border rounded-lg p-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">Method</label>
                      <select
                        value={p.method}
                        onChange={(e) => {
                          const updated = [...payments]
                          updated[idx].method = e.target.value as any
                          setPayments(updated)
                        }}
                        className="w-full px-3 py-2 border rounded-lg"
                      >
                        <option value="cash">Cash</option>
                        <option value="card">Card</option>
                        <option value="upi">UPI</option>
                        <option value="credit">Credit</option>
                        <option value="others">Others</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Amount</label>
                      <input
                        type="number"
                        step="0.01"
                        value={p.amount}
                        onChange={(e) => {
                          const updated = [...payments]
                          updated[idx].amount = parseFloat(e.target.value) || 0
                          setPayments(updated)
                        }}
                        className="w-full px-3 py-2 border rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Reference</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={p.reference || ''}
                          onChange={(e) => {
                            const updated = [...payments]
                            updated[idx].reference = e.target.value
                            setPayments(updated)
                          }}
                          className="flex-1 px-3 py-2 border rounded-lg"
                          placeholder="Optional"
                        />
                        {payments.length > 1 && (
                          <button
                            onClick={() => setPayments(payments.filter((_, i) => i !== idx))}
                            className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                <span className="font-medium">Total Payment Amount:</span>
                <span className="text-xl font-bold text-green-600">
                  ₹{payments.reduce((s, p) => s + (Number(p.amount) || 0), 0).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={handleRecordPayment}
                disabled={processingPayment}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {processingPayment ? 'Processing...' : 'Record Payment'}
              </button>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
