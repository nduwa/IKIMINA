"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import DashboardLayout from "@/components/DashboardLayout";
import { ikiminaMenuItems } from "@/lib/ikimina-menu";
import { ProjectedShareModal } from "@/components/IKIMINA/member-benefit";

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
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  const ikiminaId = session?.user?.ikiminaId;

  useEffect(() => {
    fetchMemberSummaries();
  }, [ikiminaId]);

  const fetchMemberSummaries = async () => {
    if (!ikiminaId) return;
    setLoading(true);
    try {
      const [membersRes, sharesRes, contributionsRes, payoutsRes, shareAmountsRes, doublePurchasesRes, penaltiesRes, revexRes, cyclesRes, ikiminaRes] = await Promise.all([
        fetch(`/api/members?ikiminaId=${ikiminaId}`),
        fetch(`/api/shares?ikiminaId=${ikiminaId}`),
        fetch(`/api/contributions?ikiminaId=${ikiminaId}`),
        fetch(`/api/payouts`),
        fetch(`/api/share-amounts?ikiminaId=${ikiminaId}`),
        fetch(`/api/double-purchases?ikiminaId=${ikiminaId}`),
        fetch(`/api/penalties?ikiminaId=${ikiminaId}`),
        fetch(`/api/revex?ikiminaId=${ikiminaId}`),
        fetch(`/api/cycles?current=true`),
        fetch(`/api/ikimina/${ikiminaId}`)
      ]);

      if (membersRes.ok && sharesRes.ok && contributionsRes.ok && payoutsRes.ok && shareAmountsRes.ok) {
        const members = await membersRes.json();
        const shares = await sharesRes.json();
        const contributions = await contributionsRes.json();
        const payouts = await payoutsRes.json();
        const shareAmounts = await shareAmountsRes.json();
        const doublePurchases = doublePurchasesRes.ok ? await doublePurchasesRes.json() : [];
        const penalties = penaltiesRes.ok ? await penaltiesRes.json() : [];
        const revexEntries = revexRes.ok ? await revexRes.json() : [];
        const cycles = cyclesRes.ok ? await cyclesRes.json() : [];
        const ikiminaSettings = ikiminaRes.ok ? await ikiminaRes.json() : null;
        
        // Get shareAmountPerContribution from settings
        const shareAmountPerContribution = ikiminaSettings?.shareAmountPerContribution || 0;

        // Calculate total income and expenses for entire ikimina
        const ikiminaIncome = revexEntries
          .filter((r: any) => r.type === 'INCOME')
          .reduce((sum: number, r: any) => sum + (r.amount || 0), 0);
        
        const ikiminaExpenses = revexEntries
          .filter((r: any) => r.type === 'EXPENSE')
          .reduce((sum: number, r: any) => sum + (r.amount || 0), 0);
        
        // Get bank balance from active cycle
        const activeCycle = cycles.find((c: any) => c.isActive) || cycles[0];
        const cycleBankBalance = activeCycle?.bankBalance || 0;
        
        setTotalIncome(ikiminaIncome);
        setTotalExpenses(ikiminaExpenses);
        setBankBalance(cycleBankBalance);

        // Get active configured share amount
        const activeShareAmount = shareAmounts.find((sa: any) => sa.isActive && sa.isDefault) 
          || shareAmounts.find((sa: any) => sa.isActive) 
          || { amount: 0 };

        const summaries: MemberSummary[] = members.map((member: any) => {
          // Get all shares for this member
          const memberShares = shares.filter((s: any) => s.member?.id === member.id);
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
          const paidDoubleRate = doublePurchases
            .filter((dp: any) => 
              dp.share?.member?.id === member.id && 
              dp.status === 'APPROVED' &&
              dp.doubleRateAmount &&
              // Check if there's a payout for this share (indicating it's been paid out)
              payouts.some((p: any) => p.share?.id === dp.share.id && p.payoutType === 'DOUBLE_PURCHASE')
            )
            .reduce((sum: number, dp: any) => sum + (dp.doubleRateAmount || 0), 0) || 0;

          // Calculate paid penalties from contributions arrears (penalties paid with contributions)
          const paidPenalties = contributions
            .filter((c: any) => 
              c.share?.member?.id === member.id && 
              c.arrears > 0
            )
            .reduce((sum: number, c: any) => sum + (c.arrears || 0), 0) || 0;

          // Calculate contributed weeks (count unique weeks where member made contributions)
          const memberContributions = contributions.filter((c: any) => c.share?.member?.id === member.id);
          const contributedWeeks = new Set(
            memberContributions
              .filter((c: any) => c.weekId) // Only count contributions with valid weekId
              .map((c: any) => c.weekId)
          ).size;

          // Calculate share by contribution: shareAmountPerContribution * numberOfShares * contributedWeeks
          const shareByContribution = (shareAmountPerContribution || 0) * (numberOfShares || 0) * (contributedWeeks || 0);

          return {
            memberId: member.id,
            fullName: member.fullName,
            numberOfShares,
            totalShareAmount,
            totalContribution,
            totalPayout,
            paidDoubleRate,
            paidPenalties,
            shareByContribution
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
    const todayDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    
    let csv = `MEMBER BENEFIT REPORT (${todayDate.toUpperCase()})\n\n`;
    
    csv += 'Member Name,Number of Shares,Total Share Amount (RWF),Total Contribution (RWF),Total Payout (RWF),Paid Double Rate (RWF),Paid Penalties (RWF),Share by Contribution (RWF)\n';
    memberSummaries.forEach(member => {
      csv += `"${member.fullName}",${member.numberOfShares || 0},${member.totalShareAmount || 0},${member.totalContribution || 0},${member.totalPayout || 0},${member.paidDoubleRate || 0},${member.paidPenalties || 0},${member.shareByContribution || 0}\n`;
    });
    
    // Add total income and expenses at the bottom
    csv += `\n\nIKIMINA TOTALS\n`;
    csv += `Total Income (RWF),${totalIncome}\n`;
    csv += `Total Expenses (RWF),${totalExpenses}\n`;
    csv += `Bank Account Balance (RWF),${bankBalance}\n`;
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `member_benefit_report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    const todayDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    
    const totalMembers = memberSummaries.length;
    const totalShares = memberSummaries.reduce((sum, m) => sum + (m.numberOfShares || 0), 0);
    const totalShareAmount = memberSummaries.reduce((sum, m) => sum + (m.totalShareAmount || 0), 0);
    const totalContributions = memberSummaries.reduce((sum, m) => sum + (m.totalContribution || 0), 0);
    const totalPayouts = memberSummaries.reduce((sum, m) => sum + (m.totalPayout || 0), 0);
    const totalPaidDoubleRate = memberSummaries.reduce((sum, m) => sum + (m.paidDoubleRate || 0), 0);
    const totalPaidPenalties = memberSummaries.reduce((sum, m) => sum + (m.paidPenalties || 0), 0);
    const totalShareByContribution = memberSummaries.reduce((sum, m) => sum + (m.shareByContribution || 0), 0);
    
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
              ${memberSummaries.map(member => {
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
              }).join('')}
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p>Member Benefit Report | Generated automatically from Ikimina PACE</p>
        </div>
      </body>
      </html>
    `;
    
    const printWindow = window.open('', '_blank');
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
        {/* Hero Header with integrated Cycle/Week Banner */}
        <div className="bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 rounded-2xl shadow-xl p-4 sm:p-6 mb-6">
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
            {/* Left Side - Title and Description */}
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white">Member Benefit Report</h1>
              <p className="text-gray-300 text-sm sm:text-base mt-1">Comprehensive member statistics and benefits overview</p>
              
              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 sm:gap-3 mt-3 sm:mt-4">
                <button
                  onClick={() => setShowProjectedShareModal(true)}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-white text-gray-600 rounded-lg hover:bg-gray-50 shadow-md transition-all flex items-center gap-1.5 sm:gap-2 font-medium text-xs sm:text-sm"
                >
                  <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span className="hidden sm:inline">Projected Share</span>
                  <span className="sm:hidden">Project</span>
                </button>
                <button
                  onClick={handlePrint}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-white text-gray-600 rounded-lg hover:bg-gray-50 shadow-md transition-all flex items-center gap-1.5 sm:gap-2 font-medium text-xs sm:text-sm"
                >
                  <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Print
                </button>
                <button
                  onClick={exportToCSV}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-white text-gray-600 rounded-lg hover:bg-gray-50 shadow-md transition-all flex items-center gap-1.5 sm:gap-2 font-medium text-xs sm:text-sm"
                >
                  <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Export
                </button>
              </div>
            </div>
            
            {/* Right Side - Cycle and Week Banner */}
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Current Cycle */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 sm:p-4 border border-white/20">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 bg-blue-500/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-400 font-medium">Current Cycle</p>
                    <p className="text-base sm:text-lg font-bold text-white">Cycle #2</p>
                    <p className="text-xs text-gray-300 truncate">Dec 13 - Dec 12, 2026</p>
                  </div>
                </div>
              </div>

              {/* Current Week */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 sm:p-4 border border-white/20">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 bg-green-500/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-green-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-400 font-medium">Current Week</p>
                    <p className="text-base sm:text-lg font-bold text-white">Week 9</p>
                    <p className="text-xs text-gray-300 truncate">Feb 3 - Feb 9</p>
                  </div>
                </div>
              </div>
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
            {/* Summary Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl p-6 border-2 border-blue-200 shadow-lg">
                <div className="text-xs text-blue-600 uppercase font-semibold mb-1">Total Members</div>
                <div className="text-3xl font-bold text-gray-900">{memberSummaries.length}</div>
              </div>
              <div className="bg-white rounded-xl p-6 border-2 border-purple-200 shadow-lg">
                <div className="text-xs text-purple-600 uppercase font-semibold mb-1">Total Shares</div>
                <div className="text-3xl font-bold text-gray-900">
                  {memberSummaries.reduce((sum, m) => sum + m.numberOfShares, 0)}
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 border-2 border-green-200 shadow-lg">
                <div className="text-xs text-green-600 uppercase font-semibold mb-1">Total Share Amount</div>
                <div className="text-2xl font-bold text-gray-900">
                  {memberSummaries.reduce((sum, m) => sum + (m.totalShareAmount || 0), 0).toLocaleString()} RWF
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 border-2 border-orange-200 shadow-lg">
                <div className="text-xs text-orange-600 uppercase font-semibold mb-1">Total Payouts</div>
                <div className="text-2xl font-bold text-gray-900">
                  {memberSummaries.reduce((sum, m) => sum + (m.totalPayout || 0), 0).toLocaleString()} RWF
                </div>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border border-blue-200 shadow-lg">
              <h3 className="font-semibold text-gray-800 mb-4 text-lg">Financial Summary</h3>
              <div className="grid grid-cols-2 md:grid-cols-8 gap-4">
                <div>
                  <div className="text-xs text-gray-600 mb-1">Total Share Amount</div>
                  <div className="text-lg font-bold text-gray-900">
                    {memberSummaries.reduce((sum, m) => sum + (m.totalShareAmount || 0), 0).toLocaleString()} RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Total Contributions</div>
                  <div className="text-lg font-bold text-blue-700">
                    {memberSummaries.reduce((sum, m) => sum + (m.totalContribution || 0), 0).toLocaleString()} RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Total Payouts</div>
                  <div className="text-lg font-bold text-green-700">
                    {memberSummaries.reduce((sum, m) => sum + (m.totalPayout || 0), 0).toLocaleString()} RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Paid Double Rate</div>
                  <div className="text-lg font-bold text-indigo-700">
                    {memberSummaries.reduce((sum, m) => sum + (m.paidDoubleRate || 0), 0).toLocaleString()} RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Paid Penalties</div>
                  <div className="text-lg font-bold text-red-700">
                    {memberSummaries.reduce((sum, m) => sum + (m.paidPenalties || 0), 0).toLocaleString()} RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Total Share by Contribution</div>
                  <div className="text-lg font-bold text-purple-700">
                    {memberSummaries.reduce((sum, m) => sum + (m.shareByContribution || 0), 0).toLocaleString()} RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Total Income</div>
                  <div className="text-lg font-bold text-teal-700">
                    {totalIncome.toLocaleString()} RWF
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Total Expenses</div>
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
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-4 sm:px-6 py-4 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h3 className="font-semibold text-gray-800 text-lg">Member Breakdown</h3>
                <div className="text-sm text-gray-600">
                  Showing {((currentPage - 1) * recordsPerPage) + 1} - {Math.min(currentPage * recordsPerPage, memberSummaries.length)} of {memberSummaries.length} members
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-[10px] sm:text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Member Name
                      </th>
                      <th className="px-3 sm:px-6 py-3 sm:py-4 text-center text-[10px] sm:text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Shares
                      </th>
                      <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-[10px] sm:text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Share Amt
                      </th>
                      <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-[10px] sm:text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Contribution
                      </th>
                      <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-[10px] sm:text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Payout
                      </th>
                      <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-[10px] sm:text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Double Rate
                      </th>
                      <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-[10px] sm:text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Penalties
                      </th>
                      <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-[10px] sm:text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Share by Contrib
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {memberSummaries
                      .slice((currentPage - 1) * recordsPerPage, currentPage * recordsPerPage)
                      .map((member, idx) => (
                      <tr key={member.memberId} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm font-medium text-gray-900">
                          {member.fullName}
                        </td>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-center font-semibold text-gray-900">
                          {member.numberOfShares}
                        </td>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-right font-medium text-gray-900">
                          {(member.totalShareAmount || 0).toLocaleString()}
                        </td>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-right font-medium text-blue-600">
                          {(member.totalContribution || 0).toLocaleString()}
                        </td>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-right font-medium text-green-600">
                          {(member.totalPayout || 0).toLocaleString()}
                        </td>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-right font-medium text-indigo-600">
                          {(member.paidDoubleRate || 0).toLocaleString()}
                        </td>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-right font-medium text-red-600">
                          {(member.paidPenalties || 0).toLocaleString()}
                        </td>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-right font-medium text-purple-600">
                          {(member.shareByContribution || 0).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {memberSummaries.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <p className="mt-4 text-lg font-medium">No member data found</p>
                    <p className="mt-2 text-sm">Member statistics will appear here once data is available.</p>
                  </div>
                )}
              </div>
              
              {/* Pagination */}
              {memberSummaries.length > recordsPerPage && (
                <div className="bg-gray-50 px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-xs sm:text-sm text-gray-600">
                    Page {currentPage} of {Math.ceil(memberSummaries.length / recordsPerPage)}
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2">
                    <button
                      onClick={() => setCurrentPage(1)}
                      disabled={currentPage === 1}
                      className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      First
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    
                    {/* Page Numbers */}
                    <div className="hidden sm:flex items-center gap-1">
                      {Array.from({ length: Math.ceil(memberSummaries.length / recordsPerPage) }, (_, i) => i + 1)
                        .filter(page => {
                          const totalPages = Math.ceil(memberSummaries.length / recordsPerPage);
                          if (totalPages <= 5) return true;
                          if (page === 1 || page === totalPages) return true;
                          if (Math.abs(page - currentPage) <= 1) return true;
                          return false;
                        })
                        .map((page, idx, arr) => (
                          <React.Fragment key={page}>
                            {idx > 0 && arr[idx - 1] !== page - 1 && (
                              <span className="px-1 text-gray-400">...</span>
                            )}
                            <button
                              onClick={() => setCurrentPage(page)}
                              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                                currentPage === page
                                  ? 'bg-gray-700 text-white'
                                  : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                              }`}
                            >
                              {page}
                            </button>
                          </React.Fragment>
                        ))}
                    </div>
                    
                    {/* Mobile page indicator */}
                    <span className="sm:hidden px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 rounded-lg">
                      {currentPage} / {Math.ceil(memberSummaries.length / recordsPerPage)}
                    </span>
                    
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(memberSummaries.length / recordsPerPage)))}
                      disabled={currentPage === Math.ceil(memberSummaries.length / recordsPerPage)}
                      className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setCurrentPage(Math.ceil(memberSummaries.length / recordsPerPage))}
                      disabled={currentPage === Math.ceil(memberSummaries.length / recordsPerPage)}
                      className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Last
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Projected Share Amount Modal */}
      <ProjectedShareModal
        isOpen={showProjectedShareModal}
        onClose={() => setShowProjectedShareModal(false)}
        memberSummaries={memberSummaries}
        totalIncome={totalIncome}
        totalExpenses={totalExpenses}
        bankBalance={bankBalance}
      />
    </DashboardLayout>
  );
}
