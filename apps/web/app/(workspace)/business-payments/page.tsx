
"use client";

import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "@/lib/api";
import { motion } from "motion/react";
import {
  Wallet,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  Receipt,
  X,
  Eye,
  ShieldCheck,
  RefreshCw,
  Smartphone,
  QrCode,
  CreditCard,
  ArrowRight,
  ChevronRight,
  Info,
  Plus,
  Pencil,
  Trash2,
  Building2,
  IndianRupee,
} from "lucide-react";

type PaymentStatus = "Paid" | "Pending" | "Overdue";

type Payment = {
  id: string;
  documentId?: number;
  title: string;
  reference: string;
  category: string;
  amount: number;
  dueDate: string;
  paidDate?: string;
  method: string;
  status: PaymentStatus;
};

type ApiPayment = {
  id: number;
  document_id: number;
  title: string;
  description: string | null;
  amount: number;
  due_date: string;
  status: string;
};

type ApiDocument = {
  id: number;
  name: string;
};

type ApiRecipient = {
  id: number;
  recipient_type: string;
  name: string;
  upi_id: string | null;
  is_active: boolean;
};

type ApiUpiResult = {
  transaction_id?: number;
  payment_id?: number;
  upi_uri?: string;
  transaction_reference?: string;
  status?: string;
};

type ApiTransaction = {
  transaction_id: number;
  payment_id: number;
  transaction_reference: string;
  payment_method: string;
  selected_upi_app: string | null;
  amount: number;
  currency: string;
  status: string;
};

type ApiVerificationHistory = {
  verification_id: number;
  verification_method: string;
  status: string;
  provider_reference: string | null;
  verified_at: string | null;
  remarks: string | null;
};

type ApiVerificationResult = {
  transaction_id: number;
  transaction_status: string;
  total_verifications: number;
  verifications: ApiVerificationHistory[];
};

type PaymentMethod =
  | "PhonePe"
  | "Google Pay"
  | "Paytm"
  | "Other UPI"
  | "UPI QR Code"
  | "Gateway Checkout";

const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const dateLabel = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const statusStyles: Record<PaymentStatus, string> = {
  Paid: "bg-[#DCFCE7] text-[#166534]",
  Pending: "bg-[#FEF3C7] text-[#92400E]",
  Overdue: "bg-[#FEE2E2] text-[#991B1B]",
};

const paymentMethods: {
  name: PaymentMethod;
  description: string;
  icon: typeof Smartphone;
  category: "upi" | "other";
}[] = [
  {
    name: "PhonePe",
    description: "Continue using PhonePe",
    icon: Smartphone,
    category: "upi",
  },
  {
    name: "Google Pay",
    description: "Continue using Google Pay",
    icon: Smartphone,
    category: "upi",
  },
  {
    name: "Paytm",
    description: "Continue using Paytm",
    icon: Smartphone,
    category: "upi",
  },
  {
    name: "Other UPI",
    description: "Choose another UPI application",
    icon: Wallet,
    category: "upi",
  },
  {
    name: "UPI QR Code",
    description: "Scan using your mobile phone",
    icon: QrCode,
    category: "other",
  },
  {
    name: "Gateway Checkout",
    description: "Continue through secure checkout",
    icon: CreditCard,
    category: "other",
  },
];

const emptyForm = {
  documentId: "",
  title: "",
  reference: "",
  category: "Vendor",
  amount: "",
  dueDate: "",
};

export default function BusinessPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [documents, setDocuments] = useState<ApiDocument[]>([]);
  const [recipients, setRecipients] = useState<ApiRecipient[]>([]);
  const [selectedRecipientId, setSelectedRecipientId] = useState<number | "">(
    ""
  );
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);
  const [lastTransactionId, setLastTransactionId] = useState<number | null>(null);
  const [lastTransactionPaymentId, setLastTransactionPaymentId] =
  useState<string | null>(null);
  const [transactionDetails, setTransactionDetails] =
  useState<ApiTransaction | null>(null);

const [verificationHistory, setVerificationHistory] =
  useState<ApiVerificationResult | null>(null);

const [isLoadingTransaction, setIsLoadingTransaction] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [selectedPayment, setSelectedPayment] =
    useState<Payment | null>(null);

  const [showPaymentMethods, setShowPaymentMethods] = useState(false);
  const [selectedMethod, setSelectedMethod] =
    useState<PaymentMethod | null>(null);

  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    async function loadPayments() {
      const token = localStorage.getItem("access_token");

      if (!token) {
        setNotice("Please sign in to view your payments.");
        return;
      }

      try {
        const documentData = (await apiRequest(
          "/documents",
          { method: "GET" },
          token
        )) as ApiDocument[];

        setDocuments(documentData);

        const recipientData = (await apiRequest(
          "/payment-recipients",
          { method: "GET" },
          token
        )) as ApiRecipient[];

        setRecipients(recipientData);

        const data = (await apiRequest(
          "/payments",
          { method: "GET" },
          token
        )) as ApiPayment[];

        const mappedPayments: Payment[] = data.map((item) => ({
          id: String(item.id),
          documentId: item.document_id,
          title: item.title,
          reference: item.description || `PAY-${item.id}`,
          category: "Other",
          amount: item.amount,
          dueDate: item.due_date,
          method: "Not selected",
          status:
            item.status.toUpperCase() === "PAID"
              ? "Paid"
              : item.status.toUpperCase() === "OVERDUE"
                ? "Overdue"
                : "Pending",
        }));

        setPayments(mappedPayments);
      } catch (error) {
        setNotice(
          error instanceof Error
            ? error.message
            : "Unable to load payments."
        );
      }
    }

    loadPayments();
  }, []);

  const paidPayments = payments.filter(
    (payment) => payment.status === "Paid"
  );

  const pendingPayments = payments.filter(
    (payment) => payment.status === "Pending"
  );

  const overduePayments = payments.filter(
    (payment) => payment.status === "Overdue"
  );

  const totalPaid = paidPayments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  );

  const totalPending = pendingPayments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  );

  const totalOverdue = overduePayments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  );

  const totalOutstanding = totalPending + totalOverdue;

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const matchesSearch = [
        payment.title,
        payment.reference,
        payment.category,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase().trim());

      const matchesStatus =
        statusFilter === "All" || payment.status === statusFilter;

      const matchesCategory =
        categoryFilter === "All" ||
        payment.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [payments, search, statusFilter, categoryFilter]);

  function resetFilters() {
    setSearch("");
    setStatusFilter("All");
    setCategoryFilter("All");
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(payment: Payment) {
    setEditingId(payment.id);

    setForm({
      documentId: String(payment.documentId ?? ""),
      title: payment.title,
      reference: payment.reference,
      category: payment.category,
      amount: String(payment.amount),
      dueDate: payment.dueDate,
    });

    setSelectedPayment(null);
    setShowForm(true);
  }

  async function savePayment(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const amount = Number(form.amount);
    const documentId = Number(form.documentId);

    if (!Number.isInteger(amount) || amount <= 0) {
      setNotice("Please enter a valid whole-number amount in rupees.");
      return;
    }

    const token = localStorage.getItem("access_token");

    if (!token) {
      setNotice("Please sign in before saving a payment.");
      return;
    }

    if (editingId) {
      try {
        await apiRequest(
          `/payments/${editingId}`,
          {
            method: "PUT",
            body: JSON.stringify({
              amount,
              due_date: form.dueDate,
              description: form.reference.trim() || null,
            }),
          },
          token
        );

        setPayments((current) =>
          current.map((payment) =>
            payment.id === editingId
              ? {
                  ...payment,
                  reference: form.reference.trim() || `PAY-${editingId}`,
                  amount,
                  dueDate: form.dueDate,
                }
              : payment
          )
        );

        setNotice("Payment successfully updated in the database!");
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
      } catch (error) {
        setNotice(
          error instanceof Error
            ? error.message
            : "Unable to update payment. Please try again."
        );
      }

      return;
    }

    if (!documentId) {
      setNotice("Please select a document.");
      return;
    }

    const selectedDocument = documents.find(
      (document) => document.id === documentId
    );

    if (!selectedDocument) {
      setNotice("Selected document was not found.");
      return;
    }

    try {
      const createdPayment = (await apiRequest(
        "/payments",
        {
          method: "POST",
          body: JSON.stringify({
            document_id: documentId,
            amount,
            due_date: form.dueDate,
            description: form.reference.trim() || null,
          }),
        },
        token
      )) as ApiPayment;

      const newPayment: Payment = {
        id: String(createdPayment.id),
        documentId,
        title: selectedDocument.name,
        reference:
          createdPayment.description || `PAY-${createdPayment.id}`,
        category: form.category,
        amount: createdPayment.amount,
        dueDate: createdPayment.due_date,
        method: "Not selected",
        status: "Pending",
      };

      setPayments((current) => [newPayment, ...current]);

      setNotice("Payment successfully saved to the database!");
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Unable to save payment. Please try again."
      );
    }
  }

  async function deletePayment(payment: Payment) {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setNotice("Please sign in before deleting a payment.");
      return;
    }

    try {
      await apiRequest(
        `/payments/${payment.id}`,
        { method: "DELETE" },
        token
      );

      setPayments((current) =>
        current.filter((item) => item.id !== payment.id)
      );

      setSelectedPayment(null);
      setNotice("Payment successfully deleted from the database!");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Unable to delete payment. Please try again."
      );
    }
  }

  function openPaymentMethods(payment: Payment) {
    setSelectedPayment(payment);
    setSelectedMethod(null);
    setSelectedRecipientId("");
    setShowPaymentMethods(true);
    setNotice("");
  }

  function closePaymentMethods() {
    setShowPaymentMethods(false);
    setSelectedMethod(null);
  }


  async function loadTransactionTracking(transactionId: number) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    setNotice("Please sign in again to view transaction details.");
    return;
  }

  try {
    setIsLoadingTransaction(true);

    const [transaction, verification] = await Promise.all([
      apiRequest(
        `/payment-transactions/${transactionId}`,
        { method: "GET" },
        token
      ),
      apiRequest(
        `/payment-transactions/${transactionId}/verifications`,
        { method: "GET" },
        token
      ),
    ]);

    setTransactionDetails(transaction as ApiTransaction);
    setVerificationHistory(verification as ApiVerificationResult);
  } catch (error) {
    setNotice(
      error instanceof Error
        ? error.message
        : "Unable to load transaction tracking."
    );
  } finally {
    setIsLoadingTransaction(false);
  }
}

  // UPDATED: Initiate UPI payment and open the returned UPI link.
  async function continueWithSelectedMethod() {
    if (!selectedMethod || !selectedPayment) return;

    const supportedUpiMethods: PaymentMethod[] = [
      "PhonePe",
      "Google Pay",
      "Paytm",
      "Other UPI",
    ];

    if (!supportedUpiMethods.includes(selectedMethod)) {
      setNotice(`${selectedMethod} integration is not available yet.`);
      return;
    }

    if (!selectedRecipientId) {
      setNotice("Please select a payment recipient.");
      return;
    }

    const token = localStorage.getItem("access_token");

    if (!token) {
      setNotice("Please sign in again.");
      return;
    }

    try {
      setIsInitiatingPayment(true);
      setNotice("");

      const result = (await apiRequest(
        "/payments/direct-upi",
        {
          method: "POST",
          body: JSON.stringify({
            payment_id: Number(selectedPayment.id),
            recipient_id: Number(selectedRecipientId),
            selected_upi_app: selectedMethod,
          }),
        },
        token
      )) as ApiUpiResult;

      if (!result.upi_uri) {
        throw new Error(
          "Payment request created, but the UPI link was not returned."
        );
      }

      const upiUri = result.upi_uri;
      const transactionReference =
        result.transaction_reference ?? "Not available";
      const transactionStatus = result.status ?? "INITIATED";
      if (result.transaction_id) {
  setLastTransactionId(result.transaction_id);
  setLastTransactionPaymentId(selectedPayment.id);
  await loadTransactionTracking(result.transaction_id);
}

      closePaymentMethods();
      setSelectedPayment(null);

      setNotice(
        `UPI payment request created. Reference: ${transactionReference}. Status: ${transactionStatus}. Complete the payment in your UPI app.`
      );

      // This opens the device's registered UPI handler.
      // It does not guarantee that a particular UPI app opens.
      window.location.assign(upiUri);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Unable to initiate UPI payment. Please try again."
      );
    } finally {
      setIsInitiatingPayment(false);
    }
  }

  return (
    <div className="space-y-7 pb-10">
      {/* HEADER */}
      <section className="relative overflow-hidden rounded-3xl bg-[#142B4A] p-7 text-white md:p-9">
        <div className="pointer-events-none absolute -right-12 -top-16 h-60 w-60 rounded-full bg-[#2563EB]/30 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-[#93C5FD]">
              <Building2 size={17} />
              FINANCIAL MANAGEMENT
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight">
              Business Payments
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#DBEAFE]">
              Manage business expenses, vendor bills, taxes and
              payment responsibilities. Organize your records
              and choose your preferred payment method.
            </p>
          </div>

          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#2563EB]">
            <Wallet size={32} className="text-white" />
          </div>
        </div>
      </section>

      {/* PAYMENT INTEGRATION NOTICE */}
      <div className="flex items-start gap-3 rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] p-4 dark:border-[#263D60] dark:bg-[#142B4A]">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-[#2563EB]" />

        <p className="text-sm leading-6 text-[#142B4A] dark:text-[#DBEAFE]">
          <strong>Database connected:</strong> Payment records are
          securely loaded, added, edited and deleted through the
          Duego backend. Direct UPI payment requests can now be
          initiated. QR generation, gateway checkout and automatic
          transaction verification are still upcoming features.
        </p>
      </div>

      {/* NOTIFICATION */}
      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] p-3 text-sm text-[#142B4A] dark:border-[#263D60] dark:bg-[#142B4A] dark:text-white">
          <span>{notice}</span>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
            className="rounded-lg p-1 text-[#142B4A] hover:bg-[#DBEAFE] dark:text-white dark:hover:bg-[#203D65]"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* PAYMENT OVERVIEW */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#142B4A] dark:text-white">
            Payment Overview
          </h2>

          <p className="mt-1 text-sm text-[#58708F] dark:text-[#A9BEDA]">
            Summary of your business payment responsibilities.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total Paid",
              value: money(totalPaid),
              count: `${paidPayments.length} transactions`,
              icon: CheckCircle2,
              color: "bg-[#DCFCE7] text-[#166534]",
            },
            {
              label: "Pending Payments",
              value: money(totalPending),
              count: `${pendingPayments.length} transactions`,
              icon: Clock3,
              color: "bg-[#FEF3C7] text-[#92400E]",
            },
            {
              label: "Overdue Payments",
              value: money(totalOverdue),
              count: `${overduePayments.length} transactions`,
              icon: AlertTriangle,
              color: "bg-[#FEE2E2] text-[#991B1B]",
            },
            {
              label: "Total Outstanding",
              value: money(totalOutstanding),
              count: `${
                pendingPayments.length + overduePayments.length
              } unpaid records`,
              icon: Wallet,
              color: "bg-[#DBEAFE] text-[#1D4ED8]",
            },
          ].map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.07 }}
                className="rounded-2xl border border-[#D7E6F8] bg-white p-5 dark:border-[#263D60] dark:bg-[#142B4A]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#58708F] dark:text-[#A9BEDA]">
                    {item.label}
                  </span>

                  <span className={`rounded-xl p-2.5 ${item.color}`}>
                    <Icon size={20} />
                  </span>
                </div>

                <p className="mt-4 break-words text-2xl font-bold text-[#142B4A] dark:text-white">
                  {item.value}
                </p>

                <p className="mt-2 text-xs text-[#58708F] dark:text-[#A9BEDA]">
                  {item.count}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* STATUS DISTRIBUTION */}
      <section className="rounded-2xl border border-[#D7E6F8] bg-white p-5 dark:border-[#263D60] dark:bg-[#142B4A]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-[#142B4A] dark:text-white">
              Payment Status Distribution
            </h2>

            <p className="mt-1 text-xs text-[#58708F] dark:text-[#A9BEDA]">
              Current status of business payment records.
            </p>
          </div>

          <span className="text-sm font-semibold text-[#142B4A] dark:text-white">
            {payments.length} records
          </span>
        </div>

        <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-[#DBEAFE]">
          {payments.length > 0 && (
            <>
              <div
                className="bg-[#16A34A]"
                style={{
                  width: `${(paidPayments.length / payments.length) * 100}%`,
                }}
              />

              <div
                className="bg-[#D6A84B]"
                style={{
                  width: `${(pendingPayments.length / payments.length) * 100}%`,
                }}
              />

              <div
                className="bg-[#DC2626]"
                style={{
                  width: `${(overduePayments.length / payments.length) * 100}%`,
                }}
              />
            </>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-5">
          {[
            { label: "Paid", color: "bg-[#16A34A]", count: paidPayments.length },
            { label: "Pending", color: "bg-[#D6A84B]", count: pendingPayments.length },
            { label: "Overdue", color: "bg-[#DC2626]", count: overduePayments.length },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />

              <span className="text-xs text-[#58708F] dark:text-[#A9BEDA]">
                {item.label}: {item.count}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* PAYMENT RECORDS */}
      <section className="overflow-hidden rounded-2xl border border-[#D7E6F8] bg-white dark:border-[#263D60] dark:bg-[#142B4A]">
        <div className="flex flex-col justify-between gap-4 border-b border-[#D7E6F8] p-5 dark:border-[#263D60] lg:flex-row lg:items-center">
          <div>
            <h2 className="font-bold text-[#142B4A] dark:text-white">
              Business Payment Records
            </h2>

            <p className="mt-1 text-xs text-[#58708F] dark:text-[#A9BEDA]">
              {filteredPayments.length} payment(s) displayed
            </p>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#142B4A] px-4 py-3 text-sm font-bold !text-white hover:bg-[#2563EB]"
          >
            <Plus size={17} />
            Add Payment
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-center gap-2 rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-3 dark:border-[#263D60] dark:bg-[#203D65]">
            <Search size={17} className="text-[#2563EB]" />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search payment, reference or category..."
              aria-label="Search business payments"
              className="h-11 min-w-0 flex-1 bg-transparent text-sm text-[#142B4A] outline-none placeholder:text-[#58708F] dark:text-white dark:placeholder:text-[#A9BEDA]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-3 dark:border-[#263D60] dark:bg-[#203D65]">
              <Filter size={16} className="text-[#2563EB]" />

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter by payment status"
                className="h-11 w-full bg-transparent text-sm text-[#142B4A] outline-none dark:text-white"
              >
                <option value="All">All statuses</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by payment category"
              className="h-11 rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-3 text-sm text-[#142B4A] outline-none dark:border-[#263D60] dark:bg-[#203D65] dark:text-white"
            >
              <option value="All">All categories</option>
              <option value="Tax">Tax</option>
              <option value="Business Expense">Business Expense</option>
              <option value="Subscription">Subscription</option>
              <option value="Insurance">Insurance</option>
              <option value="Vendor">Vendor</option>
              <option value="Utilities">Utilities</option>
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-3 text-sm font-semibold text-[#142B4A] hover:bg-[#DBEAFE] dark:border-[#263D60] dark:bg-[#203D65] dark:text-white"
            >
              <RefreshCw size={15} />
              Reset filters
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#D7E6F8] dark:divide-[#263D60]">
          {filteredPayments.map((payment, index) => (
            <motion.div
              key={payment.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#EFF6FF] dark:hover:bg-[#203D65] lg:flex-row lg:items-center"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-xl bg-[#DBEAFE] p-3 text-[#2563EB]">
                  <Receipt size={21} />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#142B4A] dark:text-white">
                    {payment.title}
                  </p>

                  <p className="mt-1 break-all text-xs text-[#58708F] dark:text-[#A9BEDA]">
                    {payment.reference} · {payment.category}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 lg:justify-end">
                <div>
                  <p className="text-xs text-[#58708F] dark:text-[#A9BEDA]">
                    Amount
                  </p>

                  <p className="mt-1 text-sm font-bold text-[#142B4A] dark:text-white">
                    {money(payment.amount)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#58708F] dark:text-[#A9BEDA]">
                    Due date
                  </p>

                  <p className="mt-1 text-sm text-[#142B4A] dark:text-white">
                    {dateLabel(payment.dueDate)}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[payment.status]}`}
                >
                  {payment.status}
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedPayment(payment)}
                  aria-label={`View ${payment.title}`}
                  className="rounded-lg p-2 text-[#142B4A] hover:bg-[#DBEAFE] dark:text-white dark:hover:bg-[#263D60]"
                >
                  <Eye size={19} />
                </button>
              </div>
            </motion.div>
          ))}

          {filteredPayments.length === 0 && (
            <div className="px-5 py-12 text-center">
              <Receipt size={32} className="mx-auto text-[#2563EB]" />

              <p className="mt-3 font-semibold text-[#142B4A] dark:text-white">
                No payments found
              </p>

              <p className="mt-1 text-sm text-[#58708F] dark:text-[#A9BEDA]">
                Try changing your search or filters.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* PAYMENT METHODS */}
      <section className="rounded-2xl border border-[#D7E6F8] bg-white p-5 dark:border-[#263D60] dark:bg-[#142B4A]">
        <h2 className="font-bold text-[#142B4A] dark:text-white">
          Supported Payment Methods
        </h2>

        <p className="mt-1 text-xs text-[#58708F] dark:text-[#A9BEDA]">
          Available and planned payment options for Duego.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {paymentMethods.map((method) => {
            const Icon = method.icon;

            return (
              <div
                key={method.name}
                className="flex items-center gap-3 rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] p-4 dark:border-[#263D60] dark:bg-[#203D65]"
              >
                <div className="rounded-xl bg-[#DBEAFE] p-3 text-[#2563EB]">
                  <Icon size={21} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-[#142B4A] dark:text-white">
                    {method.name}
                  </p>

                  <p className="mt-1 text-xs text-[#58708F] dark:text-[#A9BEDA]">
                    {method.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ADD / EDIT PAYMENT FORM */}
      {showForm && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#142B4A]/75 p-4"
          onClick={() => setShowForm(false)}
        >
          <form
            onSubmit={savePayment}
            className="my-auto w-full max-w-lg rounded-2xl border border-[#D7E6F8] bg-white p-6 shadow-2xl dark:border-[#263D60] dark:bg-[#142B4A]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wider text-[#2563EB]">
                  BUSINESS PAYMENT MANAGEMENT
                </p>

                <h2 className="mt-2 text-xl font-bold text-[#142B4A] dark:text-white">
                  {editingId ? "Edit Payment" : "Add New Payment"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close payment form"
                className="rounded-lg p-2 text-[#142B4A] hover:bg-[#DBEAFE] dark:text-white dark:hover:bg-[#203D65]"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#142B4A] dark:text-white">
                  Select Document
                </label>

                <select
                  required
                  disabled={!!editingId}
                  value={form.documentId}
                  onChange={(event) =>
                    setForm({ ...form, documentId: event.target.value })
                  }
                  className="h-12 w-full rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-4 text-sm text-[#142B4A] outline-none dark:border-[#263D60] dark:bg-[#203D65] dark:text-white"
                >
                  <option value="">Choose a document</option>

                  {documents.map((document) => (
                    <option key={document.id} value={document.id}>
                      {document.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#142B4A] dark:text-white">
                  Payment title
                </label>

                <input
                  required
                  maxLength={100}
                  disabled={!!editingId}
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="Example: Supplier invoice"
                  className="h-12 w-full rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-4 text-sm text-[#142B4A] outline-none focus:border-[#2563EB] dark:border-[#263D60] dark:bg-[#203D65] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#142B4A] dark:text-white">
                  Reference number
                </label>

                <input
                  required
                  maxLength={60}
                  value={form.reference}
                  onChange={(event) =>
                    setForm({ ...form, reference: event.target.value })
                  }
                  placeholder="Example: VEN-2026-020"
                  className="h-12 w-full rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-4 text-sm text-[#142B4A] outline-none focus:border-[#2563EB] dark:border-[#263D60] dark:bg-[#203D65] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#142B4A] dark:text-white">
                  Payment category
                </label>

                <select
                  disabled={!!editingId}
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                  className="h-12 w-full rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-4 text-sm text-[#142B4A] outline-none dark:border-[#263D60] dark:bg-[#203D65] dark:text-white"
                >
                  <option value="Vendor">Vendor</option>
                  <option value="Tax">Tax</option>
                  <option value="Business Expense">Business Expense</option>
                  <option value="Subscription">Subscription</option>
                  <option value="Insurance">Insurance</option>
                  <option value="Utilities">Utilities</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#142B4A] dark:text-white">
                  Amount (₹)
                </label>

                <div className="flex items-center rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-3 dark:border-[#263D60] dark:bg-[#203D65]">
                  <IndianRupee size={18} className="text-[#2563EB]" />

                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={form.amount}
                    onChange={(event) =>
                      setForm({ ...form, amount: event.target.value })
                    }
                    placeholder="Enter amount"
                    className="h-12 w-full bg-transparent px-3 text-sm text-[#142B4A] outline-none dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#142B4A] dark:text-white">
                  Due date
                </label>

                <input
                  required
                  type="date"
                  value={form.dueDate}
                  onChange={(event) =>
                    setForm({ ...form, dueDate: event.target.value })
                  }
                  className="h-12 w-full rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-4 text-sm text-[#142B4A] outline-none dark:border-[#263D60] dark:bg-[#203D65] dark:text-white"
                />
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#142B4A] px-5 py-3 text-sm font-bold !text-white hover:bg-[#2563EB]"
              >
                {editingId ? "Save Changes" : "Add Payment"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-5 py-3 text-sm font-semibold text-[#142B4A] dark:border-[#263D60] dark:bg-[#203D65] dark:text-white"
              >
                Cancel
              </button>
            </div>

            <p className="mt-4 text-center text-xs text-[#58708F] dark:text-[#A9BEDA]">
              Payment records are saved securely in the Duego database.
            </p>
          </form>
        </div>
      )}

      {/* PAYMENT DETAILS MODAL */}
      {selectedPayment && !showPaymentMethods && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#142B4A]/75 p-4"
          onClick={() => setSelectedPayment(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-dialog-title"
            className="my-auto w-full max-w-md rounded-2xl border border-[#D7E6F8] bg-white p-6 shadow-2xl dark:border-[#263D60] dark:bg-[#142B4A]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#DBEAFE] p-3 text-[#2563EB]">
                  <Receipt size={22} />
                </div>

                <div>
                  <h2
                    id="payment-dialog-title"
                    className="font-bold text-[#142B4A] dark:text-white"
                  >
                    Transaction Details
                  </h2>

                  <p className="mt-1 text-xs text-[#58708F] dark:text-[#A9BEDA]">
                    Business payment record
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                aria-label="Close transaction details"
                className="rounded-lg p-2 text-[#142B4A] hover:bg-[#DBEAFE] dark:text-white dark:hover:bg-[#203D65]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-6 rounded-xl bg-[#EFF6FF] p-4 dark:bg-[#203D65]">
              <p className="text-xs font-semibold text-[#58708F] dark:text-[#A9BEDA]">
                PAYMENT AMOUNT
              </p>

              <p className="mt-2 text-3xl font-bold text-[#142B4A] dark:text-white">
                {money(selectedPayment.amount)}
              </p>

              <span
                className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[selectedPayment.status]}`}
              >
                {selectedPayment.status}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {[
                ["Payment title", selectedPayment.title],
                ["Reference number", selectedPayment.reference],
                ["Category", selectedPayment.category],
                ["Due date", dateLabel(selectedPayment.dueDate)],
                ["Payment method", selectedPayment.method],
                ...(selectedPayment.paidDate
                  ? [["Paid date", dateLabel(selectedPayment.paidDate)]]
                  : []),
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-col justify-between gap-1 border-b border-[#D7E6F8] pb-3 dark:border-[#263D60] sm:flex-row"
                >
                  <span className="text-sm text-[#58708F] dark:text-[#A9BEDA]">
                    {label}
                  </span>

                  <span className="break-all text-sm font-semibold text-[#142B4A] dark:text-white sm:text-right">
                    {value}
                  </span>
                </div>
              ))}
            </div>



            {lastTransactionId &&
  lastTransactionPaymentId === selectedPayment.id && (
  <div className="mt-5 rounded-xl border border-[#D7E6F8] p-4 dark:border-[#263D60]">
    <div className="flex items-center justify-between">
      <h3 className="font-semibold text-[#142B4A] dark:text-white">
        Payment Tracking
      </h3>

      <button
        type="button"
        onClick={() => loadTransactionTracking(lastTransactionId)}
        className="text-sm font-semibold text-[#2563EB]"
      >
        Refresh
      </button>
    </div>

    {isLoadingTransaction ? (
      <p className="mt-3 text-sm text-[#58708F]">
        Loading transaction details...
      </p>
    ) : transactionDetails ? (
      <div className="mt-3 space-y-2 text-sm">
        <p>Transaction ID: {transactionDetails.transaction_id}</p>
        <p>Reference: {transactionDetails.transaction_reference}</p>
        <p>
          Backend status: <strong>{transactionDetails.status}</strong>
        </p>
        <p>
          Verification records:{" "}
          {verificationHistory?.total_verifications ?? 0}
        </p>

        {verificationHistory?.verifications.map((item) => (
          <div
            key={item.verification_id}
            className="rounded-lg bg-[#EFF6FF] p-3 dark:bg-[#203D65]"
          >
            <p>Method: {item.verification_method}</p>
            <p>Status: {item.status}</p>
            {item.remarks && <p>Remarks: {item.remarks}</p>}
          </div>
        ))}
      </div>
    ) : (
      <p className="mt-3 text-sm text-[#58708F]">
        No transaction details loaded yet.
      </p>
    )}
  </div>
)}


            <div className="mt-6 flex flex-col gap-3">
              {selectedPayment.status !== "Paid" && (
                <button
                  type="button"
                  onClick={() => openPaymentMethods(selectedPayment)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#142B4A] px-4 py-3 text-sm font-semibold !text-white hover:bg-[#2563EB]"
                >
                  <Wallet size={17} />
                  Choose Payment Method
                  <ArrowRight size={16} />
                </button>
              )}

              <button
                type="button"
                onClick={() => openEditForm(selectedPayment)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-4 py-3 text-sm font-semibold text-[#142B4A] hover:bg-[#DBEAFE] dark:border-[#263D60] dark:bg-[#203D65] dark:text-white"
              >
                <Pencil size={16} />
                Edit Payment
              </button>

              <button
                type="button"
                onClick={() => deletePayment(selectedPayment)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
              >
                <Trash2 size={16} />
                Delete Payment
              </button>

              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-[#58708F] hover:bg-[#EFF6FF] dark:text-[#A9BEDA] dark:hover:bg-[#203D65]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT METHOD SELECTION MODAL */}
      {showPaymentMethods && selectedPayment && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#142B4A]/75 p-4"
          onClick={closePaymentMethods}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-method-title"
            className="my-auto w-full max-w-lg rounded-3xl border border-[#D7E6F8] bg-white p-5 shadow-2xl dark:border-[#263D60] dark:bg-[#142B4A] sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wider text-[#2563EB]">
                  DUEGO PAYMENT NAVIGATION
                </p>

                <h2
                  id="payment-method-title"
                  className="mt-2 text-xl font-bold text-[#142B4A] dark:text-white"
                >
                  Choose Payment Method
                </h2>

                <p className="mt-1 text-xs text-[#58708F] dark:text-[#A9BEDA]">
                  Select how you want to complete your payment.
                </p>
              </div>

              <button
                type="button"
                onClick={closePaymentMethods}
                aria-label="Close payment methods"
                className="rounded-xl bg-[#EFF6FF] p-2 text-[#142B4A] dark:bg-[#203D65] dark:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-5 rounded-2xl bg-[#EFF6FF] p-4 dark:bg-[#203D65]">
              <p className="text-xs font-semibold text-[#58708F] dark:text-[#A9BEDA]">
                PAYMENT AMOUNT
              </p>

              <p className="mt-1 text-3xl font-bold text-[#142B4A] dark:text-white">
                {money(selectedPayment.amount)}
              </p>

              <p className="mt-1 text-sm text-[#58708F] dark:text-[#A9BEDA]">
                {selectedPayment.title} · {selectedPayment.reference}
              </p>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-bold text-[#142B4A] dark:text-white">
                Select Payment Recipient
              </label>

              <select
                value={selectedRecipientId}
                onChange={(event) =>
                  setSelectedRecipientId(
                    event.target.value ? Number(event.target.value) : ""
                  )
                }
                className="w-full rounded-xl border border-[#D7E6F8] bg-white p-3 text-sm text-[#142B4A] dark:border-[#345477] dark:bg-[#203D65] dark:text-white"
              >
                <option value="">Choose a recipient</option>

                {recipients
                  .filter(
                    (recipient) =>
                      recipient.is_active && recipient.upi_id
                  )
                  .map((recipient) => (
                    <option key={recipient.id} value={recipient.id}>
                      {recipient.name} ({recipient.recipient_type})
                    </option>
                  ))}
              </select>

              {recipients.length === 0 && (
                <p className="mt-2 text-xs text-red-500">
                  No saved recipients found. Please add a payment recipient first.
                </p>
              )}
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-bold text-[#142B4A] dark:text-white">
                UPI Applications
              </h3>

              <div className="mt-3 grid grid-cols-2 gap-3">
                {paymentMethods
                  .filter((method) => method.category === "upi")
                  .map((method) => {
                    const Icon = method.icon;
                    const isSelected = selectedMethod === method.name;

                    return (
                      <button
                        key={method.name}
                        type="button"
                        onClick={() => setSelectedMethod(method.name)}
                        aria-pressed={isSelected}
                        className={`flex min-h-[86px] items-center gap-3 rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-[#2563EB] bg-[#DBEAFE] ring-2 ring-[#2563EB]/20 dark:bg-[#203D65]"
                            : "border-[#D7E6F8] bg-white hover:bg-[#EFF6FF] dark:border-[#345477] dark:bg-[#142B4A] dark:hover:bg-[#203D65]"
                        }`}
                      >
                        <div className="rounded-xl bg-[#DBEAFE] p-2.5 text-[#2563EB]">
                          <Icon size={20} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#142B4A] dark:text-white">
                            {method.name}
                          </p>

                          <p className="mt-1 text-[10px] leading-4 text-[#58708F] dark:text-[#A9BEDA]">
                            {method.description}
                          </p>
                        </div>

                        {isSelected && (
                          <CheckCircle2
                            size={17}
                            className="shrink-0 text-[#2563EB]"
                          />
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-bold text-[#142B4A] dark:text-white">
                Other Payment Options
              </h3>

              <div className="mt-3 grid grid-cols-2 gap-3">
                {paymentMethods
                  .filter((method) => method.category === "other")
                  .map((method) => {
                    const Icon = method.icon;
                    const isSelected = selectedMethod === method.name;

                    return (
                      <button
                        key={method.name}
                        type="button"
                        onClick={() => setSelectedMethod(method.name)}
                        aria-pressed={isSelected}
                        className={`rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-[#2563EB] bg-[#DBEAFE] ring-2 ring-[#2563EB]/20 dark:bg-[#203D65]"
                            : "border-[#D7E6F8] bg-white hover:bg-[#EFF6FF] dark:border-[#345477] dark:bg-[#142B4A] dark:hover:bg-[#203D65]"
                        }`}
                      >
                        <Icon size={22} className="mb-2 text-[#2563EB]" />

                        <p className="text-sm font-bold text-[#142B4A] dark:text-white">
                          {method.name}
                        </p>

                        <p className="mt-1 text-[10px] text-[#58708F] dark:text-[#A9BEDA]">
                          {method.description}
                        </p>
                      </button>
                    );
                  })}
              </div>
            </div>

            {selectedMethod && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] p-4 dark:border-[#345477] dark:bg-[#203D65]"
              >
                <div className="flex items-start gap-3">
                  <Info size={19} className="mt-0.5 shrink-0 text-[#2563EB]" />

                  <div>
                    <p className="text-sm font-bold text-[#142B4A] dark:text-white">
                      {selectedMethod} selected
                    </p>

                    <p className="mt-1 text-xs leading-5 text-[#58708F] dark:text-[#A9BEDA]">
                      {selectedMethod === "UPI QR Code" ||
                      selectedMethod === "Gateway Checkout"
                        ? "This payment option is not integrated yet."
                        : "Continue to create a UPI payment request. You will need to complete the payment in your UPI application."}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            <div className="mt-5 flex items-start gap-2">
              <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#2563EB]" />

              <p className="text-[11px] leading-5 text-[#58708F] dark:text-[#A9BEDA]">
                Returning from a payment app alone does not confirm
                payment success. Duego must verify the transaction
                through the authorized provider or backend.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={!selectedMethod || isInitiatingPayment}
                onClick={continueWithSelectedMethod}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#142B4A] px-4 py-3 text-sm font-bold !text-white hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isInitiatingPayment ? "Initiating..." : "Continue"}
                {!isInitiatingPayment && <ChevronRight size={17} />}
              </button>

              <button
                type="button"
                onClick={closePaymentMethods}
                disabled={isInitiatingPayment}
                className="rounded-xl border border-[#D7E6F8] bg-[#EFF6FF] px-4 py-3 text-sm font-semibold text-[#142B4A] hover:bg-[#DBEAFE] disabled:opacity-40 dark:border-[#263D60] dark:bg-[#203D65] dark:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
