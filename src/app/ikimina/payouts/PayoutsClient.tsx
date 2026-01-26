"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { ikiminaMenuItems } from "@/lib/ikimina-menu";
import { showSuccess, showError } from "@/lib/toast";

interface Cycle {
  id: string;
  cycleNumber: number;
}

interface Share {
  id: string;
  shareNumber: number;
  member: {
    id: string;
    fullName: string;
    phone: string;
  } | null;
  season: {
    id: string;
    name: string;
  } | null;
}

interface Payout {
  id: string;
  amount: number;
  paidAt: string;
  payoutType: string;
  share: Share;
  cycle: Cycle;
  week?: {
    id: string;
    weekNumber: number;
  } | null;
}

export default function PayoutsClient() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);

  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [shares, setShares] = useState<Share[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [doublePayouts, setDoublePayouts] = useState<any[]>([]);
  const [cycleFrequency, setCycleFrequency] = useState<"WEEKLY" | "MONTHLY">(
    "WEEKLY",
  );
  const [defaultPayoutAmount, setDefaultPayoutAmount] = useState<number>(0);
  const [currentWeek, setCurrentWeek] = useState<{
    id: string;
    weekNumber: number;
    startDate: string;
    endDate: string;
  } | null>(null);
  const [activeCycle, setActiveCycle] = useState<{
    id: string;
    cycleNumber: number;
  } | null>(null);
  const [weeks, setWeeks] = useState<
    Array<{
      id: string;
      weekNumber: number;
      startDate: string;
      endDate: string;
      isCurrent: boolean;
    }>
  >([]);

  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [recordPastPayout, setRecordPastPayout] = useState(false);
  const [editingPayoutId, setEditingPayoutId] = useState<string | null>(null);
  const [selectedShareId, setSelectedShareId] = useState("");
  const [selectedCycleId, setSelectedCycleId] = useState("");
  const [selectedWeekId, setSelectedWeekId] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [payoutType, setPayoutType] = useState<
    "REGULAR" | "BONUS" | "EMERGENCY"
  >("REGULAR");

  // Report modal state
  const [showReportModal, setShowReportModal] = useState(false);

  // Delete confirmation modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [payoutToDelete, setPayoutToDelete] = useState<{
    id: string;
    share: Share;
    amount: number;
  } | null>(null);
  const [deleteReason, setDeleteReason] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 21;

  // Filter panel state
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPayoutType, setFilterPayoutType] = useState<
    "all" | "REGULAR" | "BONUS" | "EMERGENCY" | "DOUBLE_PURCHASE"
  >("all");
  const [filterCycleId, setFilterCycleId] = useState("");
  const [filterWeekId, setFilterWeekId] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterAmountMin, setFilterAmountMin] = useState<number | "">("");
  const [filterAmountMax, setFilterAmountMax] = useState<number | "">("");
  const [filterSortBy, setFilterSortBy] = useState<
    "dateDesc" | "dateAsc" | "amountDesc" | "amountAsc" | "nameAsc" | "nameDesc"
  >("dateDesc");

  useEffect(() => {
    fetchData();
    fetchIKIMINASettings();
    fetchActiveCycle();
  }, []);

  useEffect(() => {
    if (selectedCycleId && editingPayoutId) {
      fetchWeeksForCycle(selectedCycleId, true);
    }
  }, [selectedCycleId, editingPayoutId]);

  const fetchIKIMINASettings = async () => {
    if (!session?.user?.ikiminaId) return;
    try {
      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`);
      if (response.ok) {
        const data = await response.json();
        setCycleFrequency(data.cycleFrequency || "WEEKLY");
      }

      // Fetch active payout amount
      const payoutAmountsResponse = await fetch(
        `/api/payout-amounts?ikiminaId=${session.user.ikiminaId}`,
      );
      if (payoutAmountsResponse.ok) {
        const payoutAmounts = await payoutAmountsResponse.json();
        const activeAmount = payoutAmounts.find((p: any) => p.isActive);
        setDefaultPayoutAmount(activeAmount?.amount || 0);
      }
    } catch (error) {
      console.error("Error fetching IKIMINA settings:", error);
    }
  };

  const fetchActiveCycle = async () => {
    try {
      const response = await fetch("/api/cycles?current=true");
      if (response.ok) {
        const cycles = await response.json();
        if (cycles && cycles.length > 0) {
          setActiveCycle({
            id: cycles[0].id,
            cycleNumber: cycles[0].cycleNumber,
          });
          setSelectedCycleId(cycles[0].id);
          await fetchWeeksForCycle(cycles[0].id);
        }
      }
    } catch (error) {
      console.error("Error fetching active cycle:", error);
    }
  };

  const fetchWeeksForCycle = async (
    cycleId: string,
    skipSetSelectedWeek = false,
  ) => {
    try {
      const response = await fetch(`/api/weeks?cycleId=${cycleId}`);
      if (response.ok) {
        const data = await response.json();
        const allWeeks = data.weeks || [];
        const today = new Date();

        const weeksUpToCurrent = allWeeks.filter((w: any) => {
          const weekStart = new Date(w.startDate);
          return weekStart <= today;
        });

        setWeeks(weeksUpToCurrent);

        const current = allWeeks.find((w: any) => {
          const weekStart = new Date(w.startDate);
          const weekEnd = new Date(w.endDate);
          return today >= weekStart && today <= weekEnd;
        });
        if (current) {
          setCurrentWeek(current);
          if (!skipSetSelectedWeek) {
            setSelectedWeekId(current.id);
          }
        } else if (weeksUpToCurrent.length > 0 && !skipSetSelectedWeek) {
          setSelectedWeekId(weeksUpToCurrent[weeksUpToCurrent.length - 1].id);
          setCurrentWeek(null);
        }
      }
    } catch (error) {
      console.error("Error fetching weeks:", error);
    }
  };

  const filterPayoutsList = (): Payout[] => {
    return payouts
      .filter((payout) => {
        // Search filter
        if (searchTerm) {
          const searchLower = searchTerm.toLowerCase();
          const memberName = payout.share.member?.fullName || "";
          const memberPhone = payout.share.member?.phone || "";
          const shareNumber = payout.share.shareNumber.toString();

          if (
            !memberName.toLowerCase().includes(searchLower) &&
            !memberPhone.toLowerCase().includes(searchLower) &&
            !shareNumber.includes(searchLower)
          ) {
            return false;
          }
        }

        // Payout type filter
        if (
          filterPayoutType !== "all" &&
          payout.payoutType !== filterPayoutType
        ) {
          return false;
        }

        // Cycle filter
        if (filterCycleId && payout.cycle.id !== filterCycleId) {
          return false;
        }

        // Week filter
        if (filterWeekId && payout.week?.id !== filterWeekId) {
          return false;
        }

        // Date range filter
        if (filterDateFrom) {
          const payoutDate = new Date(payout.paidAt);
          const fromDate = new Date(filterDateFrom);
          if (payoutDate < fromDate) {
            return false;
          }
        }

        if (filterDateTo) {
          const payoutDate = new Date(payout.paidAt);
          const toDate = new Date(filterDateTo);
          toDate.setHours(23, 59, 59, 999);
          if (payoutDate > toDate) {
            return false;
          }
        }

        // Amount range filter
        if (filterAmountMin !== "" && payout.amount < Number(filterAmountMin)) {
          return false;
        }

        if (filterAmountMax !== "" && payout.amount > Number(filterAmountMax)) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        switch (filterSortBy) {
          case "dateDesc":
            return new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime();
          case "dateAsc":
            return new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime();
          case "amountDesc":
            return b.amount - a.amount;
          case "amountAsc":
            return a.amount - b.amount;
          case "nameAsc":
            return (a.share.member?.fullName || "").localeCompare(
              b.share.member?.fullName || "",
            );
          case "nameDesc":
            return (b.share.member?.fullName || "").localeCompare(
              a.share.member?.fullName || "",
            );
          default:
            return 0;
        }
      });
  };

  const getActiveFilterCount = (): number => {
    let count = 0;
    if (searchTerm) count++;
    if (filterPayoutType !== "all") count++;
    if (filterCycleId) count++;
    if (filterWeekId) count++;
    if (filterDateFrom) count++;
    if (filterDateTo) count++;
    if (filterAmountMin !== "") count++;
    if (filterAmountMax !== "") count++;
    if (filterSortBy !== "dateDesc") count++;
    return count;
  };

  const resetFilters = () => {
    setSearchTerm("");
    setFilterPayoutType("all");
    setFilterCycleId("");
    setFilterWeekId("");
    setFilterDateFrom("");
    setFilterDateTo("");
    setFilterAmountMin("");
    setFilterAmountMax("");
    setFilterSortBy("dateDesc");
    setCurrentPage(1);
  };

  const generatePayoutReport = () => {
    // Calculate statistics
    const totalPayouts = payouts.length;
    const totalAmount = payouts.reduce((sum, p) => sum + p.amount, 0);

    const regularPayouts = payouts.filter((p) => p.payoutType === "REGULAR");
    const regularAmount = regularPayouts.reduce((sum, p) => sum + p.amount, 0);

    // Double payout stats from payouts table (payoutType = 'DOUBLE_PURCHASE')
    const doublePayoutsFromTable = payouts.filter(
      (p) => p.payoutType === "DOUBLE_PURCHASE",
    );
    const totalDoublePayouts = doublePayoutsFromTable.length;
    const totalDoubleAmount = doublePayoutsFromTable.reduce(
      (sum, p) => sum + p.amount,
      0,
    );

    // Group by member
    const memberStats = new Map<
      string,
      {
        member: { id: string; fullName: string; phone: string };
        totalPayouts: number;
        regularCount: number;
        doublePayoutCount: number;
        totalAmount: number;
        regularAmount: number;
        doublePayoutAmount: number;
        shares: number[];
      }
    >();

    payouts.forEach((payout) => {
      const member = payout.share.member;
      if (!member) return;

      const memberId = member.id;
      if (!memberStats.has(memberId)) {
        memberStats.set(memberId, {
          member,
          totalPayouts: 0,
          regularCount: 0,
          doublePayoutCount: 0,
          totalAmount: 0,
          regularAmount: 0,
          doublePayoutAmount: 0,
          shares: [],
        });
      }

      const stats = memberStats.get(memberId)!;
      stats.totalPayouts++;
      stats.totalAmount += payout.amount;
      if (!stats.shares.includes(payout.share.shareNumber)) {
        stats.shares.push(payout.share.shareNumber);
      }

      if (payout.payoutType === "REGULAR") {
        stats.regularCount++;
        stats.regularAmount += payout.amount;
      } else if (payout.payoutType === "DOUBLE_PURCHASE") {
        stats.doublePayoutCount++;
        stats.doublePayoutAmount += payout.amount;
      }
    });

    // Group by cycle
    const cycleStats = new Map<
      number,
      {
        cycleNumber: number;
        totalPayouts: number;
        totalAmount: number;
      }
    >();

    payouts.forEach((payout) => {
      const cycleNumber = payout.cycle.cycleNumber;
      if (!cycleStats.has(cycleNumber)) {
        cycleStats.set(cycleNumber, {
          cycleNumber,
          totalPayouts: 0,
          totalAmount: 0,
        });
      }

      const stats = cycleStats.get(cycleNumber)!;
      stats.totalPayouts++;
      stats.totalAmount += payout.amount;
    });

    return {
      summary: {
        totalPayouts,
        totalAmount,
        regularCount: regularPayouts.length,
        regularAmount,
        doublePayoutCount: totalDoublePayouts,
        doublePayoutAmount: totalDoubleAmount,
      },
      memberStats: Array.from(memberStats.values()).sort((a, b) =>
        a.member.fullName.localeCompare(b.member.fullName),
      ),
      cycleStats: Array.from(cycleStats.values()).sort(
        (a, b) => b.cycleNumber - a.cycleNumber,
      ),
    };
  };

  const exportPayoutReportToCSV = () => {
    const report = generatePayoutReport();
    const todayDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    let csv = `PAYOUT REPORT (${todayDate.toUpperCase()})\n\n`;

    // Member Breakdown
    csv +=
      "Member Name,Total Payouts,Regular,Double Payouts,Total Amount (RWF),Regular Amount (RWF),Double Amount (RWF),Shares\n";
    report.memberStats.forEach((stat) => {
      csv += `"${stat.member.fullName}",${stat.totalPayouts},${stat.regularCount},${stat.doublePayoutCount},${stat.totalAmount},${stat.regularAmount},${stat.doublePayoutAmount},${stat.shares.length}\n`;
    });

    // Create and download CSV file
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `payout_report_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showSuccess("Payout report exported successfully");
  };

  const handlePrintPayoutReport = () => {
    const report = generatePayoutReport();
    const todayDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Payout Report</title>
        <style>
          @media print {
            @page { margin: 0.5in; }
            body { margin: 0; padding: 20px; }
          }
          body {
            font-family: Arial, sans-serif;
            color: #1f2937;
            line-height: 1.5;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 20px;
          }
          .header h1 {
            font-size: 28px;
            font-weight: bold;
            color: #1e40af;
            margin: 0 0 10px 0;
          }
          .header p {
            font-size: 14px;
            color: #6b7280;
            margin: 5px 0;
          }
          .section {
            margin-bottom: 30px;
          }
          .section-title {
            font-size: 18px;
            font-weight: bold;
            color: #1f2937;
            margin-bottom: 15px;
            padding-bottom: 8px;
            border-bottom: 2px solid #e5e7eb;
          }
          .summary-cards {
            display: flex;
            justify-content: space-between;
            gap: 15px;
            margin-bottom: 25px;
          }
          .summary-card {
            flex: 1;
            padding: 15px;
            border: 1px solid #d1d5db;
            border-radius: 8px;
            background-color: #f9fafb;
          }
          .summary-card-title {
            font-size: 12px;
            color: #6b7280;
            margin-bottom: 5px;
          }
          .summary-card-value {
            font-size: 24px;
            font-weight: bold;
            color: #1f2937;
          }
          .financial-summary {
            display: flex;
            justify-content: space-between;
            gap: 15px;
            margin-bottom: 25px;
          }
          .financial-item {
            flex: 1;
            padding: 12px;
            border-left: 4px solid #3b82f6;
            background-color: #eff6ff;
          }
          .financial-label {
            font-size: 12px;
            color: #6b7280;
            margin-bottom: 3px;
          }
          .financial-value {
            font-size: 20px;
            font-weight: bold;
            color: #1e40af;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            font-size: 12px;
          }
          thead {
            background-color: #1e40af;
            color: white;
          }
          th {
            padding: 12px 8px;
            text-align: left;
            font-weight: 600;
          }
          td {
            padding: 10px 8px;
            border-bottom: 1px solid #e5e7eb;
          }
          tbody tr:nth-child(even) {
            background-color: #f9fafb;
          }
          tbody tr:hover {
            background-color: #f3f4f6;
          }
          .text-right {
            text-align: right;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #e5e7eb;
            text-align: center;
            font-size: 11px;
            color: #9ca3af;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>PAYOUT REPORT</h1>
          <p><strong>Cycle ${activeCycle?.cycleNumber || "N/A"}</strong></p>
          <p>Generated on ${todayDate}</p>
        </div>

        <div class="section">
          <div class="section-title">Summary Statistics</div>
          <div class="summary-cards">
            <div class="summary-card">
              <div class="summary-card-title">Total Payouts</div>
              <div class="summary-card-value">${report.summary.totalPayouts}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Regular</div>
              <div class="summary-card-value">${report.summary.regularCount}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Double Payouts</div>
              <div class="summary-card-value">${report.summary.doublePayoutCount}</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Financial Summary</div>
          <div class="financial-summary">
            <div class="financial-item">
              <div class="financial-label">Total Amount</div>
              <div class="financial-value">${report.summary.totalAmount.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Regular</div>
              <div class="financial-value">${report.summary.regularAmount.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Double</div>
              <div class="financial-value">${report.summary.doublePayoutAmount.toLocaleString()} RWF</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Member Breakdown</div>
          <table>
            <thead>
              <tr>
                <th>Member Name</th>
                <th class="text-right">Total</th>
                <th class="text-right">Regular</th>
                <th class="text-right">Double</th>
                <th class="text-right">Total Amount</th>
                <th class="text-right">Regular Amount</th>
                <th class="text-right">Double Amount</th>
                <th class="text-right">Shares</th>
              </tr>
            </thead>
            <tbody>
              ${report.memberStats
                .map(
                  (stat) => `
                <tr>
                  <td>${stat.member.fullName}</td>
                  <td class="text-right">${stat.totalPayouts}</td>
                  <td class="text-right">${stat.regularCount}</td>
                  <td class="text-right">${stat.doublePayoutCount}</td>
                  <td class="text-right">${stat.totalAmount.toLocaleString()}</td>
                  <td class="text-right">${stat.regularAmount.toLocaleString()}</td>
                  <td class="text-right">${stat.doublePayoutAmount.toLocaleString()}</td>
                  <td class="text-right">${stat.shares.length}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p>Payout Report | Generated automatically from Ikimina PACE</p>
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [cyclesRes, sharesRes, payoutsRes, doublePayoutsRes] =
        await Promise.all([
          fetch("/api/cycles"),
          fetch(`/api/shares?ikiminaId=${session?.user?.ikiminaId}`),
          fetch("/api/payouts"),
          fetch(`/api/double-purchases?ikiminaId=${session?.user?.ikiminaId}`),
        ]);

      if (cyclesRes.ok) {
        const cyclesData = await cyclesRes.json();
        setCycles(cyclesData.cycles || []);
      }

      if (sharesRes.ok) setShares(await sharesRes.json());
      if (payoutsRes.ok) setPayouts(await payoutsRes.json());
      if (doublePayoutsRes.ok) {
        const allDoubles = await doublePayoutsRes.json();
        // Filter only paid out double purchases
        const paidDoubles = allDoubles.filter(
          (d: any) => d.status === "PAID_OUT",
        );
        setDoublePayouts(paidDoubles);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      showError("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleRecordPayout = async () => {
    try {
      setLoading(true);

      if (editingPayoutId) {
        const response = await fetch(`/api/payouts/${editingPayoutId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount, payoutType }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to update payout");
        }
        showSuccess("Payout updated successfully");
      } else {
        const response = await fetch("/api/payouts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareId: selectedShareId,
            cycleId: selectedCycleId,
            amount,
            payoutType,
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to record payout");
        }
        showSuccess("Payout recorded successfully");
      }

      setShowPayoutModal(false);
      resetPayoutForm();
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditPayout = async (payout: Payout) => {
    setEditingPayoutId(payout.id);
    setSelectedShareId(payout.share.id);
    setSelectedCycleId(payout.cycle.id);
    setAmount(payout.amount);
    setPayoutType(payout.payoutType as "REGULAR" | "BONUS" | "EMERGENCY");

    try {
      const response = await fetch(`/api/weeks?cycleId=${payout.cycle.id}`);
      if (response.ok) {
        const data = await response.json();
        const cycleWeeks = data.weeks || [];
        setWeeks(cycleWeeks);

        const paidDate = new Date(payout.paidAt);
        const payoutWeek = cycleWeeks.find((w: any) => {
          const weekStart = new Date(w.startDate);
          const weekEnd = new Date(w.endDate);
          return paidDate >= weekStart && paidDate <= weekEnd;
        });

        if (payoutWeek) {
          setTimeout(() => setSelectedWeekId(payoutWeek.id), 50);
        }
      }
    } catch (error) {
      console.error("Error fetching week for payout:", error);
    }

    setShowPayoutModal(true);
  };

  const handleDeletePayout = async (payout: {
    id: string;
    share: Share;
    amount: number;
  }) => {
    setPayoutToDelete(payout);
    setShowDeleteModal(true);
  };

  const confirmDeletePayout = async () => {
    if (!payoutToDelete || !deleteReason.trim()) return;

    try {
      setLoading(true);

      const response = await fetch(`/api/payouts/${payoutToDelete.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reason: deleteReason.trim(),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete payout");
      }

      showSuccess("Payout deleted successfully");
      setShowDeleteModal(false);
      setPayoutToDelete(null);
      setDeleteReason("");
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetPayoutForm = () => {
    setSelectedShareId("");
    if (!recordPastPayout && activeCycle) {
      setSelectedCycleId(activeCycle.id);
    } else {
      setSelectedCycleId("");
    }
    setAmount(defaultPayoutAmount);
    setPayoutType("REGULAR");
    setRecordPastPayout(false);
    setEditingPayoutId(null);
  };

  const openPayoutModal = () => {
    if (activeCycle) {
      setSelectedCycleId(activeCycle.id);
    }
    setAmount(defaultPayoutAmount);
    setShowPayoutModal(true);
  };

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Modern Hero Header */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 rounded-2xl shadow-xl p-6 sm:p-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
              Payouts Management
            </h1>
            <p className="text-gray-100 text-lg">
              Track and manage member payouts with detailed scheduling
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex-1">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-600 to-gray-700 bg-clip-text text-transparent mb-2">
              Payout Schedule
            </h2>
            {activeCycle && (
              <div className="flex items-center gap-2">
                <span className="px-3 py-1.5 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl font-semibold text-sm shadow-lg">
                  Cycle {activeCycle.cycleNumber}
                </span>
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl hover:from-purple-700 hover:to-purple-800 shadow-lg hover:shadow-xl transition-all duration-200 font-semibold flex items-center justify-center gap-2 relative"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              Filters
              {getActiveFilterCount() > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full">
                  {getActiveFilterCount()}
                </span>
              )}
            </button>
            <button
              onClick={() => setShowReportModal(true)}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-200 font-semibold flex items-center justify-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              View Report
            </button>
            <button
              onClick={openPayoutModal}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-200 font-semibold flex items-center justify-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Record Payout
            </button>
          </div>
        </div>

        {/* Advanced Filter Panel */}
        {showFilterPanel && (
          <div className="mb-6 bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-2xl p-6 shadow-lg">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-purple-900">
                Advanced Filters
              </h3>
              <button
                onClick={resetFilters}
                className="px-4 py-2 bg-white text-purple-700 border border-purple-300 rounded-lg hover:bg-purple-50 font-medium text-sm transition-colors"
              >
                Reset All
              </button>
            </div>

            {getActiveFilterCount() > 0 && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-2">
                <svg
                  className="w-5 h-5 text-blue-600 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="text-sm text-blue-700 font-medium">
                  {getActiveFilterCount()} active filter
                  {getActiveFilterCount() !== 1 ? "s" : ""}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Search */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Search
                </label>
                <input
                  type="text"
                  placeholder="Member name, phone, or share #"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Payout Type */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Payout Type
                </label>
                <select
                  value={filterPayoutType}
                  onChange={(e) => {
                    setFilterPayoutType(e.target.value as any);
                    setCurrentPage(1);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="all">All Types</option>
                  <option value="REGULAR">Regular</option>
                  <option value="BONUS">Bonus</option>
                  <option value="EMERGENCY">Emergency</option>
                  <option value="DOUBLE_PURCHASE">Double Purchase</option>
                </select>
              </div>

              {/* Cycle */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Cycle
                </label>
                <select
                  value={filterCycleId}
                  onChange={(e) => {
                    setFilterCycleId(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="">All Cycles</option>
                  {cycles.map((cycle) => (
                    <option key={cycle.id} value={cycle.id}>
                      Cycle {cycle.cycleNumber}
                    </option>
                  ))}
                </select>
              </div>

              {/* Week/Month */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {cycleFrequency === "WEEKLY" ? "Week" : "Month"}
                </label>
                <select
                  value={filterWeekId}
                  onChange={(e) => {
                    setFilterWeekId(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="">
                    All {cycleFrequency === "WEEKLY" ? "Weeks" : "Months"}
                  </option>
                  {weeks.map((week) => (
                    <option key={week.id} value={week.id}>
                      {cycleFrequency === "WEEKLY" ? "Week" : "Month"}{" "}
                      {week.weekNumber}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date From */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date From
                </label>
                <input
                  type="date"
                  value={filterDateFrom}
                  onChange={(e) => {
                    setFilterDateFrom(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Date To */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date To
                </label>
                <input
                  type="date"
                  value={filterDateTo}
                  onChange={(e) => {
                    setFilterDateTo(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Amount Min */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Amount Min (RWF)
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={filterAmountMin}
                  onChange={(e) => {
                    setFilterAmountMin(
                      e.target.value ? Number(e.target.value) : "",
                    );
                    setCurrentPage(1);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Amount Max */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Amount Max (RWF)
                </label>
                <input
                  type="number"
                  placeholder="999,999,999"
                  value={filterAmountMax}
                  onChange={(e) => {
                    setFilterAmountMax(
                      e.target.value ? Number(e.target.value) : "",
                    );
                    setCurrentPage(1);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Sort */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Sort By
                </label>
                <select
                  value={filterSortBy}
                  onChange={(e) => {
                    setFilterSortBy(e.target.value as any);
                    setCurrentPage(1);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="dateDesc">Date (Newest First)</option>
                  <option value="dateAsc">Date (Oldest First)</option>
                  <option value="amountDesc">Amount (High to Low)</option>
                  <option value="amountAsc">Amount (Low to High)</option>
                  <option value="nameAsc">Member Name (A-Z)</option>
                  <option value="nameDesc">Member Name (Z-A)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100 p-6">
          <div className="mb-6">
            <h3 className="text-xl font-bold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent mb-3">
              Payout Schedule -{" "}
              {cycleFrequency === "WEEKLY" ? "Weekly" : "Monthly"} Distribution
            </h3>
            <div className="bg-gray-50 border-l-4 border-gray-500 rounded-r-lg p-4">
              <p className="text-sm text-gray-700 leading-relaxed">
                Shares are distributed across{" "}
                {cycleFrequency === "WEEKLY" ? "weeks" : "months"}. All
                remaining shares after{" "}
                {cycleFrequency === "WEEKLY" ? "week 49" : "month 10"} are
                scheduled for{" "}
                {cycleFrequency === "WEEKLY" ? "week 50" : "month 11"}.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(() => {
              const sortedShares = [...shares].sort(
                (a, b) => a.shareNumber - b.shareNumber,
              );
              const normalMaxPeriod = cycleFrequency === "WEEKLY" ? 49 : 10;
              const overflowPeriod = cycleFrequency === "WEEKLY" ? 50 : 11;

              const periodMap: Record<number, typeof sortedShares> = {};

              sortedShares.forEach((share, index) => {
                let period = (index % normalMaxPeriod) + 1;
                if (period > normalMaxPeriod || index >= normalMaxPeriod) {
                  period = overflowPeriod;
                }
                if (!periodMap[period]) periodMap[period] = [];
                periodMap[period].push(share);
              });

              const periodsWithShares = Object.keys(periodMap)
                .map(Number)
                .sort((a, b) => a - b);

              // Calculate which page should contain the current week
              let currentWeekPeriodIndex = -1;
              if (currentWeek && cycleFrequency === "WEEKLY") {
                currentWeekPeriodIndex = periodsWithShares.findIndex(
                  (p) => p === currentWeek.weekNumber,
                );
              }

              // Set current page to show the current week if not already set and currentWeekPeriodIndex found
              if (currentWeekPeriodIndex !== -1 && currentPage === 1) {
                const calculatedPage =
                  Math.floor(currentWeekPeriodIndex / itemsPerPage) + 1;
                if (calculatedPage !== currentPage) {
                  setTimeout(() => setCurrentPage(calculatedPage), 0);
                }
              }

              // Pagination
              const totalPages = Math.ceil(
                periodsWithShares.length / itemsPerPage,
              );
              const startIndex = (currentPage - 1) * itemsPerPage;
              const endIndex = startIndex + itemsPerPage;
              const paginatedPeriods = periodsWithShares.slice(
                startIndex,
                endIndex,
              );

              return paginatedPeriods.map((period) => {
                const filteredPayouts = filterPayoutsList();
                const periodShares = periodMap[period];
                const hasPayout = periodShares.some((share) =>
                  filteredPayouts.some((p) => p.share.id === share.id),
                );
                const hasDoublePurchasePayout = periodShares.some((share) =>
                  filteredPayouts.some(
                    (p) =>
                      p.share.id === share.id &&
                      p.payoutType === "DOUBLE_PURCHASE",
                  ),
                );
                const isCurrentPeriod =
                  currentWeek &&
                  cycleFrequency === "WEEKLY" &&
                  period === currentWeek.weekNumber;

                return (
                  <div
                    key={period}
                    className={`rounded-lg p-4 ${
                      isCurrentPeriod
                        ? "bg-gradient-to-br from-blue-100 to-blue-50 border-4 border-blue-500 shadow-lg ring-4 ring-blue-300/50"
                        : hasDoublePurchasePayout
                          ? "bg-indigo-50 border-2 border-indigo-400 shadow-sm"
                          : hasPayout
                            ? "bg-green-50 border-2 border-green-400 shadow-sm"
                            : "bg-gray-50 border border-gray-200"
                    }`}
                  >
                    <div className="flex justify-between items-center mb-3">
                      <div className="flex items-center gap-2">
                        <h4
                          className={`font-semibold ${isCurrentPeriod ? "text-blue-900 text-lg" : hasDoublePurchasePayout ? "text-indigo-900" : hasPayout ? "text-green-900" : "text-gray-900"}`}
                        >
                          {cycleFrequency === "WEEKLY"
                            ? `Week ${period}`
                            : `Month ${period}`}
                        </h4>
                        {isCurrentPeriod && (
                          <span className="text-xs bg-blue-600 text-white px-3 py-1 rounded-full font-bold animate-pulse">
                            ⬤ CURRENT
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-xs px-2 py-1 rounded-full font-medium ${
                          isCurrentPeriod
                            ? "bg-blue-600 text-white"
                            : hasDoublePurchasePayout
                              ? "bg-indigo-600 text-white"
                              : hasPayout
                                ? "bg-green-200 text-green-800"
                                : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {periodShares.length} share
                        {periodShares.length !== 1 ? "s" : ""}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {periodShares.map((share) => {
                        const filteredPayouts = filterPayoutsList();
                        const sharePayout = filteredPayouts.find(
                          (p) => p.share.id === share.id,
                        );

                        return (
                          <div
                            key={share.id}
                            className={`flex items-center justify-between p-3 rounded-lg ${
                              isCurrentPeriod && !sharePayout
                                ? "bg-yellow-200 border-3 border-yellow-500 shadow-md"
                                : isCurrentPeriod && sharePayout
                                  ? sharePayout.payoutType === "DOUBLE_PURCHASE"
                                    ? "bg-indigo-50 border-3 border-indigo-500 shadow-sm"
                                    : "bg-green-50 border-3 border-green-500 shadow-sm"
                                  : sharePayout
                                    ? sharePayout.payoutType ===
                                      "DOUBLE_PURCHASE"
                                      ? "bg-indigo-50 border-2 border-indigo-400"
                                      : "bg-green-50 border-2 border-green-400"
                                    : "bg-white border border-gray-200"
                            }`}
                          >
                            <div className="flex-1">
                              <p
                                className={`text-sm font-bold ${isCurrentPeriod ? "text-blue-900 text-base" : "text-gray-900"}`}
                              >
                                Share #{share.shareNumber}
                              </p>
                              <p
                                className={`text-xs font-medium ${isCurrentPeriod ? "text-blue-800" : "text-gray-600"}`}
                              >
                                {share.member?.fullName || "Unassigned"}
                              </p>
                            </div>

                            {sharePayout ? (
                              <div className="flex items-center gap-2">
                                <div className="text-right">
                                  <p
                                    className={`text-sm font-bold ${isCurrentPeriod ? "text-blue-700" : sharePayout.payoutType === "DOUBLE_PURCHASE" ? "text-indigo-700" : "text-green-700"}`}
                                  >
                                    {sharePayout.amount.toLocaleString()} RWF
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {new Date(
                                      sharePayout.paidAt,
                                    ).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                    })}
                                  </p>
                                  {sharePayout.payoutType ===
                                    "DOUBLE_PURCHASE" && (
                                    <span className="inline-block text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full font-medium mt-1">
                                      Double
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-col gap-1">
                                  <button
                                    onClick={() =>
                                      handleEditPayout(sharePayout)
                                    }
                                    className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                    title="Edit payout"
                                  >
                                    <svg
                                      className="w-4 h-4"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                      />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleDeletePayout({
                                        id: sharePayout.id,
                                        share,
                                        amount: sharePayout.amount,
                                      })
                                    }
                                    className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                    title="Delete payout"
                                  >
                                    <svg
                                      className="w-4 h-4"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                      />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <span
                                className={`text-sm font-bold px-3 py-1 rounded-full ${
                                  isCurrentPeriod
                                    ? "bg-red-500 text-white"
                                    : "text-gray-400"
                                }`}
                              >
                                {isCurrentPeriod ? "⚠ DUE NOW" : "Pending"}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              });
            })()}
          </div>

          {/* Pagination Controls */}
          {shares.length > 0 &&
            (() => {
              const sortedShares = [...shares].sort(
                (a, b) => a.shareNumber - b.shareNumber,
              );
              const normalMaxPeriod = cycleFrequency === "WEEKLY" ? 49 : 10;
              const overflowPeriod = cycleFrequency === "WEEKLY" ? 50 : 11;

              const periodMap: Record<number, typeof sortedShares> = {};

              sortedShares.forEach((share, index) => {
                let period = (index % normalMaxPeriod) + 1;
                if (period > normalMaxPeriod || index >= normalMaxPeriod) {
                  period = overflowPeriod;
                }
                if (!periodMap[period]) periodMap[period] = [];
                periodMap[period].push(share);
              });

              const periodsWithShares = Object.keys(periodMap)
                .map(Number)
                .sort((a, b) => a - b);
              const totalRecords = periodsWithShares.length;
              const totalPages = Math.ceil(totalRecords / itemsPerPage);

              if (totalPages <= 1) return null;

              return (
                <div className="mt-6 px-0 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50 rounded-b-lg">
                  <div className="flex-1 flex justify-between sm:hidden">
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(1, prev - 1))
                      }
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between px-4">
                    <div>
                      <p className="text-sm text-gray-700">
                        Showing{" "}
                        <span className="font-medium">
                          {(currentPage - 1) * itemsPerPage + 1}
                        </span>{" "}
                        to{" "}
                        <span className="font-medium">
                          {Math.min(currentPage * itemsPerPage, totalRecords)}
                        </span>{" "}
                        of <span className="font-medium">{totalRecords}</span>{" "}
                        periods
                      </p>
                    </div>
                    <div>
                      <nav
                        className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px"
                        aria-label="Pagination"
                      >
                        <button
                          onClick={() =>
                            setCurrentPage((prev) => Math.max(1, prev - 1))
                          }
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <span className="sr-only">Previous</span>
                          <svg
                            className="h-5 w-5"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </button>
                        {totalPages <= 7 ? (
                          [...Array(totalPages)].map((_, idx) => (
                            <button
                              key={idx + 1}
                              onClick={() => setCurrentPage(idx + 1)}
                              className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                currentPage === idx + 1
                                  ? "z-10 bg-[#0B2C4D] border-[#0B2C4D] text-white"
                                  : "bg-white border-gray-300 text-gray-500 hover:bg-gray-50"
                              }`}
                            >
                              {idx + 1}
                            </button>
                          ))
                        ) : (
                          <>
                            {currentPage > 3 && (
                              <>
                                <button
                                  onClick={() => setCurrentPage(1)}
                                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
                                >
                                  1
                                </button>
                                {currentPage > 4 && (
                                  <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                                    ...
                                  </span>
                                )}
                              </>
                            )}
                            {[...Array(totalPages)].map((_, idx) => {
                              const pageNum = idx + 1;
                              if (
                                pageNum === currentPage ||
                                pageNum === currentPage - 1 ||
                                pageNum === currentPage + 1 ||
                                (currentPage <= 2 && pageNum <= 3) ||
                                (currentPage >= totalPages - 1 &&
                                  pageNum >= totalPages - 2)
                              ) {
                                return (
                                  <button
                                    key={pageNum}
                                    onClick={() => setCurrentPage(pageNum)}
                                    className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                      currentPage === pageNum
                                        ? "z-10 bg-[#0B2C4D] border-[#0B2C4D] text-white"
                                        : "bg-white border-gray-300 text-gray-500 hover:bg-gray-50"
                                    }`}
                                  >
                                    {pageNum}
                                  </button>
                                );
                              }
                              return null;
                            })}
                            {currentPage < totalPages - 2 && (
                              <>
                                {currentPage < totalPages - 3 && (
                                  <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                                    ...
                                  </span>
                                )}
                                <button
                                  onClick={() => setCurrentPage(totalPages)}
                                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
                                >
                                  {totalPages}
                                </button>
                              </>
                            )}
                          </>
                        )}
                        <button
                          onClick={() =>
                            setCurrentPage((prev) =>
                              Math.min(totalPages, prev + 1),
                            )
                          }
                          disabled={currentPage === totalPages}
                          className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <span className="sr-only">Next</span>
                          <svg
                            className="h-5 w-5"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              );
            })()}

          {shares.length === 0 && (
            <p className="text-center text-gray-500 py-8">
              No shares available for payout schedule
            </p>
          )}
        </div>

        {/* Record Payout Modal */}
        {showPayoutModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-semibold text-gray-900">
                {editingPayoutId ? "Edit Payout" : "Record Payout"}
              </h3>
              <hr className="my-4" />

              {!editingPayoutId && (
                <div className="mb-4 flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="recordPastPayout"
                      checked={recordPastPayout}
                      onChange={(e) => setRecordPastPayout(e.target.checked)}
                      className="h-4 w-4 text-blue-600 rounded"
                    />
                    <label
                      htmlFor="recordPastPayout"
                      className="text-sm font-medium text-gray-700 cursor-pointer"
                    >
                      Record Past Payout
                    </label>
                  </div>
                  {recordPastPayout && (
                    <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded-full">
                      Historical Mode
                    </span>
                  )}
                </div>
              )}

              <div className="space-y-4">
                {editingPayoutId && (
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-purple-500 rounded-full p-2">
                        <svg
                          className="w-5 h-5 text-white"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                          />
                        </svg>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-purple-600 uppercase">
                          Editing Payout
                        </p>
                        <p className="text-lg font-bold text-purple-900">
                          Cycle{" "}
                          {
                            cycles.find((c) => c.id === selectedCycleId)
                              ?.cycleNumber
                          }{" "}
                          - {cycleFrequency === "WEEKLY" ? "Week" : "Month"}{" "}
                          {weeks.find((w) => w.id === selectedWeekId)
                            ?.weekNumber || "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activeCycle && !recordPastPayout && !editingPayoutId && (
                  <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-indigo-500 rounded-full p-2">
                        <svg
                          className="w-5 h-5 text-white"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-indigo-600 uppercase">
                          Active Cycle
                        </p>
                        <p className="text-lg font-bold text-indigo-900">
                          Cycle {activeCycle.cycleNumber}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {currentWeek && !recordPastPayout && !editingPayoutId && (
                  <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-500 rounded-full p-2">
                        <svg
                          className="w-5 h-5 text-white"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-medium text-blue-600 uppercase">
                          Current{" "}
                          {cycleFrequency === "WEEKLY" ? "Week" : "Month"}
                        </p>
                        <p className="text-lg font-bold text-blue-900">
                          {cycleFrequency === "WEEKLY"
                            ? `Week ${currentWeek.weekNumber}`
                            : `Month ${currentWeek.weekNumber}`}
                        </p>
                        <p className="text-xs text-blue-700 mt-1">
                          {new Date(currentWeek.startDate).toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric" },
                          )}{" "}
                          -{" "}
                          {new Date(currentWeek.endDate).toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric", year: "numeric" },
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {recordPastPayout && !editingPayoutId && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cycle
                    </label>
                    <select
                      value={selectedCycleId}
                      onChange={(e) => setSelectedCycleId(e.target.value)}
                      className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg"
                    >
                      <option value="">Select Cycle</option>
                      {cycles.map((cycle) => (
                        <option key={cycle.id} value={cycle.id}>
                          Cycle {cycle.cycleNumber}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {recordPastPayout && !editingPayoutId && weeks.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {cycleFrequency === "WEEKLY" ? "Week" : "Month"}
                    </label>
                    <select
                      value={selectedWeekId}
                      onChange={(e) => setSelectedWeekId(e.target.value)}
                      className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">
                        Select {cycleFrequency === "WEEKLY" ? "Week" : "Month"}
                      </option>
                      {weeks.map((week) => (
                        <option key={week.id} value={week.id}>
                          {cycleFrequency === "WEEKLY" ? "Week" : "Month"}{" "}
                          {week.weekNumber} -{" "}
                          {new Date(week.startDate).toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric" },
                          )}{" "}
                          to{" "}
                          {new Date(week.endDate).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Share{" "}
                    {editingPayoutId
                      ? `(Cycle ${cycles.find((c) => c.id === selectedCycleId)?.cycleNumber} - ${cycleFrequency === "WEEKLY" ? "Week" : "Month"} ${weeks.find((w) => w.id === selectedWeekId)?.weekNumber})`
                      : !recordPastPayout &&
                        currentWeek &&
                        `(${cycleFrequency === "WEEKLY" ? "Week" : "Month"} ${currentWeek.weekNumber} Payouts)`}
                  </label>
                  {editingPayoutId ? (
                    <div className="w-full px-4 py-2 bg-gray-100 text-gray-700 border border-gray-300 rounded-lg">
                      #
                      {
                        shares.find((s) => s.id === selectedShareId)
                          ?.shareNumber
                      }{" "}
                      -{" "}
                      {
                        shares.find((s) => s.id === selectedShareId)?.member
                          ?.fullName
                      }
                    </div>
                  ) : (
                    <select
                      value={selectedShareId}
                      onChange={(e) => setSelectedShareId(e.target.value)}
                      className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg"
                    >
                      <option value="">Select Share</option>
                      {(() => {
                        const sortedShares = [...shares]
                          .filter((s) => s.member)
                          .sort((a, b) => a.shareNumber - b.shareNumber);
                        const normalMaxPeriod =
                          cycleFrequency === "WEEKLY" ? 49 : 10;
                        const overflowPeriod =
                          cycleFrequency === "WEEKLY" ? 50 : 11;

                        if (recordPastPayout) {
                          const selectedPeriod = weeks.find(
                            (w) => w.id === selectedWeekId,
                          )?.weekNumber;

                          if (!selectedPeriod) {
                            return (
                              <option value="" disabled>
                                Please select a{" "}
                                {cycleFrequency === "WEEKLY" ? "week" : "month"}{" "}
                                first
                              </option>
                            );
                          }

                          return sortedShares
                            .filter((share, index) => {
                              let period = (index % normalMaxPeriod) + 1;
                              if (
                                period > normalMaxPeriod ||
                                index >= normalMaxPeriod
                              ) {
                                period = overflowPeriod;
                              }
                              return period === selectedPeriod;
                            })
                            .map((share) => {
                              const alreadyPaid = payouts.some(
                                (p) =>
                                  p.share.id === share.id &&
                                  p.cycle.id === selectedCycleId &&
                                  p.week?.id === selectedWeekId,
                              );
                              return (
                                <option
                                  key={share.id}
                                  value={share.id}
                                  disabled={alreadyPaid}
                                >
                                  #{share.shareNumber} -{" "}
                                  {share.member?.fullName}{" "}
                                  {alreadyPaid ? "(Already Paid)" : ""}
                                </option>
                              );
                            });
                        } else {
                          const currentPeriod = currentWeek?.weekNumber || 1;

                          return sortedShares
                            .filter((share, index) => {
                              let period = (index % normalMaxPeriod) + 1;
                              if (
                                period > normalMaxPeriod ||
                                index >= normalMaxPeriod
                              ) {
                                period = overflowPeriod;
                              }
                              return period === currentPeriod;
                            })
                            .map((share) => {
                              const alreadyPaid = payouts.some(
                                (p) =>
                                  p.share.id === share.id &&
                                  p.cycle.id === activeCycle?.id,
                              );
                              return (
                                <option
                                  key={share.id}
                                  value={share.id}
                                  disabled={alreadyPaid}
                                >
                                  #{share.shareNumber} -{" "}
                                  {share.member?.fullName}{" "}
                                  {alreadyPaid ? "(Already Paid)" : ""}
                                </option>
                              );
                            });
                        }
                      })()}
                    </select>
                  )}
                  {!recordPastPayout && currentWeek && (
                    <p className="mt-2 text-xs text-gray-600">
                      Only showing shares scheduled for{" "}
                      {cycleFrequency === "WEEKLY" ? "week" : "month"}{" "}
                      {currentWeek.weekNumber}
                    </p>
                  )}
                  {recordPastPayout && selectedWeekId && (
                    <p className="mt-2 text-xs text-orange-600">
                      Showing shares scheduled for{" "}
                      {cycleFrequency === "WEEKLY" ? "week" : "month"}{" "}
                      {weeks.find((w) => w.id === selectedWeekId)?.weekNumber}
                    </p>
                  )}
                  {recordPastPayout && !selectedWeekId && (
                    <p className="mt-2 text-xs text-red-600">
                      Please select a{" "}
                      {cycleFrequency === "WEEKLY" ? "week" : "month"} to see
                      available shares
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount (RWF)
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg"
                    placeholder="Enter amount"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowPayoutModal(false);
                    resetPayoutForm();
                  }}
                  className="px-4 py-2 bg-gray-600 text-white border border-gray-300 rounded-lg hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRecordPayout}
                  disabled={
                    !selectedShareId || !selectedCycleId || !amount || loading
                  }
                  className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#0A2540] disabled:opacity-50"
                >
                  {loading
                    ? editingPayoutId
                      ? "Updating..."
                      : "Recording..."
                    : editingPayoutId
                      ? "Update"
                      : "Record"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Report Modal */}
        {showReportModal &&
          (() => {
            const report = generatePayoutReport();

            return (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
                  {/* Header */}
                  <div className="sticky top-0 bg-gradient-to-r from-gray-600 to-gray-700 text-white p-6 rounded-t-2xl z-10">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-2xl font-bold mb-1">
                          Payout Report
                        </h3>
                        <p className="text-gray-100 text-sm">
                          Cycle {activeCycle?.cycleNumber || "N/A"} •{" "}
                          {new Date().toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        onClick={() => setShowReportModal(false)}
                        className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
                      >
                        <svg
                          className="w-6 h-6"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Summary Statistics */}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div className="bg-white rounded-xl p-4 border-2 border-gray-200">
                        <div className="text-xs text-gray-500 uppercase mb-1">
                          Total Payouts
                        </div>
                        <div className="text-2xl font-bold text-gray-900">
                          {report.summary.totalPayouts}
                        </div>
                      </div>
                      <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200">
                        <div className="text-xs text-green-700 uppercase mb-1">
                          Regular
                        </div>
                        <div className="text-2xl font-bold text-green-900">
                          {report.summary.regularCount}
                        </div>
                      </div>
                      <div className="bg-purple-50 rounded-xl p-4 border-2 border-purple-200">
                        <div className="text-xs text-purple-700 uppercase mb-1">
                          Double Payouts
                        </div>
                        <div className="text-2xl font-bold text-purple-900">
                          {report.summary.doublePayoutCount}
                        </div>
                      </div>
                    </div>

                    {/* Financial Summary */}
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-5 border border-gray-200">
                      <h4 className="font-semibold text-gray-800 mb-3 text-lg">
                        Financial Summary
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <div>
                          <div className="text-xs text-gray-600 mb-1">
                            Total Amount
                          </div>
                          <div className="text-lg font-bold text-gray-900">
                            {report.summary.totalAmount.toLocaleString()} RWF
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">
                            Regular
                          </div>
                          <div className="text-lg font-bold text-green-700">
                            {report.summary.regularAmount.toLocaleString()} RWF
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">
                            Double
                          </div>
                          <div className="text-lg font-bold text-purple-700">
                            {report.summary.doublePayoutAmount.toLocaleString()}{" "}
                            RWF
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Member Breakdown Table */}
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-3 text-lg">
                        Member Breakdown
                      </h4>
                      <div className="overflow-x-auto rounded-xl border border-gray-200">
                        <table className="w-full">
                          <thead className="bg-gray-100">
                            <tr>
                              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">
                                Member Name
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">
                                Total
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">
                                Regular
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">
                                Double
                              </th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">
                                Total Amount
                              </th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">
                                Regular Amount
                              </th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">
                                Double Amount
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">
                                Shares
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {report.memberStats.map((stat, idx) => (
                              <tr
                                key={stat.member.id}
                                className={
                                  idx % 2 === 0 ? "bg-white" : "bg-gray-50"
                                }
                              >
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">
                                  {stat.member.fullName}
                                </td>
                                <td className="px-4 py-3 text-sm text-center font-bold text-gray-900">
                                  {stat.totalPayouts}
                                </td>
                                <td className="px-4 py-3 text-sm text-center">
                                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                                    {stat.regularCount}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-center">
                                  <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-medium">
                                    {stat.doublePayoutCount}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-right font-bold text-gray-900">
                                  {stat.totalAmount.toLocaleString()} RWF
                                </td>
                                <td className="px-4 py-3 text-sm text-right font-bold text-green-700">
                                  {stat.regularAmount.toLocaleString()} RWF
                                </td>
                                <td className="px-4 py-3 text-sm text-right font-bold text-purple-700">
                                  {stat.doublePayoutAmount.toLocaleString()} RWF
                                </td>
                                <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">
                                  {stat.shares.length}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200">
                    <div className="flex justify-between items-center">
                      <div className="text-sm text-gray-600">
                        {report.summary.totalPayouts} total payouts •{" "}
                        {report.summary.totalAmount.toLocaleString()} RWF total
                        amount
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => setShowReportModal(false)}
                          className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                        >
                          Close
                        </button>
                        <button
                          onClick={handlePrintPayoutReport}
                          className="px-5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md transition-all flex items-center gap-2 font-medium"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                            />
                          </svg>
                          Print Report
                        </button>
                        <button
                          onClick={() => {
                            exportPayoutReportToCSV();
                            setShowReportModal(false);
                          }}
                          className="px-5 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 shadow-md transition-all flex items-center gap-2 font-medium"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                            />
                          </svg>
                          Export CSV
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && payoutToDelete && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Delete Payout
              </h3>
              <hr className="my-4" />

              <div className="space-y-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <svg
                      className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                    <div>
                      <p className="text-sm font-semibold text-red-800 mb-1">
                        Warning: This action cannot be undone
                      </p>
                      <p className="text-sm text-red-700">
                        You are about to delete this payout record permanently.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">
                    Payout Details:
                  </h4>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Share Number:</span>
                      <span className="font-medium text-gray-900">
                        #{payoutToDelete.share.shareNumber}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Member:</span>
                      <span className="font-medium text-gray-900">
                        {payoutToDelete.share.member?.fullName || "Unassigned"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Amount:</span>
                      <span className="font-medium text-gray-900">
                        {payoutToDelete.amount.toLocaleString()} RWF
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Deletion Reason *
                  </label>
                  <textarea
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="Enter reason for deleting this payout..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowDeleteModal(false);
                    setPayoutToDelete(null);
                    setDeleteReason("");
                  }}
                  disabled={loading}
                  className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeletePayout}
                  disabled={!deleteReason.trim() || loading}
                  className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg
                        className="animate-spin h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Deleting...
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                      Delete Payout
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
