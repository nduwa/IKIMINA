"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import DashboardLayout from "@/components/DashboardLayout";
import { ikiminaMenuItems } from "@/lib/ikimina-menu";

interface MemberSummary {
  memberId: string;
  fullName: string;
  numberOfShares: number;
  totalShareAmount: number;
  totalContribution: number;
  totalPayout: number;
  paidDoubleRate: number;
  paidPenalties: number;
  shareByContribution: number;
}

export default function MemberBenefitClient() {
  const { data: session } = useSession();
  const [memberSummaries, setMemberSummaries] = useState<MemberSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [bankBalance, setBankBalance] = useState(0);
  const [showProjectedShareModal, setShowProjectedShareModal] = useState(false);
  const [memberBenefitPage, setMemberBenefitPage] = useState(1);
  const itemsPerPage = 15;

  // Filter states
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSharesMin, setFilterSharesMin] = useState(0);
  const [filterSharesMax, setFilterSharesMax] = useState(0);
  const [filterContributionMin, setFilterContributionMin] = useState(0);
  const [filterContributionMax, setFilterContributionMax] = useState(0);
  const [filterPayoutMin, setFilterPayoutMin] = useState(0);
  const [filterPayoutMax, setFilterPayoutMax] = useState(0);
  const [filterSortBy, setFilterSortBy] = useState<
    "name" | "shares" | "contribution" | "payout" | "shareByContribution"
  >("name");

  const ikiminaId = session?.user?.ikiminaId;

  // Filter utility functions
  const filterMembers = () => {
    return memberSummaries
      .filter((member) => {
        // Search filter
        if (
          searchTerm &&
          !member.fullName.toLowerCase().includes(searchTerm.toLowerCase())
        ) {
          return false;
        }

        // Shares range filter
        if (filterSharesMin > 0 && member.numberOfShares < filterSharesMin) {
          return false;
        }
        if (filterSharesMax > 0 && member.numberOfShares > filterSharesMax) {
          return false;
        }

        // Contribution range filter
        if (
          filterContributionMin > 0 &&
          member.totalContribution < filterContributionMin
        ) {
          return false;
        }
        if (
          filterContributionMax > 0 &&
          member.totalContribution > filterContributionMax
        ) {
          return false;
        }

        // Payout range filter
        if (filterPayoutMin > 0 && member.totalPayout < filterPayoutMin) {
          return false;
        }
        if (filterPayoutMax > 0 && member.totalPayout > filterPayoutMax) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        switch (filterSortBy) {
          case "shares":
            return b.numberOfShares - a.numberOfShares;
          case "contribution":
            return b.totalContribution - a.totalContribution;
          case "payout":
            return b.totalPayout - a.totalPayout;
          case "shareByContribution":
            return b.shareByContribution - a.shareByContribution;
          case "name":
          default:
            return a.fullName.localeCompare(b.fullName);
        }
      });
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (searchTerm) count++;
    if (filterSharesMin > 0) count++;
    if (filterSharesMax > 0) count++;
    if (filterContributionMin > 0) count++;
    if (filterContributionMax > 0) count++;
    if (filterPayoutMin > 0) count++;
    if (filterPayoutMax > 0) count++;
    if (filterSortBy !== "name") count++;
    return count;
  };

  const resetFilters = () => {
    setSearchTerm("");
    setFilterSharesMin(0);
    setFilterSharesMax(0);
    setFilterContributionMin(0);
    setFilterContributionMax(0);
    setFilterPayoutMin(0);
    setFilterPayoutMax(0);
    setFilterSortBy("name");
    setShowFilterPanel(false);
  };

  useEffect(() => {
    fetchMemberSummaries();
  }, [ikiminaId]);

  const fetchMemberSummaries = async () => {
    if (!ikiminaId) return;
    setLoading(true);
    try {
      const [
        membersRes,
        sharesRes,
        contributionsRes,
        payoutsRes,
        shareAmountsRes,
        doublePurchasesRes,
        penaltiesRes,
        revexRes,
        cyclesRes,
        ikiminaRes,
      ] = await Promise.all([
        fetch(`/api/members?ikiminaId=${ikiminaId}`),
        fetch(`/api/shares?ikiminaId=${ikiminaId}`),
        fetch(`/api/contributions?ikiminaId=${ikiminaId}`),
        fetch(`/api/payouts`),
        fetch(`/api/share-amounts?ikiminaId=${ikiminaId}`),
        fetch(`/api/double-purchases?ikiminaId=${ikiminaId}`),
        fetch(`/api/penalties?ikiminaId=${ikiminaId}`),
        fetch(`/api/revex?ikiminaId=${ikiminaId}`),
        fetch(`/api/cycles?current=true`),
        fetch(`/api/ikimina/${ikiminaId}`),
      ]);

      if (
        membersRes.ok &&
        sharesRes.ok &&
        contributionsRes.ok &&
        payoutsRes.ok &&
        shareAmountsRes.ok
      ) {
        const members = await membersRes.json();
        const shares = await sharesRes.json();
        const contributions = await contributionsRes.json();
        const payouts = await payoutsRes.json();
        const shareAmounts = await shareAmountsRes.json();
        const doublePurchases = doublePurchasesRes.ok
          ? await doublePurchasesRes.json()
          : [];
        const penalties = penaltiesRes.ok ? await penaltiesRes.json() : [];
        const revexEntries = revexRes.ok ? await revexRes.json() : [];
        const cycles = cyclesRes.ok ? await cyclesRes.json() : [];
        const ikiminaSettings = ikiminaRes.ok ? await ikiminaRes.json() : null;

        // Get shareAmountPerContribution from settings
        const shareAmountPerContribution =
          ikiminaSettings?.shareAmountPerContribution || 0;

        // Calculate total income and expenses for entire ikimina
        const ikiminaIncome = revexEntries
          .filter((r: any) => r.type === "INCOME")
          .reduce((sum: number, r: any) => sum + (r.amount || 0), 0);

        const ikiminaExpenses = revexEntries
          .filter((r: any) => r.type === "EXPENSE")
          .reduce((sum: number, r: any) => sum + (r.amount || 0), 0);

        // Get bank balance from active cycle
        const activeCycle = cycles.find((c: any) => c.isActive) || cycles[0];
        const cycleBankBalance = activeCycle?.bankBalance || 0;

        setTotalIncome(ikiminaIncome);
        setTotalExpenses(ikiminaExpenses);
        setBankBalance(cycleBankBalance);

        // Get active configured share amount
        const activeShareAmount = shareAmounts.find(
          (sa: any) => sa.isActive && sa.isDefault,
        ) ||
          shareAmounts.find((sa: any) => sa.isActive) || { amount: 0 };

        const summaries: MemberSummary[] = members.map((member: any) => {
          // Get all shares for this member
          const memberShares = shares.filter(
            (s: any) => s.member?.id === member.id,
          );
          const numberOfShares = memberShares.length;

          // Calculate total share amount based on active configured share amount
          const totalShareAmount = numberOfShares * activeShareAmount.amount;

          // Calculate total contributions
          const totalContribution = contributions
            .filter((c: any) => c.share?.member?.id === member.id)
            .reduce((sum: number, c: any) => sum + c.amount, 0);

          // Calculate total payouts (both regular and double)
          const totalPayout = payouts
            .filter((p: any) => p.share?.member?.id === member.id)
            .reduce((sum: number, p: any) => sum + p.amount, 0);

          // Calculate paid double rate amount from approved double purchases that have been paid out
          const paidDoubleRate =
            doublePurchases
              .filter(
                (dp: any) =>
                  dp.share?.member?.id === member.id &&
                  dp.status === "APPROVED" &&
                  dp.doubleRateAmount &&
                  // Check if there's a payout for this share (indicating it's been paid out)
                  payouts.some(
                    (p: any) =>
                      p.share?.id === dp.share.id &&
                      p.payoutType === "DOUBLE_PURCHASE",
                  ),
              )
              .reduce(
                (sum: number, dp: any) => sum + (dp.doubleRateAmount || 0),
                0,
              ) || 0;

          // Calculate paid penalties from contributions arrears (penalties paid with contributions)
          const paidPenalties =
            contributions
              .filter(
                (c: any) => c.share?.member?.id === member.id && c.arrears > 0,
              )
              .reduce((sum: number, c: any) => sum + (c.arrears || 0), 0) || 0;

          // Calculate contributed weeks (count unique weeks where member made contributions)
          const memberContributions = contributions.filter(
            (c: any) => c.share?.member?.id === member.id,
          );
          const contributedWeeks = new Set(
            memberContributions
              .filter((c: any) => c.weekId) // Only count contributions with valid weekId
              .map((c: any) => c.weekId),
          ).size;

          // Calculate share by contribution: shareAmountPerContribution * numberOfShares * contributedWeeks
          const shareByContribution =
            (shareAmountPerContribution || 0) *
            (numberOfShares || 0) *
            (contributedWeeks || 0);

          return {
            memberId: member.id,
            fullName: member.fullName,
            numberOfShares,
            totalShareAmount,
            totalContribution,
            totalPayout,
            paidDoubleRate,
            paidPenalties,
            shareByContribution,
          };
        });

        setMemberSummaries(summaries);
      }
    } catch (error) {
      console.error("Error fetching member summaries:", error);
    }
    setLoading(false);
  };

  const exportToCSV = () => {
    const todayDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    let csv = `MEMBER BENEFIT REPORT (${todayDate.toUpperCase()})\n\n`;

    csv +=
      "Member Name,Number of Shares,Total Share Amount (RWF),Total Contribution (RWF),Total Payout (RWF),Paid Double Rate (RWF),Paid Penalties (RWF),Share by Contribution (RWF)\n";
    memberSummaries.forEach((member) => {
      csv += `"${member.fullName}",${member.numberOfShares || 0},${member.totalShareAmount || 0},${member.totalContribution || 0},${member.totalPayout || 0},${member.paidDoubleRate || 0},${member.paidPenalties || 0},${member.shareByContribution || 0}\n`;
    });

    // Add total income and expenses at the bottom
    csv += `\n\nIKIMINA TOTALS\n`;
    csv += `Total Income (RWF),${totalIncome}\n`;
    csv += `Total Expenses (RWF),${totalExpenses}\n`;
    csv += `Bank Account Balance (RWF),${bankBalance}\n`;

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `member_benefit_report_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    const todayDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const totalMembers = memberSummaries.length;
    const totalShares = memberSummaries.reduce(
      (sum, m) => sum + (m.numberOfShares || 0),
      0,
    );
    const totalShareAmount = memberSummaries.reduce(
      (sum, m) => sum + (m.totalShareAmount || 0),
      0,
    );
    const totalContributions = memberSummaries.reduce(
      (sum, m) => sum + (m.totalContribution || 0),
      0,
    );
    const totalPayouts = memberSummaries.reduce(
      (sum, m) => sum + (m.totalPayout || 0),
      0,
    );
    const totalPaidDoubleRate = memberSummaries.reduce(
      (sum, m) => sum + (m.paidDoubleRate || 0),
      0,
    );
    const totalPaidPenalties = memberSummaries.reduce(
      (sum, m) => sum + (m.paidPenalties || 0),
      0,
    );
    const totalShareByContribution = memberSummaries.reduce(
      (sum, m) => sum + (m.shareByContribution || 0),
      0,
    );

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Member Benefit Report</title>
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
            font-size: 11px;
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
          .text-right {
            text-align: right;
          }
          .text-center {
            text-align: center;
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
          <h1>MEMBER BENEFIT REPORT</h1>
          <p>Generated on ${todayDate}</p>
        </div>

        <div class="section">
          <div class="section-title">Summary Statistics</div>
          <div class="summary-cards">
            <div class="summary-card">
              <div class="summary-card-title">Total Members</div>
              <div class="summary-card-value">${totalMembers}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Total Shares</div>
              <div class="summary-card-value">${totalShares}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Total Share Amount</div>
              <div class="summary-card-value">${totalShareAmount.toLocaleString()} RWF</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Total Payouts</div>
              <div class="summary-card-value">${totalPayouts.toLocaleString()} RWF</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Financial Summary</div>
          <div class="financial-summary">
            <div class="financial-item">
              <div class="financial-label">Total Share Amount</div>
              <div class="financial-value">${totalShareAmount.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Total Contributions</div>
              <div class="financial-value">${totalContributions.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Total Payouts</div>
              <div class="financial-value">${totalPayouts.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Paid Double Rate</div>
              <div class="financial-value">${totalPaidDoubleRate.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Paid Penalties</div>
              <div class="financial-value">${totalPaidPenalties.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Total Share by Contribution</div>
              <div class="financial-value">${totalShareByContribution.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Total Income</div>
              <div class="financial-value">${totalIncome.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Total Expenses</div>
              <div class="financial-value">${totalExpenses.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Bank Account Balance</div>
              <div class="financial-value">${bankBalance.toLocaleString()} RWF</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Member Breakdown</div>
          <table>
            <thead>
              <tr>
                <th>Member Name</th>
                <th class="text-center">Shares</th>
                <th class="text-right">Share Amount</th>
                <th class="text-right">Contribution</th>
                <th class="text-right">Total Payout</th>
                <th class="text-right">Paid Double Rate</th>
                <th class="text-right">Paid Penalties</th>
                <th class="text-right">Share by Contribution</th>
              </tr>
            </thead>
            <tbody>
              ${memberSummaries
                .map((member) => {
                  return `
                  <tr>
                    <td>${member.fullName}</td>
                    <td class="text-center">${member.numberOfShares || 0}</td>
                    <td class="text-right">${(member.totalShareAmount || 0).toLocaleString()}</td>
                    <td class="text-right">${(member.totalContribution || 0).toLocaleString()}</td>
                    <td class="text-right">${(member.totalPayout || 0).toLocaleString()}</td>
                    <td class="text-right">${(member.paidDoubleRate || 0).toLocaleString()}</td>
                    <td class="text-right">${(member.paidPenalties || 0).toLocaleString()}</td>
                    <td class="text-right">${(member.shareByContribution || 0).toLocaleString()}</td>
                  </tr>
                `;
                })
                .join("")}
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p>Member Benefit Report | Generated automatically from Ikimina PACE</p>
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

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Hero Header */}
        <div className="bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 rounded-2xl shadow-xl p-6 sm:p-8 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Member Benefit Report
              </h1>
              <p className="text-gray-100 mt-2">
                Comprehensive member statistics and benefits overview
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowFilterPanel(!showFilterPanel)}
                className="px-5 py-2 bg-white text-gray-600 rounded-lg hover:bg-gray-50 shadow-md transition-all flex items-center gap-2 font-medium relative"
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
                  <span className="absolute -top-2 -right-2 bg-purple-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {getActiveFilterCount()}
                  </span>
                )}
              </button>
              <button
                onClick={() => setShowProjectedShareModal(true)}
                className="px-5 py-2 bg-white text-gray-600 rounded-lg hover:bg-gray-50 shadow-md transition-all flex items-center gap-2 font-medium"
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
                    d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                  />
                </svg>
                Projected Share
              </button>
              <button
                onClick={handlePrint}
                className="px-5 py-2 bg-white text-gray-600 rounded-lg hover:bg-gray-50 shadow-md transition-all flex items-center gap-2 font-medium"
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
                onClick={exportToCSV}
                className="px-5 py-2 bg-white text-gray-600 rounded-lg hover:bg-gray-50 shadow-md transition-all flex items-center gap-2 font-medium"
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

        {/* Report Content */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600">Loading member data...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Advanced Filter Panel */}
            {showFilterPanel && (
              <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl p-6 border-2 border-purple-200 shadow-lg">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold text-purple-900">
                    Advanced Filters
                  </h3>
                  <button
                    onClick={resetFilters}
                    className="px-3 py-1 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors"
                  >
                    Reset Filters
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Search */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Search Member Name
                    </label>
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Enter member name..."
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>

                  {/* Shares Range */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Min Shares
                    </label>
                    <input
                      type="number"
                      value={filterSharesMin || ""}
                      onChange={(e) =>
                        setFilterSharesMin(Number(e.target.value) || 0)
                      }
                      placeholder="Min shares"
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Max Shares
                    </label>
                    <input
                      type="number"
                      value={filterSharesMax || ""}
                      onChange={(e) =>
                        setFilterSharesMax(Number(e.target.value) || 0)
                      }
                      placeholder="Max shares"
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>

                  {/* Contribution Range */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Min Contribution (RWF)
                    </label>
                    <input
                      type="number"
                      value={filterContributionMin || ""}
                      onChange={(e) =>
                        setFilterContributionMin(Number(e.target.value) || 0)
                      }
                      placeholder="Min contribution"
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Max Contribution (RWF)
                    </label>
                    <input
                      type="number"
                      value={filterContributionMax || ""}
                      onChange={(e) =>
                        setFilterContributionMax(Number(e.target.value) || 0)
                      }
                      placeholder="Max contribution"
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>

                  {/* Payout Range */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Min Payout (RWF)
                    </label>
                    <input
                      type="number"
                      value={filterPayoutMin || ""}
                      onChange={(e) =>
                        setFilterPayoutMin(Number(e.target.value) || 0)
                      }
                      placeholder="Min payout"
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Max Payout (RWF)
                    </label>
                    <input
                      type="number"
                      value={filterPayoutMax || ""}
                      onChange={(e) =>
                        setFilterPayoutMax(Number(e.target.value) || 0)
                      }
                      placeholder="Max payout"
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>

                  {/* Sort By */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Sort By
                    </label>
                    <select
                      value={filterSortBy}
                      onChange={(e) => setFilterSortBy(e.target.value as any)}
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    >
                      <option value="name">Member Name (A-Z)</option>
                      <option value="shares">Total Shares (High to Low)</option>
                      <option value="contribution">
                        Total Contribution (High to Low)
                      </option>
                      <option value="payout">Total Payout (High to Low)</option>
                      <option value="shareByContribution">
                        Share by Contribution (High to Low)
                      </option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Summary Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl p-6 border-2 border-blue-200 shadow-lg">
                <div className="text-xs text-blue-600 uppercase font-semibold mb-1">
                  Total Members
                </div>
                <div className="text-3xl font-bold text-gray-900">
                  {memberSummaries.length}
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 border-2 border-purple-200 shadow-lg">
                <div className="text-xs text-purple-600 uppercase font-semibold mb-1">
                  Total Shares
                </div>
                <div className="text-3xl font-bold text-gray-900">
                  {memberSummaries.reduce(
                    (sum, m) => sum + m.numberOfShares,
                    0,
                  )}
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 border-2 border-green-200 shadow-lg">
                <div className="text-xs text-green-600 uppercase font-semibold mb-1">
                  Total Share Amount
                </div>
                <div className="text-2xl font-bold text-gray-900">
                  {memberSummaries
                    .reduce((sum, m) => sum + (m.totalShareAmount || 0), 0)
                    .toLocaleString()}{" "}
                  RWF
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 border-2 border-orange-200 shadow-lg">
                <div className="text-xs text-orange-600 uppercase font-semibold mb-1">
                  Total Payouts
                </div>
                <div className="text-2xl font-bold text-gray-900">
                  {memberSummaries
                    .reduce((sum, m) => sum + (m.totalPayout || 0), 0)
                    .toLocaleString()}{" "}
                  RWF
                </div>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border border-blue-200 shadow-lg">
              <h3 className="font-semibold text-gray-800 mb-4 text-lg">
                Financial Summary
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-8 gap-4">
                <div>
                  <div className="text-xs text-gray-600 mb-1">
                    Total Share Amount
                  </div>
                  <div className="text-lg font-bold text-gray-900">
                    {memberSummaries
                      .reduce((sum, m) => sum + (m.totalShareAmount || 0), 0)
                      .toLocaleString()}{" "}
                    RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">
                    Total Contributions
                  </div>
                  <div className="text-lg font-bold text-blue-700">
                    {memberSummaries
                      .reduce((sum, m) => sum + (m.totalContribution || 0), 0)
                      .toLocaleString()}{" "}
                    RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">
                    Total Payouts
                  </div>
                  <div className="text-lg font-bold text-green-700">
                    {memberSummaries
                      .reduce((sum, m) => sum + (m.totalPayout || 0), 0)
                      .toLocaleString()}{" "}
                    RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">
                    Paid Double Rate
                  </div>
                  <div className="text-lg font-bold text-indigo-700">
                    {memberSummaries
                      .reduce((sum, m) => sum + (m.paidDoubleRate || 0), 0)
                      .toLocaleString()}{" "}
                    RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">
                    Paid Penalties
                  </div>
                  <div className="text-lg font-bold text-red-700">
                    {memberSummaries
                      .reduce((sum, m) => sum + (m.paidPenalties || 0), 0)
                      .toLocaleString()}{" "}
                    RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">
                    Total Share by Contribution
                  </div>
                  <div className="text-lg font-bold text-purple-700">
                    {memberSummaries
                      .reduce((sum, m) => sum + (m.shareByContribution || 0), 0)
                      .toLocaleString()}{" "}
                    RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Total Income</div>
                  <div className="text-lg font-bold text-teal-700">
                    {totalIncome.toLocaleString()} RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">
                    Total Expenses
                  </div>
                  <div className="text-lg font-bold text-rose-700">
                    {totalExpenses.toLocaleString()} RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Bank Balance</div>
                  <div className="text-lg font-bold text-emerald-700">
                    {bankBalance.toLocaleString()} RWF
                  </div>
                </div>
              </div>
            </div>

            {/* Member Breakdown */}
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-800 text-lg">
                  Member Breakdown
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Member Name
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Number of Shares
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Total Share Amount (RWF)
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Total Contribution (RWF)
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Total Payout (RWF)
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Paid Double Rate (RWF)
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Paid Penalties (RWF)
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Share by Contribution (RWF)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {(() => {
                      const filtered = filterMembers();
                      const totalPages = Math.ceil(
                        filtered.length / itemsPerPage,
                      );
                      const startIndex = (memberBenefitPage - 1) * itemsPerPage;
                      const endIndex = startIndex + itemsPerPage;
                      const paginatedData = filtered.slice(
                        startIndex,
                        endIndex,
                      );

                      return paginatedData.map((member, idx) => (
                        <tr
                          key={member.memberId}
                          className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}
                        >
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {member.fullName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-center font-semibold text-gray-900">
                            {member.numberOfShares}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-900">
                            {(member.totalShareAmount || 0).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-blue-600">
                            {(member.totalContribution || 0).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-green-600">
                            {(member.totalPayout || 0).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-indigo-600">
                            {(member.paidDoubleRate || 0).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-red-600">
                            {(member.paidPenalties || 0).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-purple-600">
                            {(member.shareByContribution || 0).toLocaleString()}
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
                {/* Pagination Controls */}
                {(() => {
                  const filtered = filterMembers();
                  return filtered.length > 0 ? (
                    <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
                      <span className="text-sm text-gray-600">
                        Page {memberBenefitPage} of{" "}
                        {Math.ceil(filtered.length / itemsPerPage)} (
                        {filtered.length} total)
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            setMemberBenefitPage((p) => Math.max(1, p - 1))
                          }
                          disabled={memberBenefitPage === 1}
                          className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Previous
                        </button>
                        <button
                          onClick={() =>
                            setMemberBenefitPage((p) =>
                              Math.min(
                                Math.ceil(filtered.length / itemsPerPage),
                                p + 1,
                              ),
                            )
                          }
                          disabled={
                            memberBenefitPage ===
                            Math.ceil(filtered.length / itemsPerPage)
                          }
                          className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  ) : null;
                })()}
                {memberSummaries.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    <svg
                      className="mx-auto h-12 w-12 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                    <p className="mt-4 text-lg font-medium">
                      No member data found
                    </p>
                    <p className="mt-2 text-sm">
                      Member statistics will appear here once data is available.
                    </p>
                  </div>
                )}{" "}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Projected Share Amount Modal */}
      {showProjectedShareModal &&
        (() => {
          const totalShareAmount = memberSummaries.reduce(
            (sum, m) => sum + (m.totalShareAmount || 0),
            0,
          );
          const totalPaidDoubleRate = memberSummaries.reduce(
            (sum, m) => sum + (m.paidDoubleRate || 0),
            0,
          );
          const totalPaidPenalties = memberSummaries.reduce(
            (sum, m) => sum + (m.paidPenalties || 0),
            0,
          );
          const totalShareByContribution = memberSummaries.reduce(
            (sum, m) => sum + (m.shareByContribution || 0),
            0,
          );
          const totalContributions = memberSummaries.reduce(
            (sum, m) => sum + (m.totalContribution || 0),
            0,
          );
          const totalPayouts = memberSummaries.reduce(
            (sum, m) => sum + (m.totalPayout || 0),
            0,
          );
          const totalShares = memberSummaries.reduce(
            (sum, m) => sum + (m.numberOfShares || 0),
            0,
          );

          const totalAssets =
            totalShareAmount +
            totalPaidDoubleRate +
            totalPaidPenalties +
            totalShareByContribution +
            totalIncome +
            bankBalance;
          const totalLiabilities =
            totalContributions + totalPayouts + totalExpenses;
          const netValue = totalAssets - totalLiabilities;
          const projectedShareAmount =
            totalShares > 0 ? netValue / totalShares : 0;

          return (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                <div className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 text-white p-6 rounded-t-2xl">
                  <h2 className="text-2xl font-bold">
                    📈 Projected Share Amount Calculation
                  </h2>
                  <p className="text-emerald-100 text-sm mt-1">
                    Detailed breakdown of the formula and values
                  </p>
                </div>

                <div className="p-6 space-y-6">
                  {/* Formula */}
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <h3 className="font-bold text-gray-700 mb-2">Formula:</h3>
                    <div className="text-sm text-gray-600 font-mono">
                      <div>
                        Projected Share Amount = (Total Assets - Total
                        Liabilities) / Total Shares
                      </div>
                      <div className="mt-2 text-xs">
                        Where:
                        <br />
                        • Total Assets = Total Share Amount + Paid Double Rate +
                        Paid Penalties + Total Share by Contribution + Total
                        Income + Bank Balance
                        <br />• Total Liabilities = Total Contributions + Total
                        Payouts + Total Expenses
                      </div>
                    </div>
                  </div>

                  {/* Assets */}
                  <div>
                    <h3 className="font-bold text-emerald-700 mb-3 text-lg">
                      Assets (Positive Values)
                    </h3>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                        <span className="text-gray-700">
                          Total Share Amount
                        </span>
                        <span className="font-semibold text-emerald-700">
                          {totalShareAmount.toLocaleString()} RWF
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                        <span className="text-gray-700">Paid Double Rate</span>
                        <span className="font-semibold text-emerald-700">
                          {totalPaidDoubleRate.toLocaleString()} RWF
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                        <span className="text-gray-700">Paid Penalties</span>
                        <span className="font-semibold text-emerald-700">
                          {totalPaidPenalties.toLocaleString()} RWF
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                        <span className="text-gray-700">
                          Total Share by Contribution
                        </span>
                        <span className="font-semibold text-emerald-700">
                          {totalShareByContribution.toLocaleString()} RWF
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                        <span className="text-gray-700">Total Income</span>
                        <span className="font-semibold text-emerald-700">
                          {totalIncome.toLocaleString()} RWF
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                        <span className="text-gray-700">Bank Balance</span>
                        <span className="font-semibold text-emerald-700">
                          {bankBalance.toLocaleString()} RWF
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-emerald-100 rounded-lg border-2 border-emerald-300">
                        <span className="font-bold text-gray-800">
                          Total Assets
                        </span>
                        <span className="font-bold text-emerald-800 text-lg">
                          {totalAssets.toLocaleString()} RWF
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Liabilities */}
                  <div>
                    <h3 className="font-bold text-red-700 mb-3 text-lg">
                      Liabilities (Negative Values)
                    </h3>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                        <span className="text-gray-700">
                          Total Contributions
                        </span>
                        <span className="font-semibold text-red-700">
                          {totalContributions.toLocaleString()} RWF
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                        <span className="text-gray-700">Total Payouts</span>
                        <span className="font-semibold text-red-700">
                          {totalPayouts.toLocaleString()} RWF
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                        <span className="text-gray-700">Total Expenses</span>
                        <span className="font-semibold text-red-700">
                          {totalExpenses.toLocaleString()} RWF
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-red-100 rounded-lg border-2 border-red-300">
                        <span className="font-bold text-gray-800">
                          Total Liabilities
                        </span>
                        <span className="font-bold text-red-800 text-lg">
                          {totalLiabilities.toLocaleString()} RWF
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Net Value */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border-2 border-blue-300">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-gray-800 text-lg">
                        Net Value (Assets - Liabilities)
                      </span>
                      <span className="font-bold text-blue-800 text-xl">
                        {netValue.toLocaleString()} RWF
                      </span>
                    </div>
                  </div>

                  {/* Total Shares */}
                  <div className="bg-purple-50 rounded-lg p-4 border-2 border-purple-300">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-gray-800 text-lg">
                        Total Shares
                      </span>
                      <span className="font-bold text-purple-800 text-xl">
                        {totalShares.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Final Result */}
                  <div className="bg-gradient-to-r from-emerald-100 to-teal-100 rounded-xl p-6 border-4 border-emerald-400 shadow-lg">
                    <div className="text-center">
                      <div className="text-sm text-emerald-700 uppercase font-bold mb-2 tracking-wide">
                        Projected Share Amount
                      </div>
                      <div className="text-4xl font-bold text-emerald-900 mb-2">
                        {projectedShareAmount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        RWF
                      </div>
                      <div className="text-xs text-emerald-600">
                        Per share value projection
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-b-2xl flex justify-end">
                  <button
                    onClick={() => setShowProjectedShareModal(false)}
                    className="bg-gray-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-gray-700 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
    </DashboardLayout>
  );
}
