"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { ikiminaMenuItems } from "@/lib/ikimina-menu";
import { showError, showSuccess } from "@/lib/toast";

interface Member {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
}

interface Share {
  id: string;
  shareNumber: number;
  member: Member | null;
}

interface DoubleRequest {
  id: string;
  cost: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  requestedAt: string;
  approvedAt: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  share: Share;
  shareId: string;
}

export default function ReportsClient() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);

  // Data states
  const [contributions, setContributions] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [doubleRequests, setDoubleRequests] = useState<DoubleRequest[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [shares, setShares] = useState<Share[]>([]);
  const [cycles, setCycles] = useState<any[]>([]);
  const [activeCycle, setActiveCycle] = useState<any>(null);

  // Filter states
  const [reportType, setReportType] = useState<
    "overview" | "contributions" | "payouts" | "double" | "members"
  >("overview");
  const [reportDateRange, setReportDateRange] = useState<
    "all" | "cycle" | "custom"
  >("all");
  const [reportStartDate, setReportStartDate] = useState("");
  const [reportEndDate, setReportEndDate] = useState("");

  // Pagination states
  const [contributionsPage, setContributionsPage] = useState(1);
  const [payoutsPage, setPayoutsPage] = useState(1);
  const [doublePage, setDoublePage] = useState(1);
  const [membersPage, setMembersPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => {
    if (session?.user?.ikiminaId) {
      fetchAllData();
    }
  }, [session]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [
        contributionsRes,
        payoutsRes,
        doubleRequestsRes,
        membersRes,
        sharesRes,
        cyclesRes,
      ] = await Promise.all([
        fetch(`/api/contributions?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/payouts?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/double-purchases?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/members?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/shares?ikiminaId=${session?.user?.ikiminaId}`),
        fetch("/api/cycles"),
      ]);

      if (contributionsRes.ok) setContributions(await contributionsRes.json());
      if (payoutsRes.ok) setPayouts(await payoutsRes.json());
      if (doubleRequestsRes.ok)
        setDoubleRequests(await doubleRequestsRes.json());
      if (membersRes.ok) setMembers(await membersRes.json());
      if (sharesRes.ok) setShares(await sharesRes.json());
      if (cyclesRes.ok) {
        const cyclesData = await cyclesRes.json();
        setCycles(cyclesData.cycles || []);
        const active = cyclesData.cycles?.find((c: any) => c.isActive);
        setActiveCycle(active || null);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      showError("Failed to load report data");
    } finally {
      setLoading(false);
    }
  };

  const generateOverviewReport = () => {
    // Calculate comprehensive statistics
    const totalContributions = contributions.reduce(
      (sum, c) => sum + (c.totalAmount || 0),
      0,
    );
    const totalPayouts = payouts.reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalArrears = contributions.reduce(
      (sum, c) => sum + (c.arrears || 0),
      0,
    );
    const totalPenalties = contributions.reduce(
      (sum, c) => sum + (c.penalty || 0),
      0,
    );
    const paidPenalties = contributions.reduce(
      (sum, c) => sum + (c.paidPenalties || 0),
      0,
    );

    // Double purchase statistics
    const pendingDoubleRequests = doubleRequests.filter(
      (r) => r.status === "PENDING",
    ).length;
    const approvedDoubleRequests = doubleRequests.filter(
      (r) => r.status === "APPROVED",
    ).length;
    const rejectedDoubleRequests = doubleRequests.filter(
      (r) => r.status === "REJECTED",
    ).length;
    const totalDoubleCost = doubleRequests.reduce((sum, r) => sum + r.cost, 0);
    const approvedDoubleCost = doubleRequests
      .filter((r) => r.status === "APPROVED")
      .reduce((sum, r) => sum + r.cost, 0);

    // Payout type breakdown
    const regularPayouts = payouts.filter(
      (p) => p.payoutType === "REGULAR" || !p.payoutType,
    ).length;
    const doublePurchasePayouts = payouts.filter(
      (p) => p.payoutType === "DOUBLE_PURCHASE",
    ).length;

    const regularPayoutAmount = payouts
      .filter((p) => p.payoutType === "REGULAR" || !p.payoutType)
      .reduce((sum, p) => sum + (p.amount || 0), 0);
    const doublePurchasePayoutAmount = payouts
      .filter((p) => p.payoutType === "DOUBLE_PURCHASE")
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    return {
      financial: {
        totalContributions,
        totalPayouts,
        totalArrears,
        totalPenalties,
        paidPenalties,
        unpaidPenalties: totalPenalties - paidPenalties,
        netBalance: totalContributions - totalPayouts,
      },
      members: {
        total: members.length,
        withShares: members.filter((m) =>
          shares.some((s) => s.member?.id === m.id),
        ).length,
        totalShares: shares.length,
      },
      payouts: {
        total: payouts.length,
        regularCount: regularPayouts,
        doublePurchaseCount: doublePurchasePayouts,
        regularAmount: regularPayoutAmount,
        doublePurchaseAmount: doublePurchasePayoutAmount,
      },
      doubleManagement: {
        totalRequests: doubleRequests.length,
        pending: pendingDoubleRequests,
        approved: approvedDoubleRequests,
        rejected: rejectedDoubleRequests,
        totalCost: totalDoubleCost,
        approvedCost: approvedDoubleCost,
      },
      cycles: {
        total: cycles.length,
        active: activeCycle?.cycleNumber || "None",
      },
    };
  };

  const exportToCSV = () => {
    const report = generateOverviewReport();

    let csv = "IKIMINA Comprehensive Reports\n\n";
    csv += `Generated: ${new Date().toLocaleString()}\n`;
    csv += `Active Cycle: ${activeCycle?.cycleNumber || "N/A"}\n\n`;

    // Overview Section
    csv += "FINANCIAL OVERVIEW\n";
    csv += "Metric,Value\n";
    csv += `Total Contributions,${report.financial.totalContributions.toLocaleString()} RWF\n`;
    csv += `Total Payouts,${report.financial.totalPayouts.toLocaleString()} RWF\n`;
    csv += `Net Balance,${report.financial.netBalance.toLocaleString()} RWF\n`;
    csv += `Total Arrears,${report.financial.totalArrears.toLocaleString()} RWF\n`;
    csv += `Total Penalties,${report.financial.totalPenalties.toLocaleString()} RWF\n`;
    csv += `Paid Penalties,${report.financial.paidPenalties.toLocaleString()} RWF\n`;
    csv += `Unpaid Penalties,${report.financial.unpaidPenalties.toLocaleString()} RWF\n\n`;

    // Members Section
    csv += "MEMBER STATISTICS\n";
    csv += `Total Members,${report.members.total}\n`;
    csv += `Members with Shares,${report.members.withShares}\n`;
    csv += `Total Shares,${report.members.totalShares}\n\n`;

    // Payouts Section
    csv += "PAYOUTS BREAKDOWN\n";
    csv += `Total Payouts,${report.payouts.total}\n`;
    csv += `Regular Payouts,${report.payouts.regularCount} (${report.payouts.regularAmount.toLocaleString()} RWF)\n`;
    csv += `Double Purchase Payouts,${report.payouts.doublePurchaseCount} (${report.payouts.doublePurchaseAmount.toLocaleString()} RWF)\n\n`;

    // Double Management Section
    csv += "DOUBLE PURCHASE MANAGEMENT\n";
    csv += `Total Requests,${report.doubleManagement.totalRequests}\n`;
    csv += `Pending Requests,${report.doubleManagement.pending}\n`;
    csv += `Approved Requests,${report.doubleManagement.approved}\n`;
    csv += `Rejected Requests,${report.doubleManagement.rejected}\n`;
    csv += `Total Cost,${report.doubleManagement.totalCost.toLocaleString()} RWF\n`;
    csv += `Approved Cost,${report.doubleManagement.approvedCost.toLocaleString()} RWF\n\n`;

    // Detailed Contributions
    csv += "DETAILED CONTRIBUTIONS\n";
    csv += "Date,Member,Share,Week,Amount,Arrears,Penalty,Paid Penalties\n";
    contributions
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .forEach((c) => {
        csv += `${new Date(c.createdAt).toLocaleDateString()},"${c.share?.member?.fullName || "N/A"}",${c.share?.shareNumber || "N/A"},${c.week?.weekNumber || "N/A"},${c.totalAmount || 0},${c.arrears || 0},${c.penalty || 0},${c.paidPenalties || 0}\n`;
      });
    csv += "\n";

    // Detailed Payouts
    csv += "DETAILED PAYOUTS\n";
    csv += "Date,Member,Share,Cycle,Amount,Type\n";
    payouts
      .sort(
        (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime(),
      )
      .forEach((p) => {
        csv += `${new Date(p.paidAt).toLocaleDateString()},"${p.share?.member?.fullName || "N/A"}",${p.share?.shareNumber || "N/A"},${p.cycle?.cycleNumber || "N/A"},${p.amount || 0},${p.payoutType || "REGULAR"}\n`;
      });
    csv += "\n";

    // Detailed Double Requests
    csv += "DETAILED DOUBLE REQUESTS\n";
    csv +=
      "Request ID,Member,Share,Cost,Status,Requested Date,Approved Date,Rejected Date,Rejection Reason\n";
    doubleRequests
      .sort(
        (a, b) =>
          new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime(),
      )
      .forEach((r) => {
        csv += `${r.id},"${r.share.member?.fullName || "Unknown"}",${r.share.shareNumber},${r.cost},${r.status},${new Date(r.requestedAt).toLocaleString()},${r.approvedAt ? new Date(r.approvedAt).toLocaleString() : "N/A"},${r.rejectedAt ? new Date(r.rejectedAt).toLocaleString() : "N/A"},"${r.rejectionReason || "N/A"}"\n`;
      });

    // Create download
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `ikimina_comprehensive_report_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showSuccess("Report exported successfully");
  };

  if (loading) {
    return (
      <DashboardLayout menuItems={ikiminaMenuItems}>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <svg
              className="animate-spin h-12 w-12 text-indigo-600 mx-auto mb-4"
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
            <p className="text-gray-600">Loading reports...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const report = generateOverviewReport();

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Hero Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 rounded-2xl shadow-xl p-6 sm:p-8 mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Comprehensive Reports
          </h1>
          <p className="text-gray-100 mt-2">
            Complete overview of all operations and financial tracking
          </p>
        </div>

        {/* Action Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setReportType("overview")}
              className={`px-4 py-2 rounded-xl transition-all ${
                reportType === "overview"
                  ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg"
                  : "bg-white text-gray-700 border border-gray-300 hover:border-indigo-300"
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setReportType("contributions")}
              className={`px-4 py-2 rounded-xl transition-all ${
                reportType === "contributions"
                  ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg"
                  : "bg-white text-gray-700 border border-gray-300 hover:border-indigo-300"
              }`}
            >
              Contributions
            </button>
            <button
              onClick={() => setReportType("payouts")}
              className={`px-4 py-2 rounded-xl transition-all ${
                reportType === "payouts"
                  ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg"
                  : "bg-white text-gray-700 border border-gray-300 hover:border-indigo-300"
              }`}
            >
              Payouts
            </button>
            <button
              onClick={() => setReportType("double")}
              className={`px-4 py-2 rounded-xl transition-all ${
                reportType === "double"
                  ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg"
                  : "bg-white text-gray-700 border border-gray-300 hover:border-indigo-300"
              }`}
            >
              Double Management
            </button>
            <button
              onClick={() => setReportType("members")}
              className={`px-4 py-2 rounded-xl transition-all ${
                reportType === "members"
                  ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg"
                  : "bg-white text-gray-700 border border-gray-300 hover:border-indigo-300"
              }`}
            >
              Members
            </button>
          </div>

          <button
            onClick={exportToCSV}
            className="px-5 py-2.5 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:from-green-700 hover:to-green-800 transition-all font-medium shadow-lg flex items-center gap-2"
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

        {/* Overview Report */}
        {reportType === "overview" && (
          <div className="space-y-6">
            {/* Financial Overview */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6">
              <h3 className="text-lg font-semibold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent mb-4">
                Financial Overview
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
                  <p className="text-xs font-medium text-blue-600 mb-1">
                    Total Contributions
                  </p>
                  <p className="text-xl font-bold text-blue-900">
                    {report.financial.totalContributions.toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200">
                  <p className="text-xs font-medium text-green-600 mb-1">
                    Total Payouts
                  </p>
                  <p className="text-xl font-bold text-green-900">
                    {report.financial.totalPayouts.toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
                  <p className="text-xs font-medium text-purple-600 mb-1">
                    Net Balance
                  </p>
                  <p className="text-xl font-bold text-purple-900">
                    {report.financial.netBalance.toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-4 border border-red-200">
                  <p className="text-xs font-medium text-red-600 mb-1">
                    Total Arrears
                  </p>
                  <p className="text-xl font-bold text-red-900">
                    {report.financial.totalArrears.toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-4 border border-yellow-200">
                  <p className="text-xs font-medium text-yellow-600 mb-1">
                    Total Penalties
                  </p>
                  <p className="text-xl font-bold text-yellow-900">
                    {report.financial.totalPenalties.toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-4 border border-emerald-200">
                  <p className="text-xs font-medium text-emerald-600 mb-1">
                    Paid Penalties
                  </p>
                  <p className="text-xl font-bold text-emerald-900">
                    {report.financial.paidPenalties.toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl p-4 border border-amber-200">
                  <p className="text-xs font-medium text-amber-600 mb-1">
                    Unpaid Penalties
                  </p>
                  <p className="text-xl font-bold text-amber-900">
                    {report.financial.unpaidPenalties.toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-4 border border-indigo-200">
                  <p className="text-xs font-medium text-indigo-600 mb-1">
                    Active Cycle
                  </p>
                  <p className="text-xl font-bold text-indigo-900">
                    {report.cycles.active}
                  </p>
                </div>
              </div>
            </div>

            {/* Payouts Breakdown */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6">
              <h3 className="text-lg font-semibold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent mb-4">
                Payouts Breakdown
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 border border-blue-200">
                  <p className="text-sm font-medium text-blue-700 mb-2">
                    Total Payouts
                  </p>
                  <p className="text-2xl font-bold text-blue-900">
                    {report.payouts.total}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-5 border border-green-200">
                  <p className="text-sm font-medium text-green-700 mb-2">
                    Regular Payouts
                  </p>
                  <p className="text-2xl font-bold text-green-900">
                    {report.payouts.regularCount}
                  </p>
                  <p className="text-xs text-green-600 mt-1">
                    {report.payouts.regularAmount.toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-5 border border-purple-200">
                  <p className="text-sm font-medium text-purple-700 mb-2">
                    Double Purchase Payouts
                  </p>
                  <p className="text-2xl font-bold text-purple-900">
                    {report.payouts.doublePurchaseCount}
                  </p>
                  <p className="text-xs text-purple-600 mt-1">
                    {report.payouts.doublePurchaseAmount.toLocaleString()} RWF
                  </p>
                </div>
              </div>
            </div>

            {/* Double Management Statistics */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6">
              <h3 className="text-lg font-semibold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent mb-4">
                Double Purchase Management
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
                  <p className="text-xs font-medium text-blue-600 mb-1">
                    Total Requests
                  </p>
                  <p className="text-2xl font-bold text-blue-900">
                    {report.doubleManagement.totalRequests}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-4 border border-yellow-200">
                  <p className="text-xs font-medium text-yellow-600 mb-1">
                    Pending
                  </p>
                  <p className="text-2xl font-bold text-yellow-900">
                    {report.doubleManagement.pending}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200">
                  <p className="text-xs font-medium text-green-600 mb-1">
                    Approved
                  </p>
                  <p className="text-2xl font-bold text-green-900">
                    {report.doubleManagement.approved}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-4 border border-red-200">
                  <p className="text-xs font-medium text-red-600 mb-1">
                    Rejected
                  </p>
                  <p className="text-2xl font-bold text-red-900">
                    {report.doubleManagement.rejected}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
                  <p className="text-xs font-medium text-purple-600 mb-1">
                    Approved Cost
                  </p>
                  <p className="text-lg font-bold text-purple-900">
                    {report.doubleManagement.approvedCost.toLocaleString()} RWF
                  </p>
                </div>
              </div>
            </div>

            {/* Member Statistics */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6">
              <h3 className="text-lg font-semibold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent mb-4">
                Member Statistics
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-5 border border-indigo-200">
                  <p className="text-sm font-medium text-indigo-700 mb-2">
                    Total Members
                  </p>
                  <p className="text-3xl font-bold text-indigo-900">
                    {report.members.total}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 border border-blue-200">
                  <p className="text-sm font-medium text-blue-700 mb-2">
                    Members with Shares
                  </p>
                  <p className="text-3xl font-bold text-blue-900">
                    {report.members.withShares}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-5 border border-purple-200">
                  <p className="text-sm font-medium text-purple-700 mb-2">
                    Total Shares
                  </p>
                  <p className="text-3xl font-bold text-purple-900">
                    {report.members.totalShares}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Contributions Report */}
        {reportType === "contributions" && (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-200 bg-gray-50">
              <h3 className="text-lg font-semibold text-gray-900">
                Contributions Report
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Total: {contributions.length} contributions
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-600 to-gray-700 text-white">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Member
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold">
                      Share
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold">
                      Week
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold">
                      Arrears
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold">
                      Penalty
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold">
                      Paid Penalties
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {contributions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        No contributions found
                      </td>
                    </tr>
                  ) : (
                    (() => {
                      const sorted = contributions.sort(
                        (a, b) =>
                          new Date(b.createdAt).getTime() -
                          new Date(a.createdAt).getTime(),
                      );
                      const totalPages = Math.ceil(
                        sorted.length / itemsPerPage,
                      );
                      const startIndex = (contributionsPage - 1) * itemsPerPage;
                      const endIndex = startIndex + itemsPerPage;
                      const paginatedData = sorted.slice(startIndex, endIndex);

                      return paginatedData.map((c) => (
                        <tr
                          key={c.id}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <td className="px-4 py-3 text-sm text-gray-700">
                            {new Date(c.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">
                            {c.share?.member?.fullName || "N/A"}
                          </td>
                          <td className="px-4 py-3 text-sm text-center text-gray-700">
                            #{c.share?.shareNumber || "N/A"}
                          </td>
                          <td className="px-4 py-3 text-sm text-center text-gray-700">
                            {c.week?.weekNumber || "N/A"}
                          </td>
                          <td className="px-4 py-3 text-sm text-right font-semibold text-gray-900">
                            {(c.totalAmount || 0).toLocaleString()} RWF
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-red-600">
                            {(c.arrears || 0).toLocaleString()} RWF
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-amber-600">
                            {(c.penalty || 0).toLocaleString()} RWF
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-green-600">
                            {(c.paidPenalties || 0).toLocaleString()} RWF
                          </td>
                        </tr>
                      ));
                    })()
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {contributions.length > 0 && (
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
                <span className="text-sm text-gray-600">
                  Page {contributionsPage} of{" "}
                  {Math.ceil(contributions.length / itemsPerPage)} (
                  {contributions.length} total)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      setContributionsPage((p) => Math.max(1, p - 1))
                    }
                    disabled={contributionsPage === 1}
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() =>
                      setContributionsPage((p) =>
                        Math.min(
                          Math.ceil(contributions.length / itemsPerPage),
                          p + 1,
                        ),
                      )
                    }
                    disabled={
                      contributionsPage ===
                      Math.ceil(contributions.length / itemsPerPage)
                    }
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Payouts Report */}
        {reportType === "payouts" && (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-200 bg-gray-50">
              <h3 className="text-lg font-semibold text-gray-900">
                Payouts Report
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Total: {payouts.length} payouts
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-600 to-gray-700 text-white">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Member
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold">
                      Share
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold">
                      Cycle
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold">
                      Type
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {payouts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        No payouts found
                      </td>
                    </tr>
                  ) : (
                    (() => {
                      const sorted = payouts.sort(
                        (a, b) =>
                          new Date(b.paidAt).getTime() -
                          new Date(a.paidAt).getTime(),
                      );
                      const totalPages = Math.ceil(
                        sorted.length / itemsPerPage,
                      );
                      const startIndex = (payoutsPage - 1) * itemsPerPage;
                      const endIndex = startIndex + itemsPerPage;
                      const paginatedData = sorted.slice(startIndex, endIndex);

                      return paginatedData.map((p) => (
                        <tr
                          key={p.id}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <td className="px-4 py-3 text-sm text-gray-700">
                            {new Date(p.paidAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">
                            {p.share?.member?.fullName || "N/A"}
                          </td>
                          <td className="px-4 py-3 text-sm text-center text-gray-700">
                            #{p.share?.shareNumber || "N/A"}
                          </td>
                          <td className="px-4 py-3 text-sm text-center text-gray-700">
                            {p.cycle?.cycleNumber || "N/A"}
                          </td>
                          <td className="px-4 py-3 text-sm text-right font-semibold text-gray-900">
                            {(p.amount || 0).toLocaleString()} RWF
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                p.payoutType === "DOUBLE_PURCHASE"
                                  ? "bg-purple-100 text-purple-800"
                                  : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {p.payoutType === "DOUBLE_PURCHASE"
                                ? "Double Purchase"
                                : "Regular"}
                            </span>
                          </td>
                        </tr>
                      ));
                    })()
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {payouts.length > 0 && (
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
                <span className="text-sm text-gray-600">
                  Page {payoutsPage} of{" "}
                  {Math.ceil(payouts.length / itemsPerPage)} ({payouts.length}{" "}
                  total)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPayoutsPage((p) => Math.max(1, p - 1))}
                    disabled={payoutsPage === 1}
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() =>
                      setPayoutsPage((p) =>
                        Math.min(
                          Math.ceil(payouts.length / itemsPerPage),
                          p + 1,
                        ),
                      )
                    }
                    disabled={
                      payoutsPage === Math.ceil(payouts.length / itemsPerPage)
                    }
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Double Management Report */}
        {reportType === "double" && (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-200 bg-gray-50">
              <h3 className="text-lg font-semibold text-gray-900">
                Double Purchase Management Report
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Total: {doubleRequests.length} requests
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-600 to-gray-700 text-white">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Requested Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Member
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold">
                      Share
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold">
                      Cost
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Approved/Rejected Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Rejection Reason
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {doubleRequests.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        No double purchase requests found
                      </td>
                    </tr>
                  ) : (
                    (() => {
                      const sorted = doubleRequests.sort(
                        (a, b) =>
                          new Date(b.requestedAt).getTime() -
                          new Date(a.requestedAt).getTime(),
                      );
                      const totalPages = Math.ceil(
                        sorted.length / itemsPerPage,
                      );
                      const startIndex = (doublePage - 1) * itemsPerPage;
                      const endIndex = startIndex + itemsPerPage;
                      const paginatedData = sorted.slice(startIndex, endIndex);

                      return paginatedData.map((r) => (
                        <tr
                          key={r.id}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <td className="px-4 py-3 text-sm text-gray-700">
                            {new Date(r.requestedAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">
                            {r.share.member?.fullName || "Unknown"}
                          </td>
                          <td className="px-4 py-3 text-sm text-center text-gray-700">
                            #{r.share.shareNumber}
                          </td>
                          <td className="px-4 py-3 text-sm text-right font-semibold text-gray-900">
                            {r.cost.toLocaleString()} RWF
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                r.status === "PENDING"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : r.status === "APPROVED"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-red-100 text-red-800"
                              }`}
                            >
                              {r.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-700">
                            {r.approvedAt
                              ? new Date(r.approvedAt).toLocaleDateString()
                              : r.rejectedAt
                                ? new Date(r.rejectedAt).toLocaleDateString()
                                : "N/A"}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {r.rejectionReason || "N/A"}
                          </td>
                        </tr>
                      ));
                    })()
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {doubleRequests.length > 0 && (
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
                <span className="text-sm text-gray-600">
                  Page {doublePage} of{" "}
                  {Math.ceil(doubleRequests.length / itemsPerPage)} (
                  {doubleRequests.length} total)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setDoublePage((p) => Math.max(1, p - 1))}
                    disabled={doublePage === 1}
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() =>
                      setDoublePage((p) =>
                        Math.min(
                          Math.ceil(doubleRequests.length / itemsPerPage),
                          p + 1,
                        ),
                      )
                    }
                    disabled={
                      doublePage ===
                      Math.ceil(doubleRequests.length / itemsPerPage)
                    }
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Members Report */}
        {reportType === "members" && (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-200 bg-gray-50">
              <h3 className="text-lg font-semibold text-gray-900">
                Members Report
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Total: {members.length} members
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-600 to-gray-700 text-white">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Name
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Phone
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Email
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold">
                      Total Shares
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold">
                      Share Numbers
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {members.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        No members found
                      </td>
                    </tr>
                  ) : (
                    (() => {
                      const sorted = members.sort((a, b) =>
                        a.fullName.localeCompare(b.fullName),
                      );
                      const totalPages = Math.ceil(
                        sorted.length / itemsPerPage,
                      );
                      const startIndex = (membersPage - 1) * itemsPerPage;
                      const endIndex = startIndex + itemsPerPage;
                      const paginatedData = sorted.slice(startIndex, endIndex);

                      return paginatedData.map((m) => {
                        const memberShares = shares.filter(
                          (s) => s.member?.id === m.id,
                        );
                        return (
                          <tr
                            key={m.id}
                            className="hover:bg-gray-50 transition-colors"
                          >
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">
                              {m.fullName}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700">
                              {m.phone}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700">
                              {m.email || "N/A"}
                            </td>
                            <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">
                              {memberShares.length}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-600">
                              {memberShares.length > 0
                                ? "#" +
                                  memberShares
                                    .map((s) => s.shareNumber)
                                    .sort((a, b) => a - b)
                                    .join(", #")
                                : "No shares"}
                            </td>
                          </tr>
                        );
                      });
                    })()
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {members.length > 0 && (
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
                <span className="text-sm text-gray-600">
                  Page {membersPage} of{" "}
                  {Math.ceil(members.length / itemsPerPage)} ({members.length}{" "}
                  total)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setMembersPage((p) => Math.max(1, p - 1))}
                    disabled={membersPage === 1}
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() =>
                      setMembersPage((p) =>
                        Math.min(
                          Math.ceil(members.length / itemsPerPage),
                          p + 1,
                        ),
                      )
                    }
                    disabled={
                      membersPage === Math.ceil(members.length / itemsPerPage)
                    }
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
