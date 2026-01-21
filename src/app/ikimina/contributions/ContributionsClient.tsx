"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { ikiminaMenuItems } from "@/lib/ikimina-menu";
import { showSuccess, showError } from "@/lib/toast";
import * as XLSX from "xlsx";

interface Cycle {
  id: string;
  cycleNumber: number;
  startDate: string;
  endDate: string;
  isCompleted: boolean;
  isLocked: boolean;
}

interface Member {
  id: string;
  fullName: string;
  phone: string;
  shareCount: number;
  shares: Share[];
}

interface Share {
  id: string;
  shareNumber: number;
  member: {
    id: string;
    fullName: string;
    phone: string;
  } | null;
}

interface Contribution {
  id: string;
  amount: number;
  paidAt: string;
  isLate: boolean;
  arrears: number;
  share: Share;
  cycle: {
    id: string;
    cycleNumber: number;
  };
  week?: {
    id: string;
    weekNumber: number;
    startDate: string;
    endDate: string;
  } | null;
}

export default function ContributionsClient() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);

  // Data state
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [shares, setShares] = useState<Share[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [contributionAmountPerShare, setContributionAmountPerShare] =
    useState<number>(20000);
  const [cycleFrequency, setCycleFrequency] = useState<"WEEKLY" | "MONTHLY">(
    "WEEKLY",
  );
  const [lateFeeBeforePayout, setLateFeeBeforePayout] = useState<number>(0);
  const [lateFeeAfterPayout, setLateFeeAfterPayout] = useState<number>(0);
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

  // Modal state
  const [showContributionModal, setShowContributionModal] = useState(false);
  const [showMemberDetailsModal, setShowMemberDetailsModal] = useState(false);
  const [selectedMemberForDetails, setSelectedMemberForDetails] =
    useState<Member | null>(null);
  const [showSharesListModal, setShowSharesListModal] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [selectedCycleId, setSelectedCycleId] = useState("");
  const [selectedWeekId, setSelectedWeekId] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [expectedAmount, setExpectedAmount] = useState<number>(0);
  const [isLate, setIsLate] = useState(false);
  const [arrears, setArrears] = useState<number>(0);

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteContributionIds, setDeleteContributionIds] = useState<string[]>(
    [],
  );

  // Report modal state
  const [showReportModal, setShowReportModal] = useState(false);

  // Filter state
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<
    "all" | "on-time" | "late"
  >("all");
  const [filterCycleId, setFilterCycleId] = useState<string>("");
  const [filterWeekId, setFilterWeekId] = useState<string>("");
  const [filterDateFrom, setFilterDateFrom] = useState<string>("");
  const [filterDateTo, setFilterDateTo] = useState<string>("");
  const [filterAmountMin, setFilterAmountMin] = useState<string>("");
  const [filterAmountMax, setFilterAmountMax] = useState<string>("");
  const [filterArrearsMin, setFilterArrearsMin] = useState<string>("");
  const [filterArrearsMax, setFilterArrearsMax] = useState<string>("");
  const [filterHasPenalty, setFilterHasPenalty] = useState<
    "all" | "yes" | "no"
  >("all");
  const [filterSortBy, setFilterSortBy] = useState<
    | "date-desc"
    | "date-asc"
    | "amount-desc"
    | "amount-asc"
    | "name-asc"
    | "name-desc"
  >("date-desc");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Filter utility function
  const filterContributions = () => {
    let filtered = [...contributions];

    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((c) => {
        const memberName = c.share.member?.fullName?.toLowerCase() || "";
        const memberPhone = c.share.member?.phone?.toLowerCase() || "";
        const shareNumber = c.share.shareNumber.toString();
        return (
          memberName.includes(term) ||
          memberPhone.includes(term) ||
          shareNumber.includes(term)
        );
      });
    }

    // Payment status filter
    if (filterPaymentStatus === "on-time") {
      filtered = filtered.filter((c) => !c.isLate);
    } else if (filterPaymentStatus === "late") {
      filtered = filtered.filter((c) => c.isLate);
    }

    // Cycle filter
    if (filterCycleId) {
      filtered = filtered.filter((c) => c.cycle.id === filterCycleId);
    }

    // Week filter
    if (filterWeekId) {
      filtered = filtered.filter((c) => c.week?.id === filterWeekId);
    }

    // Date range filter
    if (filterDateFrom) {
      const fromDate = new Date(filterDateFrom);
      filtered = filtered.filter((c) => new Date(c.paidAt) >= fromDate);
    }
    if (filterDateTo) {
      const toDate = new Date(filterDateTo);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter((c) => new Date(c.paidAt) <= toDate);
    }

    // Amount range filter
    if (filterAmountMin) {
      const minAmount = parseFloat(filterAmountMin);
      filtered = filtered.filter((c) => c.amount >= minAmount);
    }
    if (filterAmountMax) {
      const maxAmount = parseFloat(filterAmountMax);
      filtered = filtered.filter((c) => c.amount <= maxAmount);
    }

    // Arrears range filter
    if (filterArrearsMin) {
      const minArrears = parseFloat(filterArrearsMin);
      filtered = filtered.filter((c) => c.arrears >= minArrears);
    }
    if (filterArrearsMax) {
      const maxArrears = parseFloat(filterArrearsMax);
      filtered = filtered.filter((c) => c.arrears <= maxArrears);
    }

    // Penalty filter
    if (filterHasPenalty === "yes") {
      filtered = filtered.filter((c) => c.isLate && c.arrears > 0);
    } else if (filterHasPenalty === "no") {
      filtered = filtered.filter((c) => !(c.isLate && c.arrears > 0));
    }

    // Sorting
    switch (filterSortBy) {
      case "date-asc":
        filtered.sort(
          (a, b) => new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime(),
        );
        break;
      case "date-desc":
        filtered.sort(
          (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime(),
        );
        break;
      case "amount-asc":
        filtered.sort((a, b) => a.amount - b.amount);
        break;
      case "amount-desc":
        filtered.sort((a, b) => b.amount - a.amount);
        break;
      case "name-asc":
        filtered.sort((a, b) =>
          (a.share.member?.fullName || "").localeCompare(
            b.share.member?.fullName || "",
          ),
        );
        break;
      case "name-desc":
        filtered.sort((a, b) =>
          (b.share.member?.fullName || "").localeCompare(
            a.share.member?.fullName || "",
          ),
        );
        break;
    }

    return filtered;
  };

  // Count active filters
  const getActiveFilterCount = () => {
    let count = 0;
    if (searchTerm.trim()) count++;
    if (filterPaymentStatus !== "all") count++;
    if (filterCycleId) count++;
    if (filterWeekId) count++;
    if (filterDateFrom) count++;
    if (filterDateTo) count++;
    if (filterAmountMin) count++;
    if (filterAmountMax) count++;
    if (filterArrearsMin) count++;
    if (filterArrearsMax) count++;
    if (filterHasPenalty !== "all") count++;
    return count;
  };

  // Reset filters
  const resetFilters = () => {
    setSearchTerm("");
    setFilterPaymentStatus("all");
    setFilterCycleId("");
    setFilterWeekId("");
    setFilterDateFrom("");
    setFilterDateTo("");
    setFilterAmountMin("");
    setFilterAmountMax("");
    setFilterArrearsMin("");
    setFilterArrearsMax("");
    setFilterHasPenalty("all");
    setFilterSortBy("date-desc");
    setCurrentPage(1);
  };

  useEffect(() => {
    fetchData();
    fetchIKIMINASettings();
    fetchActiveCycle();
  }, []);

  const fetchIKIMINASettings = async () => {
    if (!session?.user?.ikiminaId) return;

    try {
      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`);
      if (response.ok) {
        const data = await response.json();
        setContributionAmountPerShare(data.contributionAmount || 20000);
        setCycleFrequency(data.cycleFrequency || "WEEKLY");
        setLateFeeBeforePayout(data.lateFeeBeforePayout || 0);
        setLateFeeAfterPayout(data.lateFeeAfterPayout || 0);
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

  useEffect(() => {
    if (selectedMemberId) {
      const member = members.find((m) => m.id === selectedMemberId);
      if (member) {
        const expected = member.shareCount * contributionAmountPerShare;
        setExpectedAmount(expected);
        setAmount(expected);
      }
    } else {
      setExpectedAmount(0);
      setAmount(0);
    }
  }, [selectedMemberId, members, contributionAmountPerShare]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [cyclesRes, sharesRes, contributionsRes, payoutsRes] =
        await Promise.all([
          fetch("/api/cycles"),
          fetch(`/api/shares?ikiminaId=${session?.user?.ikiminaId}`),
          fetch("/api/contributions"),
          fetch(`/api/payouts?ikiminaId=${session?.user?.ikiminaId}`),
        ]);

      if (cyclesRes.ok) {
        const cyclesData = await cyclesRes.json();
        setCycles(cyclesData.cycles || []);
      }

      if (sharesRes.ok) {
        const sharesData = await sharesRes.json();
        setShares(sharesData);

        const memberMap = new Map<string, Member>();
        sharesData.forEach((share: Share) => {
          if (share.member) {
            const memberId = share.member.id;
            if (!memberMap.has(memberId)) {
              memberMap.set(memberId, {
                id: memberId,
                fullName: share.member.fullName,
                phone: share.member.phone,
                shareCount: 0,
                shares: [],
              });
            }
            const member = memberMap.get(memberId)!;
            member.shareCount++;
            member.shares.push(share);
          }
        });
        setMembers(Array.from(memberMap.values()));
      }

      if (contributionsRes.ok) setContributions(await contributionsRes.json());
      if (payoutsRes.ok) setPayouts(await payoutsRes.json());
    } catch (error) {
      console.error("Error fetching data:", error);
      showError("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleRecordContribution = async () => {
    try {
      setLoading(true);

      const member = members.find((m) => m.id === selectedMemberId);
      if (!member) {
        throw new Error("Member not found");
      }

      if (member.shares.length === 0) {
        throw new Error("Member has no shares");
      }

      // Fetch payouts to check if shares have been paid out in the current cycle
      const payoutsResponse = await fetch(
        `/api/payouts?ikiminaId=${session?.user?.ikiminaId}`,
      );
      const payoutsData = payoutsResponse.ok
        ? await payoutsResponse.json()
        : [];

      const shortfall = expectedAmount - amount;
      const amountPerShare = amount / member.shareCount;

      // Get selected week details to calculate how many weeks late
      const selectedWeek = weeks.find((w) => w.id === selectedWeekId);

      const contributionPromises = member.shares.map((share) => {
        // Check if this share has been paid out in the selected cycle (normal or double purchase)
        const hasPayout = payoutsData.some(
          (p: any) =>
            p.share?.id === share.id && p.cycle?.id === selectedCycleId,
        );

        // Automatically mark as late if member has been paid out
        const isActuallyLate = isLate || hasPayout;

        // Apply late fee if marked as late OR if member has been paid out
        // Calculate penalty based on how many weeks late (currentWeek - selectedWeek)
        let lateFeePerShare = 0;
        if (isActuallyLate && selectedWeek && currentWeek) {
          const weeksLate = currentWeek.weekNumber - selectedWeek.weekNumber;
          const lateFeeRate = hasPayout
            ? lateFeeAfterPayout
            : lateFeeBeforePayout;
          lateFeePerShare = weeksLate * lateFeeRate;
        }

        // Total arrears = shortfall + accumulated late fee
        const totalArrearsPerShare =
          (shortfall > 0 ? shortfall / member.shareCount : 0) + lateFeePerShare;

        return fetch("/api/contributions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareId: share.id,
            cycleId: selectedCycleId,
            weekId: selectedWeekId || null,
            amount: amountPerShare,
            isLate: isActuallyLate, // Automatically true if paid out
            arrears: totalArrearsPerShare,
          }),
        });
      });

      const responses = await Promise.all(contributionPromises);

      const failedResponses = responses.filter((r) => !r.ok);
      if (failedResponses.length > 0) {
        const error = await failedResponses[0].json();
        throw new Error(error.error || "Failed to record contribution");
      }

      showSuccess("Contribution recorded successfully");
      setShowContributionModal(false);
      resetContributionForm();
      setCurrentPage(1); // Reset to first page after adding new contribution
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleShowMemberDetails = (memberId: string) => {
    const member = members.find((m) => m.id === memberId);
    if (member) {
      setSelectedMemberForDetails(member);
      setShowMemberDetailsModal(true);
    }
  };

  const openDeleteModal = (contributionIds: string[]) => {
    setDeleteContributionIds(contributionIds);
    setDeleteReason("");
    setShowDeleteModal(true);
  };

  const handleDeleteContributionGroup = async () => {
    try {
      if (!deleteReason.trim()) {
        showError("Please provide a reason for deletion");
        return;
      }

      setLoading(true);

      const deletePromises = deleteContributionIds.map((id) =>
        fetch(`/api/contributions/${id}`, {
          method: "DELETE",
        }),
      );

      const responses = await Promise.all(deletePromises);
      const failedResponses = responses.filter((r) => !r.ok);

      if (failedResponses.length > 0) {
        throw new Error(
          `Failed to delete ${failedResponses.length} contribution(s)`,
        );
      }

      showSuccess(
        `Successfully deleted ${deleteContributionIds.length} contribution(s). Reason: ${deleteReason}`,
      );
      setShowDeleteModal(false);
      setDeleteReason("");
      setDeleteContributionIds([]);
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetContributionForm = () => {
    setSelectedMemberId("");
    setAmount(0);
    setExpectedAmount(0);
    setIsLate(false);
    setArrears(0);

    if (activeCycle) {
      setSelectedCycleId(activeCycle.id);
    }
    const currentWeekInList = weeks.find((w) => w.isCurrent);
    if (currentWeekInList) {
      setSelectedWeekId(currentWeekInList.id);
    }
  };

  const generateContributionReport = () => {
    // Calculate summary statistics
    const totalContributions = contributions.length;
    const onTimeContributions = contributions.filter((c) => !c.isLate).length;
    const lateContributions = contributions.filter((c) => c.isLate).length;
    const totalAmount = contributions.reduce((sum, c) => sum + c.amount, 0);
    const totalArrears = contributions.reduce((sum, c) => sum + c.arrears, 0);

    // Calculate amounts for on-time and late contributions
    const onTimeAmount = contributions
      .filter((c) => !c.isLate)
      .reduce((sum, c) => sum + c.amount, 0);
    const lateAmount = contributions
      .filter((c) => c.isLate)
      .reduce((sum, c) => sum + c.amount, 0);

    // Calculate total penalties (late fees paid)
    let totalPenalties = 0;
    contributions.forEach((c) => {
      if (c.isLate && c.arrears > 0) {
        const shortfall = Math.max(0, contributionAmountPerShare - c.amount);
        const lateFee = c.arrears - shortfall;
        if (lateFee > 0) {
          totalPenalties += lateFee;
        }
      }
    });

    // Group contributions by member
    const memberStats = new Map<
      string,
      {
        memberName: string;
        totalContributions: number;
        onTimeCount: number;
        lateCount: number;
        totalAmount: number;
        totalArrears: number;
        totalPenalties: number;
        totalPenaltiesDue: number;
        shares: number;
        weeks: Set<number>;
      }
    >();

    contributions.forEach((contribution) => {
      const memberId = contribution.share.member?.id || "unassigned";
      const memberName = contribution.share.member?.fullName || "Unassigned";

      if (!memberStats.has(memberId)) {
        const member = members.find((m) => m.id === memberId);
        memberStats.set(memberId, {
          memberName,
          totalContributions: 0,
          onTimeCount: 0,
          lateCount: 0,
          totalAmount: 0,
          totalArrears: 0,
          totalPenalties: 0,
          totalPenaltiesDue: 0,
          shares: member?.shareCount || 0,
          weeks: new Set<number>(),
        });
      }

      const stats = memberStats.get(memberId)!;
      stats.totalContributions++;
      if (contribution.isLate) {
        stats.lateCount++;
      } else {
        stats.onTimeCount++;
      }
      stats.totalAmount += contribution.amount;
      stats.totalArrears += contribution.arrears;

      // Calculate penalties (late fees) for this contribution
      if (contribution.isLate && contribution.arrears > 0) {
        const shortfall = Math.max(
          0,
          contributionAmountPerShare - contribution.amount,
        );
        const lateFee = contribution.arrears - shortfall;
        if (lateFee > 0) {
          stats.totalPenalties += lateFee;
        }
      }

      if (contribution.week?.weekNumber) {
        stats.weeks.add(contribution.week.weekNumber);
      }
    });

    // Calculate actual current arrears for each member
    if (currentWeek && activeCycle) {
      memberStats.forEach((stats, memberId) => {
        const memberContribs = contributions.filter(
          (c) =>
            (c.share.member?.id || "unassigned") === memberId &&
            c.cycle.id === activeCycle.id,
        );
        const contributedWeeks = new Set(
          memberContribs.map((c) => c.week?.weekNumber).filter((w) => w),
        );
        let arrearsAmount = 0;

        // Calculate arrears from missing past weeks
        let missingWeeks = 0;
        for (let i = 1; i < currentWeek.weekNumber; i++) {
          if (!contributedWeeks.has(i)) missingWeeks++;
        }
        arrearsAmount =
          missingWeeks * contributionAmountPerShare * stats.shares;

        // Add remaining balance from partial payment in current week
        const currentWeekContribs = memberContribs.filter(
          (c) => c.week?.weekNumber === currentWeek.weekNumber,
        );
        const currentWeekTotal = currentWeekContribs.reduce(
          (sum, c) => sum + c.amount,
          0,
        );
        const expectedForCurrentWeek =
          contributionAmountPerShare * stats.shares;
        if (currentWeekTotal > 0 && currentWeekTotal < expectedForCurrentWeek) {
          arrearsAmount += expectedForCurrentWeek - currentWeekTotal;
        }

        // Add shortfall from partial payments in past weeks (excluding late fees)
        memberContribs.forEach((c) => {
          if (
            c.arrears > 0 &&
            c.week &&
            c.week.weekNumber < currentWeek.weekNumber
          ) {
            const shortfall = Math.max(
              0,
              contributionAmountPerShare - c.amount,
            );
            arrearsAmount += shortfall;
          }
        });

        // Update the stats with calculated arrears
        stats.totalArrears = arrearsAmount;

        // Calculate penalties due (unpaid late fees)
        let totalPenaltyDue = 0;
        if (currentWeek && activeCycle) {
          const hasPayout = payouts.some(
            (p: any) =>
              members
                .find((m) => m.id === memberId)
                ?.shares.some(
                  (s: any) => s.shareNumber === p.share?.shareNumber,
                ) && p.cycle?.id === activeCycle?.id,
          );
          const lateFee = hasPayout ? lateFeeAfterPayout : lateFeeBeforePayout;

          // For each missing week, calculate accumulated penalty
          for (let i = 1; i < currentWeek.weekNumber; i++) {
            if (!contributedWeeks.has(i)) {
              const weeksLate = currentWeek.weekNumber - i;
              totalPenaltyDue += weeksLate * lateFee * stats.shares;
            }
          }
        }
        stats.totalPenaltiesDue = totalPenaltyDue;
      });
    }

    // Group contributions by cycle
    const cycleStats = new Map<
      string,
      {
        cycleNumber: number;
        totalContributions: number;
        onTimeCount: number;
        lateCount: number;
        totalAmount: number;
        totalArrears: number;
      }
    >();

    contributions.forEach((contribution) => {
      const cycleId = contribution.cycle.id;
      const cycleNumber = contribution.cycle.cycleNumber;

      if (!cycleStats.has(cycleId)) {
        cycleStats.set(cycleId, {
          cycleNumber,
          totalContributions: 0,
          onTimeCount: 0,
          lateCount: 0,
          totalAmount: 0,
          totalArrears: 0,
        });
      }

      const stats = cycleStats.get(cycleId)!;
      stats.totalContributions++;
      if (contribution.isLate) {
        stats.lateCount++;
      } else {
        stats.onTimeCount++;
      }
      stats.totalAmount += contribution.amount;
      stats.totalArrears += contribution.arrears;
    });

    return {
      summary: {
        totalContributions,
        onTimeContributions,
        lateContributions,
        totalAmount,
        onTimeAmount,
        lateAmount,
        totalArrears: Array.from(memberStats.values()).reduce(
          (sum, stat) => sum + stat.totalArrears,
          0,
        ),
        totalPenalties,
        totalPenaltiesDue: Array.from(memberStats.values()).reduce(
          (sum, stat) => sum + stat.totalPenaltiesDue,
          0,
        ),
      },
      memberBreakdown: Array.from(memberStats.values())
        .map((stat) => ({
          ...stat,
          weeks: stat.weeks.size,
        }))
        .sort((a, b) => b.totalContributions - a.totalContributions),
      cycleBreakdown: Array.from(cycleStats.values()).sort(
        (a, b) => a.cycleNumber - b.cycleNumber,
      ),
    };
  };

  const exportContributionReportToCSV = () => {
    const report = generateContributionReport();

    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    const todayDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // Prepare data array
    const data: any[][] = [];

    // Title row
    data.push([`CONTRIBUTION REPORT (${todayDate})`]);
    data.push([]); // Empty row

    // Column headers
    data.push([
      "Member Name",
      "Total Contributions",
      "On-Time",
      "Late",
      "Weeks Paid",
      "Total Amount (RWF)",
      "Arrears (RWF)",
      "Penalties Paid (RWF)",
      "Penalties Due (RWF)",
      "Number of Shares",
      "Payment Rate (%)",
    ]);

    // Data rows
    report.memberBreakdown.forEach((member) => {
      const paymentRate =
        member.weeks > 0
          ? ((member.onTimeCount / member.weeks) * 100).toFixed(1)
          : "0.0";
      data.push([
        member.memberName,
        member.totalContributions,
        member.onTimeCount,
        member.lateCount,
        member.weeks,
        member.totalAmount,
        member.totalArrears,
        member.totalPenalties,
        member.totalPenaltiesDue,
        member.shares,
        paymentRate,
      ]);
    });

    // Create worksheet from data
    const ws = XLSX.utils.aoa_to_sheet(data);

    // Set column widths
    ws["!cols"] = [
      { wch: 25 }, // Member Name
      { wch: 18 }, // Total Contributions
      { wch: 10 }, // On-Time
      { wch: 8 }, // Late
      { wch: 12 }, // Weeks Paid
      { wch: 18 }, // Total Amount
      { wch: 15 }, // Arrears
      { wch: 20 }, // Penalties Paid
      { wch: 18 }, // Penalties Due
      { wch: 16 }, // Number of Shares
      { wch: 16 }, // Payment Rate
    ];

    // Merge title cells (A1:K1)
    ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 10 } }];

    // Apply styles to title (row 1)
    if (ws["A1"]) {
      ws["A1"].s = {
        font: { bold: true, sz: 24 },
        alignment: { horizontal: "center", vertical: "center" },
      };
    }

    // Apply styles to header row (row 3)
    const headerCells = [
      "A3",
      "B3",
      "C3",
      "D3",
      "E3",
      "F3",
      "G3",
      "H3",
      "I3",
      "J3",
      "K3",
    ];
    headerCells.forEach((cell) => {
      if (ws[cell]) {
        ws[cell].s = {
          font: { bold: true },
          alignment: { horizontal: "center", vertical: "center" },
        };
      }
    });

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, "Contribution Report");

    // Generate Excel file and download
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .split("T")[0];
    XLSX.writeFile(
      wb,
      `contribution-report-${activeCycle ? `cycle-${activeCycle.cycleNumber}-` : ""}${timestamp}.xlsx`,
    );
  };

  const handlePrintReport = () => {
    const report = generateContributionReport();
    const todayDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // Create print window content
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Contribution Report - ${todayDate}</title>
          <style>
            @media print {
              @page { margin: 1cm; }
              body { margin: 0; }
            }
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
              color: #333;
              line-height: 1.4;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              padding-bottom: 15px;
              border-bottom: 2px solid #1f2937;
            }
            .title {
              font-size: 24px;
              font-weight: bold;
              color: #1f2937;
              margin-bottom: 5px;
            }
            .subtitle {
              font-size: 12px;
              color: #6b7280;
            }
            .section {
              margin-bottom: 25px;
              page-break-inside: avoid;
            }
            .section-title {
              font-size: 14px;
              font-weight: bold;
              color: #374151;
              margin-bottom: 10px;
              padding-bottom: 5px;
              border-bottom: 1px solid #d1d5db;
            }
            .stats-grid {
              display: grid;
              grid-template-columns: repeat(5, 1fr);
              gap: 10px;
              margin-bottom: 20px;
            }
            .stat-card {
              border: 1px solid #d1d5db;
              border-radius: 6px;
              padding: 10px;
              background-color: #f9fafb;
            }
            .stat-label {
              font-size: 9px;
              color: #6b7280;
              text-transform: uppercase;
              margin-bottom: 3px;
            }
            .stat-value {
              font-size: 16px;
              font-weight: bold;
              color: #1f2937;
            }
            .financial-grid {
              display: grid;
              grid-template-columns: repeat(6, 1fr);
              gap: 10px;
              margin-bottom: 20px;
              padding: 12px;
              background-color: #f3f4f6;
              border-radius: 6px;
            }
            .financial-item {
              text-align: center;
            }
            .financial-label {
              font-size: 9px;
              color: #4b5563;
              margin-bottom: 3px;
            }
            .financial-value {
              font-size: 11px;
              font-weight: bold;
              color: #1f2937;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
            }
            th {
              background-color: #f3f4f6;
              padding: 10px 8px;
              font-size: 9px;
              font-weight: bold;
              border: 1px solid #d1d5db;
              color: #374151;
            }
            td {
              padding: 8px;
              font-size: 9px;
              border: 1px solid #e5e7eb;
            }
            tr:nth-child(even) {
              background-color: #f9fafb;
            }
            .text-right {
              text-align: right;
            }
            .text-center {
              text-align: center;
            }
            .font-bold {
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">CONTRIBUTION REPORT</div>
            <div class="subtitle">Cycle ${activeCycle?.cycleNumber || "N/A"} • ${todayDate}</div>
          </div>

          <div class="section">
            <div class="section-title">Summary Statistics</div>
            <div class="stats-grid">
              <div class="stat-card">
                <div class="stat-label">Total Contributions</div>
                <div class="stat-value">${report.summary.totalContributions}</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">On-Time</div>
                <div class="stat-value">${report.summary.onTimeContributions}</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Late</div>
                <div class="stat-value">${report.summary.lateContributions}</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Penalties Paid</div>
                <div class="stat-value">${report.summary.totalPenalties.toLocaleString()} RWF</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Penalties Due</div>
                <div class="stat-value">${report.summary.totalPenaltiesDue.toLocaleString()} RWF</div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Financial Summary</div>
            <div class="financial-grid">
              <div class="financial-item">
                <div class="financial-label">Total Amount</div>
                <div class="financial-value">${report.summary.totalAmount.toLocaleString()} RWF</div>
              </div>
              <div class="financial-item">
                <div class="financial-label">On-Time</div>
                <div class="financial-value">${report.summary.onTimeAmount.toLocaleString()} RWF</div>
              </div>
              <div class="financial-item">
                <div class="financial-label">Late</div>
                <div class="financial-value">${report.summary.lateAmount.toLocaleString()} RWF</div>
              </div>
              <div class="financial-item">
                <div class="financial-label">Total Arrears</div>
                <div class="financial-value">${report.summary.totalArrears.toLocaleString()} RWF</div>
              </div>
              <div class="financial-item">
                <div class="financial-label">Penalties Paid</div>
                <div class="financial-value">${report.summary.totalPenalties.toLocaleString()} RWF</div>
              </div>
              <div class="financial-item">
                <div class="financial-label">Penalties Due</div>
                <div class="financial-value">${report.summary.totalPenaltiesDue.toLocaleString()} RWF</div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Member Breakdown</div>
            <table>
              <thead>
                <tr>
                  <th>Member Name</th>
                  <th class="text-center">Total</th>
                  <th class="text-center">On-Time</th>
                  <th class="text-center">Late</th>
                  <th class="text-center">Weeks</th>
                  <th class="text-right">Total Amount (RWF)</th>
                  <th class="text-right">Arrears (RWF)</th>
                  <th class="text-right">Penalties Paid (RWF)</th>
                  <th class="text-right">Penalties Due (RWF)</th>
                  <th class="text-center">Shares</th>
                </tr>
              </thead>
              <tbody>
                ${report.memberBreakdown
                  .map(
                    (member) => `
                  <tr>
                    <td class="font-bold">${member.memberName}</td>
                    <td class="text-center font-bold">${member.totalContributions}</td>
                    <td class="text-center">${member.onTimeCount}</td>
                    <td class="text-center">${member.lateCount}</td>
                    <td class="text-center">${member.weeks}</td>
                    <td class="text-right font-bold">${member.totalAmount.toLocaleString()}</td>
                    <td class="text-right font-bold">${member.totalArrears.toLocaleString()}</td>
                    <td class="text-right font-bold">${member.totalPenalties.toLocaleString()}</td>
                    <td class="text-right font-bold">${member.totalPenaltiesDue.toLocaleString()}</td>
                    <td class="text-center font-bold">${member.shares}</td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </body>
      </html>
    `;

    // Open print window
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
        {/* Modern Hero Header */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 rounded-2xl shadow-xl p-6 sm:p-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
              Contribution Management
            </h1>
            <p className="text-gray-100 text-lg">
              Track and manage member contributions with detailed analytics
            </p>
          </div>
        </div>

        {/* Contributions Content */}
        <div>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex-1">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-600 to-gray-700 bg-clip-text text-transparent mb-3">
                Contribution Records
              </h2>
              {currentWeek && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl shadow-lg">
                    <div className="flex items-center gap-2">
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
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      <div>
                        <p className="text-xs font-medium opacity-90">
                          Current Week
                        </p>
                        <p className="text-lg font-bold">
                          Week {currentWeek.weekNumber}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg">
                    <p className="text-sm text-gray-800 font-medium">
                      {new Date(currentWeek.startDate).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "numeric" },
                      )}{" "}
                      -{" "}
                      {new Date(currentWeek.endDate).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "numeric" },
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>
            <div className="flex gap-3">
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
                onClick={() => setShowFilterPanel(!showFilterPanel)}
                className={`w-full sm:w-auto px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 font-semibold flex items-center justify-center gap-2 ${
                  showFilterPanel
                    ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white"
                    : "bg-gradient-to-r from-purple-600 to-purple-700 text-white hover:from-purple-700 hover:to-purple-800"
                }`}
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
                Filters{" "}
                {getActiveFilterCount() > 0 && (
                  <span className="ml-1 px-2.5 py-0.5 bg-red-500 text-white text-xs rounded-full font-bold">
                    {getActiveFilterCount()}
                  </span>
                )}
              </button>
              <button
                onClick={() => {
                  setShowContributionModal(true);
                  if (currentWeek) {
                    setSelectedWeekId(currentWeek.id);
                  }
                }}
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
                Add Contribution
              </button>
            </div>
          </div>

          {/* Advanced Filter Panel */}
          {showFilterPanel && (
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 mb-6 border-2 border-purple-200 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <svg
                    className="w-6 h-6 text-purple-600"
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
                  Advanced Filters
                </h3>
                <button
                  onClick={resetFilters}
                  className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-semibold transition-colors"
                >
                  Reset All
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                {/* Search Filter */}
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
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {/* Payment Status Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Payment Status
                  </label>
                  <select
                    value={filterPaymentStatus}
                    onChange={(e) => {
                      setFilterPaymentStatus(e.target.value as any);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="all">All Payments</option>
                    <option value="on-time">On-Time Only</option>
                    <option value="late">Late Only</option>
                  </select>
                </div>

                {/* Cycle Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Cycle
                  </label>
                  <select
                    value={filterCycleId}
                    onChange={(e) => {
                      setFilterCycleId(e.target.value);
                      setFilterWeekId("");
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="">All Cycles</option>
                    {cycles.map((cycle) => (
                      <option key={cycle.id} value={cycle.id}>
                        Cycle {cycle.cycleNumber}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Week Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Week
                  </label>
                  <select
                    value={filterWeekId}
                    onChange={(e) => {
                      setFilterWeekId(e.target.value);
                      setCurrentPage(1);
                    }}
                    disabled={!filterCycleId}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">All Weeks</option>
                    {weeks.map((week) => (
                      <option key={week.id} value={week.id}>
                        Week {week.weekNumber}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date From Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={filterDateFrom}
                    onChange={(e) => {
                      setFilterDateFrom(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {/* Date To Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={filterDateTo}
                    onChange={(e) => {
                      setFilterDateTo(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {/* Amount Min Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Min Amount (RWF)
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={filterAmountMin}
                    onChange={(e) => {
                      setFilterAmountMin(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {/* Amount Max Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Max Amount (RWF)
                  </label>
                  <input
                    type="number"
                    placeholder="No limit"
                    value={filterAmountMax}
                    onChange={(e) => {
                      setFilterAmountMax(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {/* Arrears Min Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Min Arrears (RWF)
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={filterArrearsMin}
                    onChange={(e) => {
                      setFilterArrearsMin(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {/* Arrears Max Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Max Arrears (RWF)
                  </label>
                  <input
                    type="number"
                    placeholder="No limit"
                    value={filterArrearsMax}
                    onChange={(e) => {
                      setFilterArrearsMax(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {/* Penalty Filter */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Has Penalty
                  </label>
                  <select
                    value={filterHasPenalty}
                    onChange={(e) => {
                      setFilterHasPenalty(e.target.value as any);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="all">All</option>
                    <option value="yes">With Penalties</option>
                    <option value="no">Without Penalties</option>
                  </select>
                </div>

                {/* Sort By Filter */}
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
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="date-desc">Newest First</option>
                    <option value="date-asc">Oldest First</option>
                    <option value="amount-desc">Highest Amount</option>
                    <option value="amount-asc">Lowest Amount</option>
                    <option value="name-asc">Member (A-Z)</option>
                    <option value="name-desc">Member (Z-A)</option>
                  </select>
                </div>
              </div>

              {/* Filter Summary */}
              {getActiveFilterCount() > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
                  <svg
                    className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div className="text-sm text-blue-800">
                    <strong>{getActiveFilterCount()}</strong> filter(s) applied
                    • Showing filtered results
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gradient-to-r from-gray-600 to-gray-700">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                      Member
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                      Week
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                      Total Amount
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                      Arrears
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                      Penalty
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                      Paid Penalties
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {(() => {
                    const filteredData = filterContributions();

                    if (filteredData.length === 0) {
                      return (
                        <tr>
                          <td colSpan={7} className="px-6 py-16 text-center">
                            <div className="flex flex-col items-center justify-center">
                              <div className="w-20 h-20 bg-gradient-to-br from-gray-400 to-gray-500 rounded-full flex items-center justify-center mb-4">
                                <svg
                                  className="w-10 h-10 text-white"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                  />
                                </svg>
                              </div>
                              <p className="text-gray-500 text-lg font-medium mb-1">
                                {contributions.length === 0
                                  ? "No contributions recorded yet"
                                  : "No results matching your filters"}
                              </p>
                              <p className="text-gray-400 text-sm">
                                {contributions.length === 0
                                  ? "Start by recording your first contribution"
                                  : "Try adjusting your filter criteria"}
                              </p>
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    // Group by member
                    const groupedContributions = filteredData.reduce(
                      (acc, contribution) => {
                        const memberName =
                          contribution.share.member?.fullName || "Unassigned";
                        const memberId =
                          contribution.share.member?.id || "unassigned";
                        const key = memberId;

                        if (!acc[key]) {
                          acc[key] = {
                            memberName,
                            memberId,
                            paidAt: contribution.paidAt,
                            cycle: contribution.cycle,
                            week: contribution.week,
                            lastWeek: contribution.week,
                            contributions: [],
                            totalAmount: 0,
                            totalArrears: 0,
                            totalPenalty: 0,
                            totalPaidPenalties: 0,
                            isLate: contribution.isLate,
                            shareNumbers: new Set(),
                            shareCount: 0,
                            allWeeks: new Set(),
                          };
                        }

                        // Update last week if this contribution is more recent
                        const currentWeekNum =
                          contribution.week?.weekNumber || 0;
                        const lastWeekNum = acc[key].lastWeek?.weekNumber || 0;
                        if (currentWeekNum > lastWeekNum) {
                          acc[key].lastWeek = contribution.week;
                          acc[key].paidAt = contribution.paidAt;
                        }

                        acc[key].contributions.push(contribution);
                        acc[key].totalAmount += contribution.amount;
                        acc[key].totalArrears += contribution.arrears;
                        acc[key].shareNumbers.add(
                          contribution.share.shareNumber,
                        );
                        if (contribution.week?.weekNumber) {
                          acc[key].allWeeks.add(contribution.week.weekNumber);
                        }
                        // Track paid penalties
                        if (contribution.isLate && contribution.arrears > 0) {
                          const shortfall = Math.max(
                            0,
                            contributionAmountPerShare - contribution.amount,
                          );
                          const lateFee = contribution.arrears - shortfall;
                          if (lateFee > 0) {
                            acc[key].totalPaidPenalties += lateFee;
                          }
                        }

                        return acc;
                      },
                      {} as Record<string, any>,
                    );

                    // Convert sets to arrays
                    Object.values(groupedContributions).forEach(
                      (group: any) => {
                        group.shareNumbers = (
                          Array.from(group.shareNumbers) as number[]
                        ).sort((a, b) => a - b);
                        group.shareCount = group.shareNumbers.length;
                      },
                    );

                    const sortedGroups = Object.values(groupedContributions);

                    // Pagination logic
                    const totalPages = Math.ceil(
                      sortedGroups.length / itemsPerPage,
                    );
                    const startIndex = (currentPage - 1) * itemsPerPage;
                    const endIndex = startIndex + itemsPerPage;
                    const paginatedGroups = sortedGroups.slice(
                      startIndex,
                      endIndex,
                    );

                    return paginatedGroups.map((group: any) => (
                      <tr
                        key={`${group.memberId}-${group.cycle.id}`}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {new Date(group.paidAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <button
                            onClick={() =>
                              handleShowMemberDetails(group.memberId)
                            }
                            className="text-blue-600 hover:text-blue-800 font-medium hover:underline"
                          >
                            {group.memberName}
                          </button>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {group.lastWeek ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              Week {group.lastWeek.weekNumber}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {group.totalAmount.toLocaleString()} RWF
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {(() => {
                            // Calculate arrears: total missing share contributions for past weeks
                            // Get all weeks for this member in the active cycle up to current week
                            const memberContributions = contributions.filter(
                              (c) =>
                                c.share.member?.id === group.memberId &&
                                c.cycle.id === group.cycle.id,
                            );

                            // Get unique weeks this member has contributed to
                            const contributedWeeks = new Set(
                              memberContributions
                                .map((c) => c.week?.weekNumber)
                                .filter((w) => w !== null && w !== undefined),
                            );

                            // Calculate missing weeks (weeks before current week that don't have contributions)
                            let missingWeeks = 0;
                            let arrearsAmount = 0;
                            if (
                              currentWeek &&
                              group.cycle.id === activeCycle?.id
                            ) {
                              // Count weeks from 1 to current week-1 that are missing
                              for (let i = 1; i < currentWeek.weekNumber; i++) {
                                if (!contributedWeeks.has(i)) {
                                  missingWeeks++;
                                }
                              }

                              // Calculate arrears from missing past weeks
                              arrearsAmount =
                                missingWeeks *
                                contributionAmountPerShare *
                                group.shareCount;

                              // Add remaining balance from partial payment in current week
                              const currentWeekContribs =
                                memberContributions.filter(
                                  (c) =>
                                    c.week?.weekNumber ===
                                    currentWeek.weekNumber,
                                );
                              const currentWeekTotal =
                                currentWeekContribs.reduce(
                                  (sum, c) => sum + c.amount,
                                  0,
                                );
                              const expectedForCurrentWeek =
                                contributionAmountPerShare * group.shareCount;
                              if (
                                currentWeekTotal > 0 &&
                                currentWeekTotal < expectedForCurrentWeek
                              ) {
                                arrearsAmount +=
                                  expectedForCurrentWeek - currentWeekTotal;
                              }

                              // Add shortfall from partial payments in past weeks (stored in arrears field, excluding late fees)
                              memberContributions.forEach((c) => {
                                if (
                                  c.arrears > 0 &&
                                  c.week &&
                                  c.week.weekNumber < currentWeek.weekNumber
                                ) {
                                  // For contributions with arrears, extract the shortfall portion (excluding late fees)
                                  const expectedForWeek =
                                    contributionAmountPerShare;
                                  const shortfall = Math.max(
                                    0,
                                    expectedForWeek - c.amount,
                                  );
                                  arrearsAmount += shortfall;
                                }
                              });
                            }

                            return arrearsAmount > 0 ? (
                              <span className="text-orange-600 font-medium">
                                {arrearsAmount.toLocaleString()} RWF
                                <span className="text-xs text-gray-500 ml-1">
                                  ({missingWeeks} week
                                  {missingWeeks !== 1 ? "s" : ""})
                                </span>
                              </span>
                            ) : (
                              "-"
                            );
                          })()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {(() => {
                            // Calculate penalty: late fee for each missing week based on payout status

                            // Get all weeks for this member in the active cycle up to current week
                            const memberContributions = contributions.filter(
                              (c) =>
                                c.share.member?.id === group.memberId &&
                                c.cycle.id === group.cycle.id,
                            );

                            // Get unique weeks this member has contributed to
                            const contributedWeeks = new Set(
                              memberContributions
                                .map((c) => c.week?.weekNumber)
                                .filter((w) => w !== null && w !== undefined),
                            );

                            // Calculate accumulated penalties for each missing week
                            let totalPenalty = 0;
                            let missingWeeks = 0;
                            if (
                              currentWeek &&
                              group.cycle.id === activeCycle?.id
                            ) {
                              // Get member's shares to check payout status individually
                              const member = members.find(
                                (m) => m.id === group.memberId,
                              );

                              // For each missing week, calculate penalty based on how many weeks it's been missing
                              for (let i = 1; i < currentWeek.weekNumber; i++) {
                                if (!contributedWeeks.has(i)) {
                                  missingWeeks++;
                                  // Penalty accumulates for each week this contribution is missing
                                  const weeksLate = currentWeek.weekNumber - i;

                                  // Calculate penalty for each share based on its individual payout status
                                  if (member?.shares) {
                                    member.shares.forEach((share) => {
                                      const hasPayout = payouts.some(
                                        (p: any) =>
                                          p.share?.id === share.id &&
                                          p.cycle?.id === group.cycle.id,
                                      );
                                      const lateFeeRate = hasPayout
                                        ? lateFeeAfterPayout
                                        : lateFeeBeforePayout;
                                      totalPenalty += weeksLate * lateFeeRate;
                                    });
                                  }
                                }
                              }
                            }

                            return totalPenalty > 0 ? (
                              <span className="text-red-600 font-medium">
                                {totalPenalty.toLocaleString()} RWF
                                <span className="text-xs text-gray-500 ml-1">
                                  ({missingWeeks} week
                                  {missingWeeks !== 1 ? "s" : ""})
                                </span>
                              </span>
                            ) : (
                              "-"
                            );
                          })()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {(() => {
                            // Calculate total paid penalties from late contributions
                            let totalPaidPenalties = 0;
                            group.contributions.forEach((c: any) => {
                              if (c.isLate && c.arrears > 0) {
                                // Extract the late fee portion from arrears
                                const shortfall = Math.max(
                                  0,
                                  contributionAmountPerShare - c.amount,
                                );
                                const lateFee = c.arrears - shortfall;
                                if (lateFee > 0) {
                                  totalPaidPenalties += lateFee;
                                }
                              }
                            });

                            return totalPaidPenalties > 0 ? (
                              <span className="text-green-600 font-medium">
                                {totalPaidPenalties.toLocaleString()} RWF
                              </span>
                            ) : (
                              "-"
                            );
                          })()}
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {filterContributions().length > 0 &&
              (() => {
                const filteredData = filterContributions();
                const groupedContributions = filteredData.reduce(
                  (acc, contribution) => {
                    const memberName =
                      contribution.share.member?.fullName || "Unassigned";
                    const memberId =
                      contribution.share.member?.id || "unassigned";
                    const cycleId = contribution.cycle.id;
                    const weekId = contribution.week?.id || "no-week";
                    const key = `${memberId}-${weekId}-${cycleId}`;
                    if (!acc[key]) {
                      acc[key] = true;
                    }
                    return acc;
                  },
                  {} as Record<string, boolean>,
                );

                const totalRecords = Object.keys(groupedContributions).length;
                const totalPages = Math.ceil(totalRecords / itemsPerPage);

                if (totalPages <= 1) return null;

                return (
                  <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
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
                          setCurrentPage((prev) =>
                            Math.min(totalPages, prev + 1),
                          )
                        }
                        disabled={currentPage === totalPages}
                        className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </div>
                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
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
                          records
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
                          {[...Array(totalPages)].map((_, idx) => (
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
                          ))}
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
          </div>
        </div>

        {/* Add Contribution Modal */}
        {showContributionModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white backdrop-blur-md rounded-lg max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-semibold text-gray-900">
                Add Contribution
              </h3>
              <hr className="my-4" />
              <div className="space-y-4">
                {activeCycle && (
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

                {currentWeek && (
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
                          Current Week
                        </p>
                        <p className="text-lg font-bold text-blue-900">
                          Week {currentWeek.weekNumber}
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

                {weeks.length > 0 &&
                  selectedMemberId &&
                  (() => {
                    // Get member's contribution history
                    const memberContribs = contributions.filter(
                      (c) => c.share.member?.id === selectedMemberId,
                    );
                    const contributedWeeks = new Set(
                      memberContribs
                        .map((c) => c.week?.weekNumber)
                        .filter((w) => w),
                    );

                    return (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Select Week for Contribution
                        </label>
                        <select
                          value={selectedWeekId}
                          onChange={(e) => setSelectedWeekId(e.target.value)}
                          className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Select a week</option>
                          {weeks.map((week) => {
                            const isMissing = !contributedWeeks.has(
                              week.weekNumber,
                            );
                            const statusText = week.isCurrent
                              ? "✓ CURRENT"
                              : isMissing
                                ? "⚠️ MISSING"
                                : "✓ PAID";
                            return (
                              <option key={week.id} value={week.id}>
                                Week {week.weekNumber} [{statusText}] -{" "}
                                {new Date(week.startDate).toLocaleDateString(
                                  "en-US",
                                  { month: "short", day: "numeric" },
                                )}{" "}
                                to{" "}
                                {new Date(week.endDate).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  },
                                )}
                              </option>
                            );
                          })}
                        </select>

                        {/* Week Status Summary */}
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          <div className="bg-green-50 border border-green-200 rounded-lg p-2">
                            <p className="text-xs text-green-600 font-medium">
                              Current Week
                            </p>
                            <p className="text-lg font-bold text-green-800">
                              {weeks.find((w) => w.isCurrent)?.weekNumber ||
                                "-"}
                            </p>
                          </div>
                          <div className="bg-red-50 border border-red-200 rounded-lg p-2">
                            <p className="text-xs text-red-600 font-medium">
                              Missing Weeks
                            </p>
                            <p className="text-lg font-bold text-red-800">
                              {(() => {
                                const currentWeekNum = weeks.find(
                                  (w) => w.isCurrent,
                                )?.weekNumber;
                                return weeks.filter(
                                  (w) =>
                                    !w.isCurrent &&
                                    !contributedWeeks.has(w.weekNumber) &&
                                    (!currentWeekNum ||
                                      w.weekNumber < currentWeekNum),
                                ).length;
                              })()}
                            </p>
                          </div>
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                            <p className="text-xs text-blue-600 font-medium">
                              Paid Weeks
                            </p>
                            <p className="text-lg font-bold text-blue-800">
                              {contributedWeeks.size}
                            </p>
                          </div>
                        </div>

                        {selectedWeekId &&
                          (() => {
                            const selectedWeek = weeks.find(
                              (w) => w.id === selectedWeekId,
                            );
                            const isMissing =
                              selectedWeek &&
                              !contributedWeeks.has(selectedWeek.weekNumber);
                            const member = members.find(
                              (m) => m.id === selectedMemberId,
                            );

                            if (!member || !selectedWeek || !currentWeek)
                              return null;

                            // Calculate penalty per share based on each share's payout status
                            let totalPenalty = 0;
                            let weeksLate = 0;
                            if (isMissing || !selectedWeek?.isCurrent) {
                              weeksLate =
                                currentWeek.weekNumber -
                                selectedWeek.weekNumber;

                              // Calculate penalty for each share based on its payout status
                              member.shares.forEach((share) => {
                                const hasPayout = payouts.some(
                                  (p: any) =>
                                    p.share?.id === share.id &&
                                    p.cycle?.id === activeCycle?.id,
                                );
                                const lateFeeRate = hasPayout
                                  ? lateFeeAfterPayout
                                  : lateFeeBeforePayout;
                                totalPenalty += weeksLate * lateFeeRate;
                              });
                            }

                            return (
                              <div
                                className={`mt-2 p-3 rounded-lg ${
                                  selectedWeek?.isCurrent
                                    ? "bg-green-50 border border-green-200"
                                    : "bg-orange-50 border border-orange-200"
                                }`}
                              >
                                <p
                                  className={`text-sm ${
                                    selectedWeek?.isCurrent
                                      ? "text-green-800"
                                      : "text-orange-800"
                                  }`}
                                >
                                  <span className="font-semibold">
                                    Selected:
                                  </span>{" "}
                                  Week {selectedWeek?.weekNumber}
                                  {!selectedWeek?.isCurrent && (
                                    <>
                                      <span className="block mt-1 text-xs">
                                        ⚠️ This is a past week ({weeksLate}{" "}
                                        {weeksLate === 1 ? "week" : "weeks"}{" "}
                                        late)
                                      </span>
                                      {totalPenalty > 0 && isLate && (
                                        <span className="block mt-2 text-sm font-semibold text-red-600">
                                          Penalty Fee:{" "}
                                          {totalPenalty.toLocaleString()} RWF
                                          <span className="text-xs font-normal text-red-500 ml-1">
                                            ({weeksLate} weeks × penalty rate ×{" "}
                                            {member?.shareCount} shares)
                                          </span>
                                        </span>
                                      )}
                                    </>
                                  )}
                                </p>
                              </div>
                            );
                          })()}
                      </div>
                    );
                  })()}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Member
                  </label>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent"
                  >
                    <option value="">Select Member</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.fullName} ({member.shareCount}{" "}
                        {member.shareCount === 1 ? "share" : "shares"})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedMemberId && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-sm text-gray-600">
                      <p>
                        <span className="font-medium">Member:</span>{" "}
                        {
                          members.find((m) => m.id === selectedMemberId)
                            ?.fullName
                        }
                      </p>
                      <p>
                        <span className="font-medium">Total Shares:</span>{" "}
                        {
                          members.find((m) => m.id === selectedMemberId)
                            ?.shareCount
                        }
                      </p>
                      <p className="text-lg font-semibold text-[#0B2C4D] mt-2">
                        Expected Amount: {expectedAmount.toLocaleString()} RWF
                      </p>

                      {/* Check if member has been paid out in selected cycle */}
                      {(() => {
                        const member = members.find(
                          (m) => m.id === selectedMemberId,
                        );
                        if (!member || !activeCycle) return null;

                        const hasPaidOutShares = member.shares.some((share) =>
                          payouts.some(
                            (p: any) =>
                              p.share?.id === share.id &&
                              p.cycle?.id === activeCycle.id,
                          ),
                        );

                        if (hasPaidOutShares) {
                          return (
                            <div className="mt-3 bg-yellow-50 border border-yellow-300 rounded-md p-2">
                              <div className="flex items-start gap-2">
                                <svg
                                  className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                                <div className="flex-1">
                                  <p className="text-xs font-semibold text-yellow-800">
                                    Already Paid Out
                                  </p>
                                  <p className="text-xs text-yellow-700 mt-1">
                                    This member has been paid out in the current
                                    cycle. Contributions will be automatically
                                    marked as late with higher penalty fees.
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount Paid (RWF)
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent"
                    placeholder="Enter amount paid"
                  />
                  {amount < expectedAmount && amount > 0 && (
                    <p className="mt-1 text-sm text-red-600">
                      Arrears: {(expectedAmount - amount).toLocaleString()} RWF
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={isLate}
                      onChange={(e) => setIsLate(e.target.checked)}
                      className="mr-2 h-4 w-4"
                    />
                    <label className="text-sm text-gray-700 font-medium">
                      Mark as Late Payment
                    </label>
                  </div>
                  {isLate &&
                    (() => {
                      const member = members.find(
                        (m) => m.id === selectedMemberId,
                      );
                      const selectedWeek = weeks.find(
                        (w) => w.id === selectedWeekId,
                      );
                      if (!member || !selectedWeek || !currentWeek) return null;

                      const weeksLate =
                        currentWeek.weekNumber - selectedWeek.weekNumber;

                      // Calculate penalty for each share based on its payout status
                      let totalPenalty = 0;
                      member.shares.forEach((share) => {
                        const hasPayout = payouts.some(
                          (p: any) =>
                            p.share?.id === share.id &&
                            p.cycle?.id === activeCycle?.id,
                        );
                        const lateFeeRate = hasPayout
                          ? lateFeeAfterPayout
                          : lateFeeBeforePayout;
                        totalPenalty += weeksLate * lateFeeRate;
                      });

                      // Calculate contribution rate
                      const contributionRate =
                        expectedAmount > 0
                          ? ((amount / expectedAmount) * 100).toFixed(1)
                          : 0;

                      return (
                        <div className="mt-1 ml-6 space-y-1">
                          {totalPenalty > 0 && (
                            <p className="text-xs text-red-600">
                              ⚠️ Penalty of {totalPenalty.toLocaleString()} RWF
                              will be applied ({weeksLate} weeks × penalty rate
                              × {member.shareCount} shares)
                            </p>
                          )}
                          <p className="text-xs text-blue-600">
                            📊 Contribution Rate: {contributionRate}% (
                            {amount.toLocaleString()} /{" "}
                            {expectedAmount.toLocaleString()} RWF)
                          </p>
                        </div>
                      );
                    })()}
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowContributionModal(false);
                    resetContributionForm();
                  }}
                  className="px-4 py-2 border bg-gray-600 text-white border-gray-500 rounded-lg hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRecordContribution}
                  disabled={
                    !selectedMemberId || !selectedCycleId || !amount || loading
                  }
                  className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#0A2540] disabled:opacity-50"
                >
                  {loading ? "Recording..." : "Record"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Member Details Modal */}
        {showMemberDetailsModal && selectedMemberForDetails && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
              {/* Sticky Header */}
              <div className="sticky top-0 bg-gradient-to-r from-gray-600 to-gray-700 text-white p-6 rounded-t-2xl z-10">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-bold mb-1">
                      Member Contribution Details
                    </h3>
                    <p className="text-gray-100 text-sm">
                      Cycle {activeCycle?.cycleNumber || "N/A"} •{" "}
                      {selectedMemberForDetails.fullName}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setShowMemberDetailsModal(false);
                      setSelectedMemberForDetails(null);
                    }}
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

              <div className="overflow-y-auto max-h-[calc(90vh-140px)] p-6">
                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-5 rounded-xl border border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-800 uppercase mb-4 flex items-center gap-2">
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
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                        />
                      </svg>
                      Personal Information
                    </h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-gray-600 font-medium mb-1">
                          Full Name
                        </p>
                        <p className="text-lg font-semibold text-gray-900">
                          {selectedMemberForDetails.fullName}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 font-medium mb-1">
                          Phone Number
                        </p>
                        <p className="text-lg font-semibold text-gray-900">
                          {selectedMemberForDetails.phone}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 font-medium mb-1">
                          Number of Shares
                        </p>
                        <button
                          onClick={() => setShowSharesListModal(true)}
                          className="text-lg font-semibold text-gray-900 hover:text-blue-600 hover:underline cursor-pointer transition-colors"
                        >
                          {selectedMemberForDetails.shareCount}
                          <span className="text-sm text-gray-600">
                            (
                            {
                              selectedMemberForDetails.shares.filter(
                                (share: any) =>
                                  payouts.some(
                                    (p: any) =>
                                      p.share?.shareNumber ===
                                        share.shareNumber &&
                                      p.cycle?.id === activeCycle?.id,
                                  ),
                              ).length
                            }{" "}
                            paid out)
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-5 rounded-xl border border-blue-200">
                    <h4 className="text-sm font-semibold text-blue-800 uppercase mb-4 flex items-center gap-2">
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
                          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                        />
                      </svg>
                      Overall Summary
                    </h4>
                    <div className="grid grid-cols-5 gap-4">
                      <div className="bg-white rounded-lg p-3 border border-blue-200">
                        <p className="text-xs text-gray-600 font-medium mb-1">
                          Total Contributions
                        </p>
                        <p className="text-2xl font-bold text-gray-900">
                          {
                            contributions.filter(
                              (c) =>
                                c.share.member?.id ===
                                selectedMemberForDetails.id,
                            ).length
                          }
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-blue-200">
                        <p className="text-xs text-gray-600 font-medium mb-1">
                          Total Amount Paid
                        </p>
                        <p className="text-xl font-bold text-green-700">
                          {contributions
                            .filter(
                              (c) =>
                                c.share.member?.id ===
                                selectedMemberForDetails.id,
                            )
                            .reduce((sum, c) => sum + c.amount, 0)
                            .toLocaleString()}{" "}
                          RWF
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-orange-200">
                        <p className="text-xs text-gray-600 font-medium mb-1">
                          Total Arrears
                        </p>
                        <p className="text-xl font-bold text-orange-700">
                          {(() => {
                            const memberContribs = contributions.filter(
                              (c) =>
                                c.share.member?.id ===
                                selectedMemberForDetails.id,
                            );
                            const contributedWeeks = new Set(
                              memberContribs
                                .map((c) => c.week?.weekNumber)
                                .filter((w) => w),
                            );
                            let arrearsAmount = 0;
                            if (currentWeek && activeCycle) {
                              // Calculate arrears from missing past weeks
                              let missingWeeks = 0;
                              for (let i = 1; i < currentWeek.weekNumber; i++) {
                                if (!contributedWeeks.has(i)) missingWeeks++;
                              }
                              arrearsAmount =
                                missingWeeks *
                                contributionAmountPerShare *
                                selectedMemberForDetails.shareCount;

                              // Add remaining balance from partial payment in current week
                              const currentWeekContribs = memberContribs.filter(
                                (c) =>
                                  c.week?.weekNumber === currentWeek.weekNumber,
                              );
                              const currentWeekTotal =
                                currentWeekContribs.reduce(
                                  (sum, c) => sum + c.amount,
                                  0,
                                );
                              const expectedForCurrentWeek =
                                contributionAmountPerShare *
                                selectedMemberForDetails.shareCount;
                              if (
                                currentWeekTotal > 0 &&
                                currentWeekTotal < expectedForCurrentWeek
                              ) {
                                arrearsAmount +=
                                  expectedForCurrentWeek - currentWeekTotal;
                              }

                              // Add shortfall from partial payments in past weeks (stored in arrears field, excluding late fees)
                              memberContribs.forEach((c) => {
                                if (
                                  c.arrears > 0 &&
                                  c.week &&
                                  c.week.weekNumber < currentWeek.weekNumber
                                ) {
                                  // For contributions with arrears, extract the shortfall portion (excluding late fees)
                                  const expectedForWeek =
                                    contributionAmountPerShare;
                                  const shortfall = Math.max(
                                    0,
                                    expectedForWeek - c.amount,
                                  );
                                  arrearsAmount += shortfall;
                                }
                              });
                            }
                            return arrearsAmount.toLocaleString();
                          })()}{" "}
                          RWF
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-red-200">
                        <p className="text-xs text-gray-600 font-medium mb-1">
                          Total Penalties
                        </p>
                        <p className="text-xl font-bold text-red-700">
                          {(() => {
                            const memberContribs = contributions.filter(
                              (c) =>
                                c.share.member?.id ===
                                selectedMemberForDetails.id,
                            );
                            const contributedWeeks = new Set(
                              memberContribs
                                .map((c) => c.week?.weekNumber)
                                .filter((w) => w),
                            );
                            let totalPenalty = 0;
                            if (currentWeek && activeCycle) {
                              const hasPayout = payouts.some(
                                (p: any) =>
                                  selectedMemberForDetails.shares.some(
                                    (s: any) =>
                                      s.shareNumber === p.share?.shareNumber,
                                  ) && p.cycle?.id === activeCycle?.id,
                              );
                              const lateFee = hasPayout
                                ? lateFeeAfterPayout
                                : lateFeeBeforePayout;

                              // For each missing week, calculate accumulated penalty
                              for (let i = 1; i < currentWeek.weekNumber; i++) {
                                if (!contributedWeeks.has(i)) {
                                  const weeksLate = currentWeek.weekNumber - i;
                                  totalPenalty +=
                                    weeksLate *
                                    lateFee *
                                    selectedMemberForDetails.shareCount;
                                }
                              }
                            }
                            return totalPenalty.toLocaleString();
                          })()}{" "}
                          RWF
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-green-200">
                        <p className="text-xs text-gray-600 font-medium mb-1">
                          Paid Penalties
                        </p>
                        <p className="text-xl font-bold text-green-700">
                          {(() => {
                            const memberContribs = contributions.filter(
                              (c) =>
                                c.share.member?.id ===
                                selectedMemberForDetails.id,
                            );
                            let totalPaidPenalties = 0;
                            let weeksWithPenalties = 0;

                            memberContribs.forEach((c) => {
                              if (c.isLate && c.arrears > 0) {
                                const shortfall = Math.max(
                                  0,
                                  contributionAmountPerShare - c.amount,
                                );
                                const lateFee = c.arrears - shortfall;
                                if (lateFee > 0) {
                                  totalPaidPenalties += lateFee;
                                  weeksWithPenalties++;
                                }
                              }
                            });

                            return totalPaidPenalties.toLocaleString();
                          })()}{" "}
                          RWF
                        </p>
                        <p className="text-xs text-green-600 mt-1">
                          {(() => {
                            const memberContribs = contributions.filter(
                              (c) =>
                                c.share.member?.id ===
                                selectedMemberForDetails.id,
                            );
                            let weeksWithPenalties = 0;

                            // Count unique weeks that have late contributions
                            const lateWeeks = new Set<number>();
                            memberContribs.forEach((c) => {
                              if (
                                c.isLate &&
                                c.arrears > 0 &&
                                c.week?.weekNumber
                              ) {
                                const shortfall = Math.max(
                                  0,
                                  contributionAmountPerShare - c.amount,
                                );
                                const lateFee = c.arrears - shortfall;
                                if (lateFee > 0) {
                                  lateWeeks.add(c.week.weekNumber);
                                }
                              }
                            });

                            weeksWithPenalties = lateWeeks.size;
                            return `${weeksWithPenalties} week${weeksWithPenalties !== 1 ? "s" : ""}`;
                          })()}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Detailed Breakdown by Week */}
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                    <div className="px-6 py-4 bg-gradient-to-r from-gray-600 to-gray-700">
                      <h4 className="text-lg font-bold text-white flex items-center gap-2">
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
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        Weekly Contribution Breakdown
                      </h4>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-100">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                              Week
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                              Date Paid
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                              Amount Paid
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                              Expected
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                              Status
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                              Action
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {(() => {
                            const memberContribs = contributions.filter(
                              (c) =>
                                c.share.member?.id ===
                                selectedMemberForDetails.id,
                            );

                            // Group by week
                            const weeklyContribs: Record<number, any> = {};
                            memberContribs.forEach((c) => {
                              const weekNum = c.week?.weekNumber || 0;
                              if (!weeklyContribs[weekNum]) {
                                weeklyContribs[weekNum] = {
                                  week: c.week,
                                  paidAt: c.paidAt,
                                  contributions: [],
                                  totalAmount: 0,
                                  shareNumbers: new Set(),
                                };
                              }
                              weeklyContribs[weekNum].contributions.push(c);
                              weeklyContribs[weekNum].totalAmount += c.amount;
                              weeklyContribs[weekNum].shareNumbers.add(
                                c.share.shareNumber,
                              );
                            });

                            // Create array for all weeks up to current
                            const allWeeks: any[] = [];
                            if (currentWeek) {
                              for (
                                let i = 1;
                                i <= currentWeek.weekNumber;
                                i++
                              ) {
                                if (weeklyContribs[i]) {
                                  allWeeks.push({
                                    weekNumber: i,
                                    ...weeklyContribs[i],
                                    status: "paid",
                                  });
                                } else {
                                  allWeeks.push({
                                    weekNumber: i,
                                    week: null,
                                    paidAt: null,
                                    contributions: [],
                                    totalAmount: 0,
                                    shareNumbers: new Set(),
                                    status:
                                      i === currentWeek.weekNumber
                                        ? "current"
                                        : "missing",
                                  });
                                }
                              }
                            }

                            return allWeeks.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="px-6 py-8 text-center text-gray-500"
                                >
                                  No contribution records available
                                </td>
                              </tr>
                            ) : (
                              allWeeks.map((weekData) => {
                                const expectedAmount =
                                  contributionAmountPerShare *
                                  selectedMemberForDetails.shareCount;
                                const isPaid = weekData.status === "paid";
                                const shareCount = isPaid
                                  ? weekData.shareNumbers.size
                                  : 0;

                                return (
                                  <tr
                                    key={weekData.weekNumber}
                                    className={`hover:bg-gray-50 ${!isPaid ? "bg-red-50" : ""}`}
                                  >
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                      Week {weekData.weekNumber}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                      {isPaid
                                        ? new Date(
                                            weekData.paidAt,
                                          ).toLocaleDateString()
                                        : "-"}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                      {isPaid ? (
                                        <div className="flex items-center gap-2">
                                          <span>
                                            {weekData.totalAmount.toLocaleString()}{" "}
                                            RWF
                                          </span>
                                          {weekData.contributions.some(
                                            (c: any) => c.isLate,
                                          ) && (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800 border border-orange-300">
                                              ⚠️ Late
                                            </span>
                                          )}
                                        </div>
                                      ) : (
                                        "-"
                                      )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                      {expectedAmount.toLocaleString()} RWF
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                      {isPaid ? (
                                        weekData.totalAmount >=
                                        expectedAmount ? (
                                          <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                                            Full Payment
                                          </span>
                                        ) : (
                                          <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800">
                                            Partial (
                                            {(
                                              (weekData.totalAmount /
                                                expectedAmount) *
                                              100
                                            ).toFixed(0)}
                                            %)
                                          </span>
                                        )
                                      ) : weekData.status === "current" ? (
                                        <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                                          Current
                                        </span>
                                      ) : (
                                        <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800">
                                          Missing
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                      {isPaid ? (
                                        <button
                                          onClick={() => {
                                            openDeleteModal(
                                              weekData.contributions.map(
                                                (c: any) => c.id,
                                              ),
                                            );
                                            setShowMemberDetailsModal(false);
                                          }}
                                          disabled={loading}
                                          className="text-red-600 hover:text-red-800 hover:bg-red-50 p-2 rounded transition-colors disabled:opacity-50"
                                          title="Delete contribution"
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
                                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                            />
                                          </svg>
                                        </button>
                                      ) : (
                                        <span className="text-gray-400">-</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })
                            );
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200">
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      setShowMemberDetailsModal(false);
                      setSelectedMemberForDetails(null);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 shadow-md transition-all font-medium"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Shares List Modal */}
        {showSharesListModal && selectedMemberForDetails && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full p-6 shadow-2xl max-h-[80vh] overflow-y-auto">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Shares for {selectedMemberForDetails.fullName}
              </h3>
              <hr className="my-4" />

              <div className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Share Number
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Cycle
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Payout Date
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {selectedMemberForDetails.shares.map((share: any) => {
                        // Check if this share has been paid out in the active cycle
                        const payout = payouts.find(
                          (p: any) =>
                            p.share?.shareNumber === share.shareNumber &&
                            p.cycle?.id === activeCycle?.id,
                        );
                        const isPaidOut = !!payout;

                        return (
                          <tr key={share.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {share.shareNumber}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {share.cycle?.cycleNumber || "-"}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {isPaidOut ? (
                                payout.type === "DOUBLE_PURCHASE" ? (
                                  <span className="px-2 py-1 text-xs rounded-full bg-indigo-100 text-indigo-800 font-medium">
                                    ✓ Paid Out (Double)
                                  </span>
                                ) : (
                                  <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800 font-medium">
                                    ✓ Paid Out
                                  </span>
                                )
                              ) : (
                                <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800 font-medium">
                                  Not Paid Out
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {payout
                                ? new Date(payout.paidAt).toLocaleDateString()
                                : "-"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button
                  onClick={() => setShowSharesListModal(false)}
                  className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Contribution Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Delete Contribution
              </h3>
              <hr className="my-4" />

              <div className="space-y-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-sm text-red-800">
                    <strong>Warning:</strong> You are about to delete{" "}
                    {deleteContributionIds.length} contribution(s). This action
                    cannot be undone.
                  </p>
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
                    placeholder="Enter reason for deleting this contribution..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteReason("");
                    setDeleteContributionIds([]);
                  }}
                  className="px-4 py-2 bg-gray-600 text-white border border-gray-300 rounded-lg hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteContributionGroup}
                  disabled={!deleteReason.trim() || loading}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? "Deleting..." : "Delete Contribution"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Report Modal */}
        {showReportModal &&
          (() => {
            const report = generateContributionReport();

            return (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
                  {/* Header */}
                  <div className="sticky top-0 bg-gradient-to-r from-gray-600 to-gray-700 text-white p-6 rounded-t-2xl z-10">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-2xl font-bold mb-1">
                          Contribution Report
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
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      <div className="bg-white rounded-xl p-4 border-2 border-gray-200">
                        <div className="text-xs text-gray-500 uppercase mb-1">
                          Total Contributions
                        </div>
                        <div className="text-2xl font-bold text-gray-900">
                          {report.summary.totalContributions}
                        </div>
                      </div>
                      <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200">
                        <div className="text-xs text-green-700 uppercase mb-1">
                          On-Time
                        </div>
                        <div className="text-2xl font-bold text-green-900">
                          {report.summary.onTimeContributions}
                        </div>
                      </div>
                      <div className="bg-red-50 rounded-xl p-4 border-2 border-red-200">
                        <div className="text-xs text-red-700 uppercase mb-1">
                          Late
                        </div>
                        <div className="text-2xl font-bold text-red-900">
                          {report.summary.lateContributions}
                        </div>
                      </div>
                      <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200">
                        <div className="text-xs text-green-700 uppercase mb-1">
                          Penalties Paid
                        </div>
                        <div className="text-2xl font-bold text-green-900">
                          {report.summary.totalPenalties.toLocaleString()} RWF
                        </div>
                      </div>
                      <div className="bg-red-50 rounded-xl p-4 border-2 border-red-200">
                        <div className="text-xs text-red-700 uppercase mb-1">
                          Penalties Due
                        </div>
                        <div className="text-2xl font-bold text-red-900">
                          {report.summary.totalPenaltiesDue.toLocaleString()}{" "}
                          RWF
                        </div>
                      </div>
                    </div>

                    {/* Financial Summary */}
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-5 border border-gray-200">
                      <h4 className="font-semibold text-gray-800 mb-3 text-lg">
                        Financial Summary
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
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
                            On-Time
                          </div>
                          <div className="text-lg font-bold text-green-700">
                            {report.summary.onTimeAmount.toLocaleString()} RWF
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">Late</div>
                          <div className="text-lg font-bold text-red-700">
                            {report.summary.lateAmount.toLocaleString()} RWF
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">
                            Total Arrears
                          </div>
                          <div className="text-lg font-bold text-orange-700">
                            {report.summary.totalArrears.toLocaleString()} RWF
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">
                            Penalties Paid
                          </div>
                          <div className="text-lg font-bold text-green-700">
                            {report.summary.totalPenalties.toLocaleString()} RWF
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">
                            Penalties Due
                          </div>
                          <div className="text-lg font-bold text-red-700">
                            {report.summary.totalPenaltiesDue.toLocaleString()}{" "}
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
                                On-Time
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">
                                Late
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">
                                Weeks
                              </th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">
                                Total Amount (RWF)
                              </th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">
                                Arrears (RWF)
                              </th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">
                                Penalties Paid (RWF)
                              </th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">
                                Penalties Due (RWF)
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">
                                Shares
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {report.memberBreakdown.map((member, idx) => (
                              <tr
                                key={idx}
                                className={
                                  idx % 2 === 0 ? "bg-white" : "bg-gray-50"
                                }
                              >
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">
                                  {member.memberName}
                                </td>
                                <td className="px-4 py-3 text-sm text-center font-bold text-gray-900">
                                  {member.totalContributions}
                                </td>
                                <td className="px-4 py-3 text-sm text-center">
                                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                                    {member.onTimeCount}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-center">
                                  <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                                    {member.lateCount}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-center">
                                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                                    {member.weeks}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-right font-bold text-gray-900">
                                  {member.totalAmount.toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-sm text-right font-bold text-orange-700">
                                  {member.totalArrears.toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-sm text-right font-bold text-green-700">
                                  {member.totalPenalties.toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-sm text-right font-bold text-red-700">
                                  {member.totalPenaltiesDue.toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">
                                  {member.shares}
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
                        {report.summary.totalContributions} total contributions
                        • {report.summary.totalAmount.toLocaleString()} RWF
                        total amount
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => setShowReportModal(false)}
                          className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                        >
                          Close
                        </button>
                        <button
                          onClick={handlePrintReport}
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
                          Print
                        </button>
                        <button
                          onClick={() => {
                            exportContributionReportToCSV();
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
                          Export Excel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
      </div>
    </DashboardLayout>
  );
}
