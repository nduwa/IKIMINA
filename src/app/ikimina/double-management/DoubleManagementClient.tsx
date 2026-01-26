"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { ikiminaMenuItems } from "@/lib/ikimina-menu";
import { showSuccess, showError } from "@/lib/toast";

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

interface DoublePayout {
  id: string;
  share1Id: string;
  share2Id: string;
  amount: number;
  paidAt: string;
  cycleId: string;
  share1: Share;
  share2: Share;
  cycle: {
    id: string;
    cycleNumber: number;
  };
}

interface DoubleRequest {
  id: string;
  referenceNumber: string;
  cost: number;
  remainingCycles: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  requestedAt: string;
  approvedAt: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  doubleRateName: string | null;
  doubleRateAmount: number | null;
  share: Share;
  shareId: string;
}

export default function DoubleManagementClient() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);

  const [shares, setShares] = useState<Share[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [doublePayouts, setDoublePayouts] = useState<DoublePayout[]>([]);
  const [doubleRequests, setDoubleRequests] = useState<DoubleRequest[]>([]);
  const [cycles, setCycles] = useState<any[]>([]);
  const [activeCycle, setActiveCycle] = useState<{
    id: string;
    cycleNumber: number;
  } | null>(null);
  const [currentWeek, setCurrentWeek] = useState<any>(null);
  const [cycleFrequency, setCycleFrequency] = useState<"WEEKLY" | "MONTHLY">(
    "WEEKLY",
  );
  const [defaultPayoutAmount, setDefaultPayoutAmount] = useState<number>(0);

  const [showRequestModal, setShowRequestModal] = useState(false);

  // Request double states
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [selectedShareIds, setSelectedShareIds] = useState<string[]>([]);
  const [requestCost, setRequestCost] = useState<number>(0);
  const [memberShares, setMemberShares] = useState<Share[]>([]);
  const [expandedMembers, setExpandedMembers] = useState<Set<string>>(
    new Set(),
  );
  const [memberArrears, setMemberArrears] = useState<number>(0);
  const [memberPenalties, setMemberPenalties] = useState<number>(0);
  const [checkingMemberStatus, setCheckingMemberStatus] = useState(false);

  // Rejection modal states
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectRequestId, setRejectRequestId] = useState<string | null>(null);
  const [rejectMemberId, setRejectMemberId] = useState<string | null>(null);
  const [rejectMode, setRejectMode] = useState<"single" | "bulk">("single");

  // Refund modal states
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [refundMemberId, setRefundMemberId] = useState<string | null>(null);
  const [refundReferenceNumber, setRefundReferenceNumber] = useState<
    string | null
  >(null);

  // Approval modal states
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalRequestId, setApprovalRequestId] = useState<string | null>(
    null,
  );
  const [approvalMemberId, setApprovalMemberId] = useState<string | null>(null);
  const [approvalReferenceNumber, setApprovalReferenceNumber] = useState<
    string | null
  >(null);
  const [approvalMode, setApprovalMode] = useState<"single" | "bulk">("single");
  const [selectedDoubleRate, setSelectedDoubleRate] = useState<string>("");
  const [doublePurchaseRates, setDoublePurchaseRates] = useState<
    { name: string; amount: number }[]
  >([]);

  // Rejection modal states
  const [rejectReferenceNumber, setRejectReferenceNumber] = useState<
    string | null
  >(null);

  // Report modal states
  const [showReportModal, setShowReportModal] = useState(false);

  // Filter panel state
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "PENDING" | "APPROVED" | "REJECTED"
  >("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterCostMin, setFilterCostMin] = useState<number | "">("");
  const [filterCostMax, setFilterCostMax] = useState<number | "">("");
  const [filterSortBy, setFilterSortBy] = useState<
    | "dateDesc"
    | "dateAsc"
    | "costDesc"
    | "costAsc"
    | "nameAsc"
    | "nameDesc"
    | "refDesc"
    | "refAsc"
  >("dateDesc");
  const [filterCycleId, setFilterCycleId] = useState("");

  useEffect(() => {
    if (session?.user?.ikiminaId) {
      fetchData();
      fetchActiveCycle();
      fetchCurrentWeek();
      fetchCycleFrequency();
      fetchDoubleRates();
    }
  }, [session]);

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
        }
      }
    } catch (error) {
      console.error("Error fetching active cycle:", error);
    }
  };

  const fetchCurrentWeek = async () => {
    try {
      const response = await fetch("/api/weeks?current=true");
      if (response.ok) {
        const weeks = await response.json();
        if (weeks && weeks.length > 0) {
          setCurrentWeek(weeks[0]);
        }
      }
    } catch (error) {
      console.error("Error fetching current week:", error);
    }
  };

  const fetchCycleFrequency = async () => {
    try {
      const response = await fetch(`/api/ikimina/${session?.user?.ikiminaId}`);
      if (response.ok) {
        const ikimina = await response.json();
        setCycleFrequency(ikimina.cycleFrequency || "WEEKLY");
      }

      // Fetch active payout amount
      const payoutAmountsResponse = await fetch(
        `/api/payout-amounts?ikiminaId=${session?.user?.ikiminaId}`,
      );
      if (payoutAmountsResponse.ok) {
        const payoutAmounts = await payoutAmountsResponse.json();
        const activeAmount = payoutAmounts.find((p: any) => p.isActive);
        setDefaultPayoutAmount(activeAmount?.amount || 0);
      }
    } catch (error) {
      console.error("Error fetching cycle frequency:", error);
    }
  };

  const fetchDoubleRates = async () => {
    try {
      if (!session?.user?.ikiminaId) {
        console.log("No ikiminaId in session, skipping double rates fetch");
        return;
      }

      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`);
      if (!response.ok) {
        console.error(
          "Failed to fetch IKIMINA data:",
          response.status,
          response.statusText,
        );
        return;
      }

      const data = await response.json();
      if (data.doublePurchaseRates) {
        const rates = JSON.parse(data.doublePurchaseRates);
        setDoublePurchaseRates(Array.isArray(rates) ? rates : []);
      } else {
        setDoublePurchaseRates([]);
      }
    } catch (error) {
      console.error("Error fetching double rates:", error);
      setDoublePurchaseRates([]);
    }
  };

  const filterDoubleRequests = (): DoubleRequest[] => {
    return doubleRequests
      .filter((request) => {
        // Search filter
        if (searchTerm) {
          const searchLower = searchTerm.toLowerCase();
          const memberName = request.share.member?.fullName || "";
          const memberPhone = request.share.member?.phone || "";
          const shareNumber = request.share.shareNumber.toString();
          const referenceNumber = request.referenceNumber;

          if (
            !memberName.toLowerCase().includes(searchLower) &&
            !memberPhone.toLowerCase().includes(searchLower) &&
            !shareNumber.includes(searchLower) &&
            !referenceNumber.toLowerCase().includes(searchLower)
          ) {
            return false;
          }
        }

        // Status filter
        if (filterStatus !== "all" && request.status !== filterStatus) {
          return false;
        }

        // Date range filter
        if (filterDateFrom) {
          const requestDate = new Date(request.requestedAt);
          const fromDate = new Date(filterDateFrom);
          if (requestDate < fromDate) {
            return false;
          }
        }

        if (filterDateTo) {
          const requestDate = new Date(request.requestedAt);
          const toDate = new Date(filterDateTo);
          toDate.setHours(23, 59, 59, 999);
          if (requestDate > toDate) {
            return false;
          }
        }

        // Cost range filter
        if (filterCostMin !== "" && request.cost < Number(filterCostMin)) {
          return false;
        }

        if (filterCostMax !== "" && request.cost > Number(filterCostMax)) {
          return false;
        }

        // Cycle filter
        if (filterCycleId && request.share.id) {
          const requestCycle = cycles.find((c) => c.id === filterCycleId);
          if (!requestCycle) return true;
        }

        return true;
      })
      .sort((a, b) => {
        switch (filterSortBy) {
          case "dateDesc":
            return (
              new Date(b.requestedAt).getTime() -
              new Date(a.requestedAt).getTime()
            );
          case "dateAsc":
            return (
              new Date(a.requestedAt).getTime() -
              new Date(b.requestedAt).getTime()
            );
          case "costDesc":
            return b.cost - a.cost;
          case "costAsc":
            return a.cost - b.cost;
          case "nameAsc":
            return (a.share.member?.fullName || "").localeCompare(
              b.share.member?.fullName || "",
            );
          case "nameDesc":
            return (b.share.member?.fullName || "").localeCompare(
              a.share.member?.fullName || "",
            );
          case "refAsc":
            return a.referenceNumber.localeCompare(b.referenceNumber);
          case "refDesc":
            return b.referenceNumber.localeCompare(a.referenceNumber);
          default:
            return 0;
        }
      });
  };

  const getActiveFilterCount = (): number => {
    let count = 0;
    if (searchTerm) count++;
    if (filterStatus !== "all") count++;
    if (filterDateFrom) count++;
    if (filterDateTo) count++;
    if (filterCostMin !== "") count++;
    if (filterCostMax !== "") count++;
    if (filterCycleId) count++;
    return count;
  };

  const resetFilters = () => {
    setSearchTerm("");
    setFilterStatus("all");
    setFilterDateFrom("");
    setFilterDateTo("");
    setFilterCostMin("");
    setFilterCostMax("");
    setFilterCycleId("");
    setFilterSortBy("dateDesc");
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [
        sharesRes,
        membersRes,
        cyclesRes,
        doubleRequestsRes,
        payoutsRes,
        doublePayoutsRes,
      ] = await Promise.all([
        fetch(`/api/shares?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/members?ikiminaId=${session?.user?.ikiminaId}`),
        fetch("/api/cycles"),
        fetch(`/api/double-purchases?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/payouts?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/double-payouts?ikiminaId=${session?.user?.ikiminaId}`),
      ]);

      if (sharesRes.ok) setShares(await sharesRes.json());
      if (membersRes.ok) setMembers(await membersRes.json());
      if (cyclesRes.ok) {
        const cyclesData = await cyclesRes.json();
        setCycles(cyclesData.cycles || []);
      }
      if (doubleRequestsRes.ok) {
        const requestsData = await doubleRequestsRes.json();
        setDoubleRequests(requestsData);
      }
      if (payoutsRes.ok) {
        const payoutsData = await payoutsRes.json();
        setPayouts(payoutsData);
      }
      if (doublePayoutsRes.ok) {
        const doublePayoutsData = await doublePayoutsRes.json();
        setDoublePayouts(doublePayoutsData);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      showError("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handlePayoutApprovedRequest = async (request: DoubleRequest) => {
    try {
      if (!activeCycle) {
        showError("No active cycle found");
        return;
      }

      // Check if payout already exists for this share in the current cycle
      const alreadyPaid = payouts.some(
        (p) =>
          p.share?.id === request.share.id && p.cycle?.id === activeCycle.id,
      );

      if (alreadyPaid) {
        showError("This share has already been paid out in the current cycle");
        return;
      }

      setLoading(true);

      const payoutResponse = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareId: request.share.id,
          cycleId: activeCycle.id,
          amount: request.cost,
          payoutType: "DOUBLE_PURCHASE",
        }),
      });

      if (!payoutResponse.ok) {
        const error = await payoutResponse.json();
        throw new Error(error.error || "Failed to record payout");
      }

      showSuccess(
        `Payout of ${request.cost.toLocaleString()} RWF recorded for Share #${request.share.shareNumber}`,
      );
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePayoutAllApprovedForMember = async (memberId: string) => {
    try {
      if (!activeCycle) {
        showError("No active cycle found");
        return;
      }

      setLoading(true);

      const memberApprovedRequests = doubleRequests.filter(
        (r) => r.share.member?.id === memberId && r.status === "APPROVED",
      );

      if (memberApprovedRequests.length === 0) {
        showError("No approved requests found for this member");
        return;
      }

      // Filter out shares that have already been paid in this cycle
      const unpaidRequests = memberApprovedRequests.filter(
        (request) =>
          !payouts.some(
            (p) =>
              p.share?.id === request.share.id &&
              p.cycle?.id === activeCycle.id,
          ),
      );

      if (unpaidRequests.length === 0) {
        showError("All approved shares have already been paid out");
        return;
      }

      const payoutPromises = unpaidRequests.map((request) =>
        fetch("/api/payouts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareId: request.share.id,
            cycleId: activeCycle.id,
            amount: request.cost,
            payoutType: "DOUBLE_PURCHASE",
          }),
        }),
      );

      const responses = await Promise.all(payoutPromises);
      const failed = responses.filter((r) => !r.ok);

      if (failed.length > 0) {
        throw new Error(`Failed to record ${failed.length} payout(s)`);
      }

      showSuccess(`Recorded ${unpaidRequests.length} payout(s) successfully`);
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePayoutAllApprovedByReference = async (
    referenceNumber: string,
  ) => {
    try {
      if (!activeCycle) {
        showError("No active cycle found");
        return;
      }

      setLoading(true);

      const referenceApprovedRequests = doubleRequests.filter(
        (r) => r.referenceNumber === referenceNumber && r.status === "APPROVED",
      );

      if (referenceApprovedRequests.length === 0) {
        showError("No approved requests found with this reference number");
        return;
      }

      // Filter out shares that have already been paid in this cycle
      const unpaidRequests = referenceApprovedRequests.filter(
        (request) =>
          !payouts.some(
            (p) =>
              p.share?.id === request.share.id &&
              p.cycle?.id === activeCycle.id,
          ),
      );

      if (unpaidRequests.length === 0) {
        showError("All approved shares have already been paid out");
        return;
      }

      const payoutPromises = unpaidRequests.map((request) =>
        fetch("/api/payouts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareId: request.share.id,
            cycleId: activeCycle.id,
            amount: request.cost,
            payoutType: "DOUBLE_PURCHASE",
          }),
        }),
      );

      const responses = await Promise.all(payoutPromises);
      const failed = responses.filter((r) => !r.ok);

      if (failed.length > 0) {
        throw new Error(`Failed to record ${failed.length} payout(s)`);
      }

      showSuccess(
        `Recorded ${unpaidRequests.length} payout(s) for reference ${referenceNumber}`,
      );
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefundPayout = async (payoutId: string) => {
    try {
      if (!confirm("Are you sure you want to refund this payout?")) {
        return;
      }

      setLoading(true);

      const response = await fetch(`/api/payouts/${payoutId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to refund payout");
      }

      showSuccess("Payout refunded successfully");
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const openRefundModal = (memberId: string, referenceNumber?: string) => {
    setRefundMemberId(memberId);
    setRefundReferenceNumber(referenceNumber || null);
    setShowRefundModal(true);
  };

  const handleRefundAllPayoutsForMember = async () => {
    try {
      if (!activeCycle) {
        showError("No active cycle found");
        return;
      }

      if (!refundReason.trim()) {
        showError("Please provide a reason for the refund");
        return;
      }

      setLoading(true);

      let paidRequestsForMember: typeof doubleRequests;

      // Check if refunding by reference number or by member
      if (refundReferenceNumber) {
        // Get all approved requests with this reference number that have been paid
        paidRequestsForMember = doubleRequests.filter(
          (dr) =>
            dr.referenceNumber === refundReferenceNumber &&
            dr.status === "APPROVED" &&
            payouts.some(
              (p) =>
                p.share?.id === dr.share.id && p.cycle?.id === activeCycle.id,
            ),
        );
      } else if (refundMemberId) {
        // Get all approved requests for this member that have been paid
        paidRequestsForMember = doubleRequests.filter(
          (dr) =>
            dr.share.member?.id === refundMemberId &&
            dr.status === "APPROVED" &&
            payouts.some(
              (p) =>
                p.share?.id === dr.share.id && p.cycle?.id === activeCycle.id,
            ),
        );
      } else {
        showError("No member or reference selected");
        return;
      }

      if (paidRequestsForMember.length === 0) {
        showError("No paid requests found for this member");
        return;
      }

      // Get the payout IDs for these requests
      const payoutIds = paidRequestsForMember
        .map((request) =>
          payouts.find(
            (p) =>
              p.share?.id === request.share.id &&
              p.cycle?.id === activeCycle.id,
          ),
        )
        .filter((p) => p !== undefined)
        .map((p) => p!.id);

      // Delete all payouts
      const refundPromises = payoutIds.map((payoutId) =>
        fetch(`/api/payouts/${payoutId}`, {
          method: "DELETE",
        }),
      );

      const responses = await Promise.all(refundPromises);
      const failedRefunds = responses.filter((r) => !r.ok);

      if (failedRefunds.length > 0) {
        throw new Error(`Failed to refund ${failedRefunds.length} payout(s)`);
      }

      const target = refundReferenceNumber
        ? `reference ${refundReferenceNumber}`
        : "member";
      showSuccess(
        `${payoutIds.length} payout(s) refunded for ${target}. Reason: ${refundReason}`,
      );
      setShowRefundModal(false);
      setRefundReason("");
      setRefundMemberId(null);
      setRefundReferenceNumber(null);
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedMemberId("");
    setSelectedShareIds([]);
    setRequestCost(0);
    setMemberShares([]);
    setMemberArrears(0);
    setMemberPenalties(0);
  };

  const fetchMemberFinancialStatus = async (memberId: string) => {
    try {
      setCheckingMemberStatus(true);

      // Fetch member's shares to get all share IDs
      const memberSharesList = shares.filter((s) => s.member?.id === memberId);

      if (memberSharesList.length === 0) {
        setMemberArrears(0);
        setMemberPenalties(0);
        return;
      }

      // Fetch contributions for all member's shares to get arrears
      const contributionsRes = await fetch(
        `/api/contributions?ikiminaId=${session?.user?.ikiminaId}`,
      );

      if (!contributionsRes.ok) {
        console.error("Failed to fetch contributions");
        setMemberArrears(0);
        setMemberPenalties(0);
        return;
      }

      const allContributions = await contributionsRes.json();

      // Filter contributions for this member's shares
      const memberShareIds = memberSharesList.map((s) => s.id);
      const memberContributions = allContributions.filter(
        (c: any) => c.share && memberShareIds.includes(c.share.id),
      );

      // Calculate total outstanding arrears from contributions
      let totalArrears = 0;

      memberContributions.forEach((contribution: any) => {
        const arrears = contribution.arrears || 0;
        if (arrears > 0) {
          totalArrears += arrears;
        }
      });

      // Fetch member with penalties included
      const membersRes = await fetch(
        `/api/members?ikiminaId=${session?.user?.ikiminaId}`,
      );

      let totalPenalties = 0;

      if (membersRes.ok) {
        const members = await membersRes.json();
        const member = members.find((m: any) => m.id === memberId);

        // Sum up all unpaid penalties
        if (member?.penalties && Array.isArray(member.penalties)) {
          member.penalties.forEach((penalty: any) => {
            if (!penalty.isPaid && penalty.amount > 0) {
              totalPenalties += penalty.amount;
            }
          });
        }
      } else {
        console.error("Failed to fetch member penalties");
      }

      console.log(`Member ${memberId} outstanding balances:`, {
        shares: memberSharesList.length,
        contributions: memberContributions.length,
        outstandingArrears: totalArrears,
        penaltiesDue: totalPenalties,
        totalBalance: totalArrears + totalPenalties,
      });

      setMemberArrears(totalArrears);
      setMemberPenalties(totalPenalties);
    } catch (error) {
      console.error("Error fetching member financial status:", error);
      setMemberArrears(0);
      setMemberPenalties(0);
    } finally {
      setCheckingMemberStatus(false);
    }
  };

  const openRequestModal = () => {
    setRequestCost(defaultPayoutAmount);
    setShowRequestModal(true);
  };

  // Update member shares when member is selected
  useEffect(() => {
    if (selectedMemberId && activeCycle) {
      // Fetch member's financial status
      fetchMemberFinancialStatus(selectedMemberId);

      const filteredShares = shares.filter((s) => {
        if (!s.member || s.member.id !== selectedMemberId) return false;

        // Check if share has been paid out in the active cycle (any payout type)
        const hasPayoutInActiveCycle = payouts.some(
          (p) => p.share?.id === s.id && p.cycle?.id === activeCycle.id,
        );
        if (hasPayoutInActiveCycle) return false;

        // Check if share already has an approved or pending double purchase request
        const hasDoubleRequest = doubleRequests.some(
          (dr) =>
            dr.shareId === s.id &&
            (dr.status === "APPROVED" || dr.status === "PENDING"),
        );
        if (hasDoubleRequest) return false;

        return true;
      });
      setMemberShares(filteredShares);
      setSelectedShareIds([]); // Reset selected shares when member changes
    } else {
      setMemberShares([]);
      setSelectedShareIds([]);
    }
  }, [
    selectedMemberId,
    shares.length,
    payouts.length,
    activeCycle?.id,
    doubleRequests.length,
  ]);

  const handleRequestDouble = async () => {
    try {
      setLoading(true);

      if (!selectedMemberId) {
        throw new Error("Please select a member");
      }

      if (selectedShareIds.length === 0) {
        throw new Error("Please select at least one share");
      }

      if (requestCost <= 0) {
        throw new Error("Cost must be greater than 0");
      }

      // Create a single request with all selected shares (same reference number)
      const response = await fetch("/api/double-purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareIds: selectedShareIds,
          cost: requestCost,
          ikiminaId: session?.user?.ikiminaId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to submit request");
      }

      const result = await response.json();
      showSuccess(
        `Request submitted successfully with ${selectedShareIds.length} share(s) - Reference: ${result.referenceNumber}`,
      );
      setShowRequestModal(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const openApprovalModal = (requestId: string) => {
    setApprovalRequestId(requestId);
    setApprovalMemberId(null);
    setApprovalMode("single");
    setSelectedDoubleRate("");
    fetchDoubleRates(); // Ensure rates are fresh
    setShowApprovalModal(true);
  };

  const openApproveAllModal = (memberId: string) => {
    setApprovalMemberId(memberId);
    setApprovalRequestId(null);
    setApprovalReferenceNumber(null);
    setApprovalMode("bulk");
    setSelectedDoubleRate("");
    fetchDoubleRates(); // Ensure rates are fresh
    setShowApprovalModal(true);
  };

  const openApproveAllByReference = (referenceNumber: string) => {
    setApprovalReferenceNumber(referenceNumber);
    setApprovalMemberId(null);
    setApprovalRequestId(null);
    setApprovalMode("bulk");
    setSelectedDoubleRate("");
    fetchDoubleRates(); // Ensure rates are fresh
    setShowApprovalModal(true);
  };

  const openDenyAllByReference = (referenceNumber: string) => {
    setRejectReferenceNumber(referenceNumber);
    setRejectRequestId(null);
    setRejectMemberId(null);
    setRejectReason("");
    setShowRejectModal(true);
  };

  const handleApproveRequest = async (
    requestId: string,
    doubleRate?: { name: string; amount: number },
  ) => {
    try {
      setLoading(true);

      const response = await fetch(`/api/double-purchases/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "APPROVED",
          doubleRate: doubleRate ? JSON.stringify(doubleRate) : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to approve request");
      }

      showSuccess("Double request approved successfully");
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitApproval = async () => {
    try {
      if (!selectedDoubleRate) {
        showError("Please select a double rate");
        return;
      }

      const rate = doublePurchaseRates.find(
        (r) => r.name === selectedDoubleRate,
      );
      if (!rate) {
        showError("Invalid double rate selected");
        return;
      }

      setLoading(true);

      if (approvalMode === "single" && approvalRequestId) {
        await handleApproveRequest(approvalRequestId, rate);
      } else if (approvalMode === "bulk" && approvalReferenceNumber) {
        await handleApproveAllByReference(approvalReferenceNumber, rate);
      } else if (approvalMode === "bulk" && approvalMemberId) {
        await handleApproveAllForMember(approvalMemberId, rate);
      }

      setShowApprovalModal(false);
      setSelectedDoubleRate("");
      setApprovalRequestId(null);
      setApprovalMemberId(null);
      setApprovalReferenceNumber(null);
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const openRejectModal = (requestId: string) => {
    setRejectRequestId(requestId);
    setRejectMemberId(null);
    setRejectMode("single");
    setRejectReason("");
    setShowRejectModal(true);
  };

  const openDenyAllModal = (memberId: string) => {
    setRejectMemberId(memberId);
    setRejectRequestId(null);
    setRejectMode("bulk");
    setRejectReason("");
    setShowRejectModal(true);
  };

  const handleRejectRequest = async (requestId: string, reason: string) => {
    try {
      setLoading(true);

      const response = await fetch(`/api/double-purchases/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "REJECTED",
          rejectionReason: reason,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to reject request");
      }

      showSuccess("Double request rejected");
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAllForMember = async (
    memberId: string,
    doubleRate?: { name: string; amount: number },
  ) => {
    try {
      setLoading(true);

      // Get all pending requests with the same reference number (from the same member)
      const memberRequests = doubleRequests.filter(
        (r) => r.share.member?.id === memberId && r.status === "PENDING",
      );

      if (memberRequests.length === 0) {
        showError("No pending requests found");
        return;
      }

      // Group by reference number and approve each group
      const referenceGroups = memberRequests.reduce(
        (acc, request) => {
          if (!acc[request.referenceNumber]) {
            acc[request.referenceNumber] = [];
          }
          acc[request.referenceNumber].push(request);
          return acc;
        },
        {} as Record<string, typeof memberRequests>,
      );

      const approvals = Object.values(referenceGroups).flatMap((group) =>
        group.map((request) =>
          fetch(`/api/double-purchases/${request.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "APPROVED",
              doubleRate: doubleRate ? JSON.stringify(doubleRate) : undefined,
            }),
          }),
        ),
      );

      const responses = await Promise.all(approvals);
      const failed = responses.filter((r) => !r.ok);

      if (failed.length > 0) {
        const errorDetails = await Promise.all(
          failed.map(async (r) => {
            try {
              const data = await r.json();
              return data.error;
            } catch {
              return "Unknown error";
            }
          }),
        );
        throw new Error(
          `Failed to approve ${failed.length} request(s): ${errorDetails[0]}`,
        );
      }

      const refCount = Object.keys(referenceGroups).length;
      showSuccess(
        `Approved ${memberRequests.length} share(s) in ${refCount} request(s) successfully`,
      );
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAllByReference = async (
    referenceNumber: string,
    doubleRate?: { name: string; amount: number },
  ) => {
    try {
      setLoading(true);

      // Get all pending requests with this reference number
      const referenceRequests = doubleRequests.filter(
        (r) => r.referenceNumber === referenceNumber && r.status === "PENDING",
      );

      if (referenceRequests.length === 0) {
        showError("No pending requests found with this reference number");
        return;
      }

      const approvals = referenceRequests.map((request) =>
        fetch(`/api/double-purchases/${request.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "APPROVED",
            doubleRate: doubleRate ? JSON.stringify(doubleRate) : undefined,
          }),
        }),
      );

      const responses = await Promise.all(approvals);
      const failed = responses.filter((r) => !r.ok);

      if (failed.length > 0) {
        const errorDetails = await Promise.all(
          failed.map(async (r) => {
            try {
              const data = await r.json();
              return data.error;
            } catch {
              return "Unknown error";
            }
          }),
        );
        throw new Error(
          `Failed to approve ${failed.length} request(s): ${errorDetails[0]}`,
        );
      }

      showSuccess(
        `Approved ${referenceRequests.length} share(s) with reference ${referenceNumber}`,
      );
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRejection = async () => {
    if (!rejectReason.trim()) {
      showError("Please provide a rejection reason");
      return;
    }

    if (rejectMode === "bulk" && rejectReferenceNumber) {
      await handleDenyAllByReference(rejectReferenceNumber, rejectReason);
    } else if (rejectMode === "single" && rejectRequestId) {
      await handleRejectRequest(rejectRequestId, rejectReason);
    } else if (rejectMode === "bulk" && rejectMemberId) {
      await handleDenyAllForMember(rejectMemberId, rejectReason);
    }

    setShowRejectModal(false);
    setRejectReason("");
    setRejectRequestId(null);
    setRejectMemberId(null);
    setRejectReferenceNumber(null);
  };

  const handleDenyAllForMember = async (memberId: string, reason: string) => {
    try {
      setLoading(true);

      const memberRequests = doubleRequests.filter(
        (r) => r.share.member?.id === memberId && r.status === "PENDING",
      );

      if (memberRequests.length === 0) {
        showError("No pending requests found");
        return;
      }

      // Group by reference number and reject each group
      const referenceGroups = memberRequests.reduce(
        (acc, request) => {
          if (!acc[request.referenceNumber]) {
            acc[request.referenceNumber] = [];
          }
          acc[request.referenceNumber].push(request);
          return acc;
        },
        {} as Record<string, typeof memberRequests>,
      );

      const rejections = Object.values(referenceGroups).flatMap((group) =>
        group.map((request) =>
          fetch(`/api/double-purchases/${request.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "REJECTED",
              rejectionReason: reason,
            }),
          }),
        ),
      );

      const responses = await Promise.all(rejections);
      const failed = responses.filter((r) => !r.ok);

      if (failed.length > 0) {
        const errorDetails = await Promise.all(
          failed.map(async (r) => {
            try {
              const data = await r.json();
              return data.error;
            } catch {
              return "Unknown error";
            }
          }),
        );
        throw new Error(
          `Failed to reject ${failed.length} request(s): ${errorDetails[0]}`,
        );
      }

      const refCount = Object.keys(referenceGroups).length;
      showSuccess(
        `Rejected ${memberRequests.length} share(s) in ${refCount} request(s)`,
      );
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDenyAllByReference = async (
    referenceNumber: string,
    reason: string,
  ) => {
    try {
      setLoading(true);

      // Get all pending requests with this reference number
      const referenceRequests = doubleRequests.filter(
        (r) => r.referenceNumber === referenceNumber && r.status === "PENDING",
      );

      if (referenceRequests.length === 0) {
        showError("No pending requests found with this reference number");
        return;
      }

      const rejections = referenceRequests.map((request) =>
        fetch(`/api/double-purchases/${request.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "REJECTED",
            reason,
          }),
        }),
      );

      const responses = await Promise.all(rejections);
      const failed = responses.filter((r) => !r.ok);

      if (failed.length > 0) {
        const errorDetails = await Promise.all(
          failed.map(async (r) => {
            try {
              const data = await r.json();
              return data.error;
            } catch {
              return "Unknown error";
            }
          }),
        );
        throw new Error(
          `Failed to reject ${failed.length} request(s): ${errorDetails[0]}`,
        );
      }

      showSuccess(
        `Rejected ${referenceRequests.length} share(s) with reference ${referenceNumber}`,
      );
      fetchData();
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleMemberExpansion = (memberId: string) => {
    setExpandedMembers((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(memberId)) {
        newSet.delete(memberId);
      } else {
        newSet.add(memberId);
      }
      return newSet;
    });
  };

  const generateReportData = () => {
    // Calculate statistics
    const totalRequests = doubleRequests.length;
    const pendingRequests = doubleRequests.filter(
      (r) => r.status === "PENDING",
    ).length;
    const approvedRequests = doubleRequests.filter(
      (r) => r.status === "APPROVED",
    ).length;
    const rejectedRequests = doubleRequests.filter(
      (r) => r.status === "REJECTED",
    ).length;

    const totalCost = doubleRequests.reduce((sum, r) => sum + r.cost, 0);
    const approvedCost = doubleRequests
      .filter((r) => r.status === "APPROVED")
      .reduce((sum, r) => sum + r.cost, 0);
    const pendingCost = doubleRequests
      .filter((r) => r.status === "PENDING")
      .reduce((sum, r) => sum + r.cost, 0);
    const rejectedCost = doubleRequests
      .filter((r) => r.status === "REJECTED")
      .reduce((sum, r) => sum + r.cost, 0);

    // Calculate paid/unpaid amounts and double rate amounts
    const paidRequests = doubleRequests.filter(
      (r) =>
        r.status === "APPROVED" &&
        activeCycle &&
        payouts.some(
          (p) => p.share?.id === r.share.id && p.cycle?.id === activeCycle.id,
        ),
    );
    const paidAmount = paidRequests.reduce((sum, r) => sum + r.cost, 0);
    const unpaidApprovedAmount = approvedCost - paidAmount;

    // Calculate total double rate amounts
    const totalDoubleRateAmount = doubleRequests
      .filter((r) => r.status === "APPROVED" && r.doubleRateAmount)
      .reduce((sum, r) => sum + (r.doubleRateAmount || 0), 0);

    const paidDoubleRateAmount = paidRequests
      .filter((r) => r.doubleRateAmount)
      .reduce((sum, r) => sum + (r.doubleRateAmount || 0), 0);

    // Group by member
    const memberStats = new Map<
      string,
      {
        member: Member;
        totalRequests: number;
        pending: number;
        approved: number;
        rejected: number;
        paidOut: number;
        totalCost: number;
        paidAmount: number;
        doubleRateAmount: number;
        shares: number[];
      }
    >();

    doubleRequests.forEach((request) => {
      const memberId = request.share.member?.id;
      const member = request.share.member;

      if (!member || !memberId) return;

      if (!memberStats.has(memberId)) {
        memberStats.set(memberId, {
          member,
          totalRequests: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
          paidOut: 0,
          totalCost: 0,
          paidAmount: 0,
          doubleRateAmount: 0,
          shares: [],
        });
      }

      const stats = memberStats.get(memberId)!;
      stats.totalRequests++;
      stats.totalCost += request.cost;
      stats.shares.push(request.share.shareNumber);

      if (request.status === "PENDING") stats.pending++;
      if (request.status === "APPROVED") {
        stats.approved++;
        if (request.doubleRateAmount) {
          stats.doubleRateAmount += request.doubleRateAmount;
        }
        const isPaid =
          activeCycle &&
          payouts.some(
            (p) =>
              p.share?.id === request.share.id &&
              p.cycle?.id === activeCycle.id,
          );
        if (isPaid) {
          stats.paidOut++;
          stats.paidAmount += request.cost;
        }
      }
      if (request.status === "REJECTED") stats.rejected++;
    });

    return {
      summary: {
        totalRequests,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
        totalCost,
        approvedCost,
        pendingCost,
        rejectedCost,
        paidAmount,
        unpaidApprovedAmount,
        totalDoubleRateAmount,
        paidDoubleRateAmount,
        paidRequestsCount: paidRequests.length,
        unpaidApprovedRequestsCount: approvedRequests - paidRequests.length,
      },
      memberStats: Array.from(memberStats.values()).sort((a, b) =>
        a.member.fullName.localeCompare(b.member.fullName),
      ),
      requests: doubleRequests,
    };
  };

  const exportReportToCSV = () => {
    const report = generateReportData();
    const todayDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // Build CSV
    let csv = `DOUBLE PURCHASE REPORT (${todayDate.toUpperCase()})\n\n`;

    // Member Breakdown
    csv +=
      "Member Name,Total Requests,Pending,Approved,Rejected,Paid Out,Total Cost (RWF),Double Rate (RWF),Paid Amount (RWF),Shares\n";
    report.memberStats.forEach((stat) => {
      csv += `"${stat.member.fullName}",${stat.totalRequests},${stat.pending},${stat.approved},${stat.rejected},${stat.paidOut},${stat.totalCost},${stat.doubleRateAmount},${stat.paidAmount},${stat.shares.length}\n`;
    });

    // Create and download CSV file
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `double_purchase_report_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showSuccess("Report exported successfully");
  };

  const handlePrintReport = () => {
    const report = generateReportData();
    const todayDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Double Purchase Report</title>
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
          tbody tr:hover {
            background-color: #f3f4f6;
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
          <h1>DOUBLE PURCHASE REPORT</h1>
          <p><strong>Cycle ${activeCycle?.cycleNumber || "N/A"}</strong></p>
          <p>Generated on ${todayDate}</p>
        </div>

        <div class="section">
          <div class="section-title">Summary Statistics</div>
          <div class="summary-cards">
            <div class="summary-card">
              <div class="summary-card-title">Total Requests</div>
              <div class="summary-card-value">${report.summary.totalRequests}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Pending</div>
              <div class="summary-card-value">${report.summary.pendingRequests}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Approved</div>
              <div class="summary-card-value">${report.summary.approvedRequests}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Rejected</div>
              <div class="summary-card-value">${report.summary.rejectedRequests}</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Financial Summary</div>
          <div class="financial-summary">
            <div class="financial-item">
              <div class="financial-label">Total Cost</div>
              <div class="financial-value">${report.summary.totalCost.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Approved Cost</div>
              <div class="financial-value">${report.summary.approvedCost.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Double Rate Amount</div>
              <div class="financial-value">${report.summary.totalDoubleRateAmount.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Paid</div>
              <div class="financial-value">${report.summary.paidAmount.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Unpaid</div>
              <div class="financial-value">${report.summary.unpaidApprovedAmount.toLocaleString()} RWF</div>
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
                <th class="text-center">Pending</th>
                <th class="text-center">Approved</th>
                <th class="text-center">Rejected</th>
                <th class="text-center">Paid Out</th>
                <th class="text-right">Total Cost</th>
                <th class="text-right">Double Rate</th>
                <th class="text-right">Paid Amount</th>
                <th class="text-center">Shares</th>
              </tr>
            </thead>
            <tbody>
              ${report.memberStats
                .map(
                  (stat) => `
                <tr>
                  <td>${stat.member.fullName}</td>
                  <td class="text-center">${stat.totalRequests}</td>
                  <td class="text-center">${stat.pending}</td>
                  <td class="text-center">${stat.approved}</td>
                  <td class="text-center">${stat.rejected}</td>
                  <td class="text-center">${stat.paidOut}</td>
                  <td class="text-right">${stat.totalCost.toLocaleString()}</td>
                  <td class="text-right">${stat.doubleRateAmount.toLocaleString()}</td>
                  <td class="text-right">${stat.paidAmount.toLocaleString()}</td>
                  <td class="text-center">${stat.shares.length}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p>Double Purchase Report | Generated automatically from Ikimina PACE</p>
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
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Double Management
          </h1>
          <p className="text-gray-100 mt-2">
            Manage double purchase requests and track share acquisitions
          </p>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-semibold bg-gradient-to-r from-gray-600 to-gray-700 bg-clip-text text-transparent">
              Request Management
            </h2>
            {activeCycle && (
              <div className="flex items-center gap-2 mt-2">
                <span className="px-3 py-1.5 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl shadow-lg font-semibold text-sm">
                  Active Cycle: {activeCycle.cycleNumber}
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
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
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 shadow-lg transition-all flex items-center gap-2"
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
              onClick={openRequestModal}
              className="px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 shadow-lg transition-all flex items-center gap-2"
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
              Request Double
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
                  placeholder="Member, phone, share #, or ref #"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Status
                </label>
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value as any);
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="all">All Statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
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
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Cost Min */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Cost Min (RWF)
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={filterCostMin}
                  onChange={(e) => {
                    setFilterCostMin(
                      e.target.value ? Number(e.target.value) : "",
                    );
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Cost Max */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Cost Max (RWF)
                </label>
                <input
                  type="number"
                  placeholder="999,999,999"
                  value={filterCostMax}
                  onChange={(e) => {
                    setFilterCostMax(
                      e.target.value ? Number(e.target.value) : "",
                    );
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
                  }}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="dateDesc">Date (Newest First)</option>
                  <option value="dateAsc">Date (Oldest First)</option>
                  <option value="costDesc">Cost (High to Low)</option>
                  <option value="costAsc">Cost (Low to High)</option>
                  <option value="nameAsc">Member Name (A-Z)</option>
                  <option value="nameDesc">Member Name (Z-A)</option>
                  <option value="refAsc">Reference # (Low to High)</option>
                  <option value="refDesc">Reference # (High to Low)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden p-6 mb-6">
          <h3 className="text-lg font-semibold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent mb-4">
            Double Purchase Requests
          </h3>
          {doubleRequests.length === 0 ? (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-gray-400 to-gray-500 rounded-full mb-4">
                <svg
                  className="w-8 h-8 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <p className="text-gray-500 font-medium">
                No double requests yet
              </p>
              <p className="text-gray-400 text-sm mt-1">
                Start by creating a new request
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {(() => {
                const filteredRequests = filterDoubleRequests();

                if (filteredRequests.length === 0) {
                  return (
                    <div className="text-center py-8">
                      <p className="text-gray-500 font-medium">
                        No requests match your filters
                      </p>
                      <p className="text-gray-400 text-sm mt-1">
                        Try adjusting your filter criteria
                      </p>
                    </div>
                  );
                }

                // Group filtered requests by reference number
                const groupedRequests = filteredRequests.reduce(
                  (acc, request) => {
                    const refNum = request.referenceNumber;
                    if (!acc[refNum]) {
                      acc[refNum] = {
                        referenceNumber: refNum,
                        member: request.share.member,
                        requests: [],
                      };
                    }
                    acc[refNum].requests.push(request);
                    return acc;
                  },
                  {} as Record<
                    string,
                    {
                      referenceNumber: string;
                      member: Member | null;
                      requests: DoubleRequest[];
                    }
                  >,
                );

                return Object.entries(groupedRequests).map(
                  ([refNum, { referenceNumber, member, requests }]) => {
                    const pendingRequests = requests.filter(
                      (r) => r.status === "PENDING",
                    );
                    const approvedRequests = requests.filter(
                      (r) => r.status === "APPROVED",
                    );
                    const rejectedRequests = requests.filter(
                      (r) => r.status === "REJECTED",
                    );
                    const totalAmount = requests.reduce(
                      (sum, r) => sum + r.cost,
                      0,
                    );
                    const pendingAmount = pendingRequests.reduce(
                      (sum, r) => sum + r.cost,
                      0,
                    );
                    const approvedAmount = approvedRequests.reduce(
                      (sum, r) => sum + r.cost,
                      0,
                    );
                    const rejectedAmount = rejectedRequests.reduce(
                      (sum, r) => sum + r.cost,
                      0,
                    );
                    const shareNumbers = requests
                      .map((r) => r.share.shareNumber)
                      .sort((a, b) => a - b)
                      .join(", ");
                    const isExpanded = expandedMembers.has(refNum);

                    return (
                      <div
                        key={refNum}
                        className="border border-gray-300 rounded-lg overflow-hidden"
                      >
                        {/* Request Header - Grouped by Reference Number */}
                        <div
                          className="bg-gradient-to-r from-indigo-50 to-blue-50 p-4 cursor-pointer hover:from-indigo-100 hover:to-blue-100 transition-colors"
                          onClick={() => toggleMemberExpansion(refNum)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 flex-1">
                              <svg
                                className={`w-5 h-5 text-gray-600 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M9 5l7 7-7 7"
                                />
                              </svg>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-base font-mono font-bold bg-white px-3 py-1 rounded-lg border-2 border-blue-300 text-blue-700">
                                    {referenceNumber}
                                  </span>
                                  <span
                                    className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                      requests[0].status === "PENDING"
                                        ? "bg-yellow-100 text-yellow-800"
                                        : requests[0].status === "APPROVED"
                                          ? "bg-green-100 text-green-800"
                                          : "bg-red-100 text-red-800"
                                    }`}
                                  >
                                    {requests[0].status}
                                  </span>
                                </div>
                                <h4 className="font-semibold text-gray-900 text-lg">
                                  {member?.fullName || "Unknown Member"}
                                </h4>
                                <p className="text-sm text-gray-600 mt-1">
                                  {requests.length} Share
                                  {requests.length !== 1 ? "s" : ""}: #
                                  {shareNumbers}
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                                  <div className="bg-white rounded-lg p-2 border border-gray-200">
                                    <div className="flex items-center gap-1 mb-1">
                                      <svg
                                        className="w-3.5 h-3.5 text-indigo-600"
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
                                      <p className="text-xs text-gray-500">
                                        Total Requested
                                      </p>
                                    </div>
                                    <p className="text-sm font-bold text-indigo-700">
                                      {totalAmount.toLocaleString()} RWF
                                    </p>
                                  </div>
                                  {pendingAmount > 0 && (
                                    <div className="bg-yellow-50 rounded-lg p-2 border border-yellow-200">
                                      <div className="flex items-center gap-1 mb-1">
                                        <svg
                                          className="w-3.5 h-3.5 text-yellow-700"
                                          fill="none"
                                          stroke="currentColor"
                                          viewBox="0 0 24 24"
                                        >
                                          <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                          />
                                        </svg>
                                        <p className="text-xs text-yellow-700">
                                          Pending
                                        </p>
                                      </div>
                                      <p className="text-sm font-bold text-yellow-800">
                                        {pendingAmount.toLocaleString()} RWF
                                      </p>
                                    </div>
                                  )}
                                  {approvedAmount > 0 && (
                                    <div className="bg-green-50 rounded-lg p-2 border border-green-200">
                                      <div className="flex items-center gap-1 mb-1">
                                        <svg
                                          className="w-3.5 h-3.5 text-green-700"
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
                                        <p className="text-xs text-green-700">
                                          Approved
                                        </p>
                                      </div>
                                      <p className="text-sm font-bold text-green-800">
                                        {approvedAmount.toLocaleString()} RWF
                                      </p>
                                    </div>
                                  )}
                                  {rejectedAmount > 0 && (
                                    <div className="bg-red-50 rounded-lg p-2 border border-red-200">
                                      <div className="flex items-center gap-1 mb-1">
                                        <svg
                                          className="w-3.5 h-3.5 text-red-700"
                                          fill="none"
                                          stroke="currentColor"
                                          viewBox="0 0 24 24"
                                        >
                                          <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                                          />
                                        </svg>
                                        <p className="text-xs text-red-700">
                                          Rejected
                                        </p>
                                      </div>
                                      <p className="text-sm font-bold text-red-800">
                                        {rejectedAmount.toLocaleString()} RWF
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {pendingRequests.length > 0 && (
                              <div
                                className="flex gap-2 ml-4"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  onClick={() => {
                                    if (pendingRequests.length === 1) {
                                      openApprovalModal(pendingRequests[0].id);
                                    } else {
                                      // Approve all pending requests with this reference number
                                      openApproveAllByReference(
                                        referenceNumber,
                                      );
                                    }
                                  }}
                                  disabled={loading}
                                  className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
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
                                      d="M5 13l4 4L19 7"
                                    />
                                  </svg>
                                  Approve{" "}
                                  {pendingRequests.length > 1
                                    ? `All (${pendingRequests.length})`
                                    : ""}
                                </button>
                                <button
                                  onClick={() => {
                                    if (pendingRequests.length === 1) {
                                      openRejectModal(pendingRequests[0].id);
                                    } else {
                                      // Reject all pending requests with this reference number
                                      openDenyAllByReference(referenceNumber);
                                    }
                                  }}
                                  disabled={loading}
                                  className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-1"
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
                                      d="M6 18L18 6M6 6l12 12"
                                    />
                                  </svg>
                                  Reject{" "}
                                  {pendingRequests.length > 1
                                    ? `All (${pendingRequests.length})`
                                    : ""}
                                </button>
                              </div>
                            )}

                            {approvedRequests.length > 0 &&
                              (() => {
                                // Check how many approved requests are paid vs unpaid
                                const unpaidApprovedRequests =
                                  approvedRequests.filter(
                                    (request) =>
                                      !payouts.some(
                                        (p) =>
                                          p.share?.id === request.share.id &&
                                          activeCycle &&
                                          p.cycle?.id === activeCycle.id,
                                      ),
                                  );
                                const paidApprovedRequests =
                                  approvedRequests.filter((request) =>
                                    payouts.some(
                                      (p) =>
                                        p.share?.id === request.share.id &&
                                        activeCycle &&
                                        p.cycle?.id === activeCycle.id,
                                    ),
                                  );

                                return (
                                  <div
                                    className="flex gap-2 ml-4"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {unpaidApprovedRequests.length > 0 && (
                                      <button
                                        onClick={() =>
                                          handlePayoutAllApprovedByReference(
                                            referenceNumber,
                                          )
                                        }
                                        disabled={loading}
                                        className="px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-1"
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
                                            d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                                          />
                                        </svg>
                                        Payout All (
                                        {unpaidApprovedRequests.length})
                                      </button>
                                    )}
                                    {paidApprovedRequests.length > 0 && (
                                      <button
                                        onClick={() =>
                                          openRefundModal(
                                            member?.id || "",
                                            referenceNumber,
                                          )
                                        }
                                        disabled={loading}
                                        className="px-3 py-1.5 bg-amber-600 text-white text-sm rounded-lg hover:bg-amber-700 disabled:opacity-50 flex items-center gap-1"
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
                                            d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                                          />
                                        </svg>
                                        Refund All (
                                        {paidApprovedRequests.length})
                                      </button>
                                    )}
                                  </div>
                                );
                              })()}
                          </div>
                        </div>

                        {/* Expandable Share List - Shows each share in this request */}
                        {isExpanded && (
                          <div className="bg-white p-4 space-y-3">
                            {requests.map((request) => (
                              <div
                                key={request.id}
                                className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition-colors"
                              >
                                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                                      <p className="font-semibold text-gray-900 text-lg">
                                        Share #{request.share.shareNumber}
                                      </p>
                                      {request.status === "APPROVED" &&
                                        activeCycle &&
                                        (payouts.some(
                                          (p) =>
                                            p.share?.id === request.share.id &&
                                            p.cycle?.id === activeCycle.id,
                                        ) ? (
                                          <span className="px-2 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 flex items-center gap-1">
                                            <svg
                                              className="w-3 h-3"
                                              fill="none"
                                              stroke="currentColor"
                                              viewBox="0 0 24 24"
                                            >
                                              <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M5 13l4 4L19 7"
                                              />
                                            </svg>
                                            Paid Out
                                          </span>
                                        ) : (
                                          <span className="px-2 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 flex items-center gap-1">
                                            <svg
                                              className="w-3 h-3"
                                              fill="none"
                                              stroke="currentColor"
                                              viewBox="0 0 24 24"
                                            >
                                              <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                              />
                                            </svg>
                                            Pending Payout
                                          </span>
                                        ))}
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
                                      <p>
                                        Cost:{" "}
                                        <span className="font-semibold text-gray-900">
                                          {request.cost.toLocaleString()} RWF
                                        </span>
                                      </p>
                                      <p className="col-span-2">
                                        Requested:{" "}
                                        {new Date(
                                          request.requestedAt,
                                        ).toLocaleString()}
                                      </p>
                                      {request.approvedAt && (
                                        <p className="col-span-2 text-green-600">
                                          Approved:{" "}
                                          {new Date(
                                            request.approvedAt,
                                          ).toLocaleString()}
                                        </p>
                                      )}
                                      {request.rejectedAt && (
                                        <p className="col-span-2 text-red-600">
                                          Rejected:{" "}
                                          {new Date(
                                            request.rejectedAt,
                                          ).toLocaleString()}
                                          {request.rejectionReason && (
                                            <span className="block text-xs mt-1">
                                              Reason: {request.rejectionReason}
                                            </span>
                                          )}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  {request.status === "PENDING" && (
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() =>
                                          openApprovalModal(request.id)
                                        }
                                        disabled={loading}
                                        className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:opacity-50"
                                      >
                                        Approve
                                      </button>
                                      <button
                                        onClick={() =>
                                          openRejectModal(request.id)
                                        }
                                        disabled={loading}
                                        className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50"
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  )}
                                  {request.status === "APPROVED" &&
                                    activeCycle &&
                                    (() => {
                                      const isPaidOut = payouts.some(
                                        (p) =>
                                          p.share?.id === request.share.id &&
                                          p.cycle?.id === activeCycle.id,
                                      );
                                      const payout = payouts.find(
                                        (p) =>
                                          p.share?.id === request.share.id &&
                                          p.cycle?.id === activeCycle.id,
                                      );

                                      return (
                                        <div className="flex gap-2">
                                          {!isPaidOut ? (
                                            <button
                                              onClick={() =>
                                                handlePayoutApprovedRequest(
                                                  request,
                                                )
                                              }
                                              disabled={loading}
                                              className="px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-1"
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
                                                  d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                                                />
                                              </svg>
                                              Record Payout
                                            </button>
                                          ) : (
                                            <button
                                              onClick={() =>
                                                payout &&
                                                handleRefundPayout(payout.id)
                                              }
                                              disabled={loading || !payout}
                                              className="px-3 py-1.5 bg-amber-600 text-white text-sm rounded-lg hover:bg-amber-700 disabled:opacity-50 flex items-center gap-1"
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
                                                  d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                                                />
                                              </svg>
                                              Refund Payout
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })()}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  },
                );
              })()}
            </div>
          )}
        </div>

        {/* About Double Management */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden p-6">
          <h3 className="text-lg font-semibold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent mb-4">
            About Double Management
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Double Management allows you to handle double purchase requests from
            members who want to purchase additional shares.
          </p>
          <div className="bg-gray-50 border-l-4 border-gray-500 rounded-r-lg p-4">
            <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
              <svg
                className="w-5 h-5 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              How it works:
            </h4>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
              <li>Members can request to purchase a double (second share)</li>
              <li>Administrators can approve or reject these requests</li>
              <li>
                Once approved, administrators can record payouts for the
                approved shares
              </li>
              <li>Track all double purchase requests and their statuses</li>
            </ul>
          </div>
        </div>

        {/* Request Double Modal */}
        {showRequestModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-semibold text-gray-900">
                Request Double Purchase
              </h3>
              <hr className="my-4" />

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Member
                  </label>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select Member</option>
                    {members
                      .sort((a, b) => a.fullName.localeCompare(b.fullName))
                      .map((member) => {
                        const availableShareCount = shares.filter((s) => {
                          if (!s.member || s.member.id !== member.id)
                            return false;

                          // Check if share has been paid in active cycle
                          const hasPayoutInActiveCycle =
                            activeCycle &&
                            payouts.some(
                              (p) =>
                                p.share?.id === s.id &&
                                p.cycle?.id === activeCycle.id,
                            );
                          if (hasPayoutInActiveCycle) return false;

                          // Check if share has approved or pending double request
                          const hasDoubleRequest = doubleRequests.some(
                            (dr) =>
                              dr.shareId === s.id &&
                              (dr.status === "APPROVED" ||
                                dr.status === "PENDING"),
                          );
                          if (hasDoubleRequest) return false;

                          return true;
                        }).length;
                        return (
                          <option key={member.id} value={member.id}>
                            {member.fullName} ({availableShareCount} available
                            share{availableShareCount !== 1 ? "s" : ""})
                          </option>
                        );
                      })}
                  </select>
                </div>

                {/* Member Financial Status Warning */}
                {selectedMemberId &&
                  (memberArrears > 0 || memberPenalties > 0) && (
                    <div className="bg-red-50 border-2 border-red-300 rounded-lg p-4">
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
                        <div className="flex-1">
                          <h4 className="font-bold text-red-900 text-base mb-2">
                            Cannot Request Double Purchase
                          </h4>
                          <p className="text-sm text-red-800 mb-3">
                            {memberArrears > 0 && memberPenalties > 0
                              ? "This member has outstanding arrears and penalties due that must be paid in full before requesting a double purchase."
                              : memberArrears > 0
                                ? "This member has outstanding arrears that must be paid in full before requesting a double purchase."
                                : "This member has outstanding penalties due that must be paid in full before requesting a double purchase."}
                          </p>
                          <div className="space-y-1.5">
                            {memberArrears > 0 && (
                              <div className="flex justify-between items-center bg-red-100 rounded px-3 py-2">
                                <span className="text-sm font-semibold text-red-900">
                                  Outstanding Arrears (Balance):
                                </span>
                                <span className="text-sm font-bold text-red-900">
                                  {memberArrears.toLocaleString()} RWF
                                </span>
                              </div>
                            )}
                            {memberPenalties > 0 && (
                              <div className="flex justify-between items-center bg-red-100 rounded px-3 py-2">
                                <span className="text-sm font-semibold text-red-900">
                                  Penalties Due (Balance):
                                </span>
                                <span className="text-sm font-bold text-red-900">
                                  {memberPenalties.toLocaleString()} RWF
                                </span>
                              </div>
                            )}
                            {memberArrears > 0 && memberPenalties > 0 && (
                              <div className="flex justify-between items-center bg-red-200 rounded px-3 py-2 mt-2">
                                <span className="text-sm font-bold text-red-900">
                                  Total Balance Due:
                                </span>
                                <span className="text-base font-bold text-red-900">
                                  {(
                                    memberArrears + memberPenalties
                                  ).toLocaleString()}{" "}
                                  RWF
                                </span>
                              </div>
                            )}
                          </div>
                          <p className="text-xs text-red-700 mt-3 italic">
                            {memberArrears > 0 && memberPenalties > 0
                              ? "Please pay all outstanding arrears and penalties before submitting a double purchase request."
                              : memberArrears > 0
                                ? "Please pay all outstanding arrears before submitting a double purchase request."
                                : "Please pay all outstanding penalties before submitting a double purchase request."}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                {/* Only show share selection if member has no arrears or penalties */}
                {selectedMemberId &&
                  memberArrears === 0 &&
                  memberPenalties === 0 &&
                  !checkingMemberStatus &&
                  memberShares.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Shares ({memberShares.length} available)
                      </label>
                      <div className="border border-gray-300 rounded-lg p-3 space-y-2 max-h-40 overflow-y-auto">
                        {memberShares.map((share) => (
                          <label
                            key={share.id}
                            className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
                          >
                            <input
                              type="checkbox"
                              checked={selectedShareIds.includes(share.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedShareIds([
                                    ...selectedShareIds,
                                    share.id,
                                  ]);
                                } else {
                                  setSelectedShareIds(
                                    selectedShareIds.filter(
                                      (id) => id !== share.id,
                                    ),
                                  );
                                }
                              }}
                              className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                            />
                            <span className="text-sm text-gray-900">
                              Share #{share.shareNumber}
                            </span>
                          </label>
                        ))}
                      </div>
                      <div className="mt-2 flex gap-2">
                        <button
                          onClick={() =>
                            setSelectedShareIds(memberShares.map((s) => s.id))
                          }
                          className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                        >
                          Select All
                        </button>
                        <button
                          onClick={() => setSelectedShareIds([])}
                          className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                        >
                          Clear All
                        </button>
                      </div>
                    </div>
                  )}

                {selectedMemberId &&
                  memberArrears === 0 &&
                  memberPenalties === 0 &&
                  !checkingMemberStatus &&
                  memberShares.length === 0 &&
                  (() => {
                    const allMemberShares = shares.filter(
                      (s) => s.member?.id === selectedMemberId,
                    );

                    if (allMemberShares.length === 0) {
                      return (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                          <p className="text-sm text-yellow-800">
                            This member has no shares.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-sm font-semibold text-blue-900 mb-3">
                          This member has {allMemberShares.length} share
                          {allMemberShares.length !== 1 ? "s" : ""}, but all are
                          unavailable:
                        </p>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {allMemberShares.map((share) => {
                            const hasPayout =
                              activeCycle &&
                              payouts.some(
                                (p) =>
                                  p.share?.id === share.id &&
                                  p.cycle?.id === activeCycle.id,
                              );
                            const hasDoubleRequest = doubleRequests.some(
                              (dr) =>
                                dr.shareId === share.id &&
                                (dr.status === "APPROVED" ||
                                  dr.status === "PENDING"),
                            );

                            const reasons = [];
                            if (hasPayout) reasons.push("Already paid out");
                            if (hasDoubleRequest) {
                              const request = doubleRequests.find(
                                (dr) => dr.shareId === share.id,
                              );
                              reasons.push(
                                `Double request ${request?.status.toLowerCase()}`,
                              );
                            }

                            return (
                              <div
                                key={share.id}
                                className="block bg-white border border-gray-300 rounded p-3 opacity-60"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex-1">
                                    <p className="text-sm font-semibold text-gray-500">
                                      Share #{share.shareNumber}
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    {reasons.length > 0 && (
                                      <div className="space-y-1">
                                        {reasons.map((reason, idx) => (
                                          <span
                                            key={idx}
                                            className="block text-xs px-2 py-0.5 bg-red-100 text-red-700 rounded"
                                          >
                                            {reason}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cost (RWF)
                  </label>
                  <input
                    type="number"
                    value={requestCost}
                    onChange={(e) => setRequestCost(Number(e.target.value))}
                    className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg"
                    placeholder="Enter cost for double purchase"
                  />
                </div>

                {selectedMemberId && selectedShareIds.length > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm font-semibold text-blue-900 mb-2">
                      Selected: {selectedShareIds.length} share
                      {selectedShareIds.length !== 1 ? "s" : ""}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedShareIds.map((shareId) => {
                        const share = shares.find((s) => s.id === shareId);
                        return (
                          <span
                            key={shareId}
                            className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded"
                          >
                            Share #{share?.shareNumber}
                          </span>
                        );
                      })}
                    </div>
                    <p className="text-xs text-blue-700 mt-2">
                      Total cost:{" "}
                      {(requestCost * selectedShareIds.length).toLocaleString()}{" "}
                      RWF
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowRequestModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 bg-gray-600 text-white border border-gray-300 rounded-lg hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRequestDouble}
                  disabled={
                    !selectedMemberId ||
                    selectedShareIds.length === 0 ||
                    !requestCost ||
                    loading ||
                    memberArrears > 0 ||
                    memberPenalties > 0 ||
                    checkingMemberStatus
                  }
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {checkingMemberStatus
                    ? "Checking status..."
                    : loading
                      ? "Submitting..."
                      : `Submit ${selectedShareIds.length > 0 ? selectedShareIds.length : ""} Request${selectedShareIds.length !== 1 ? "s" : ""}`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Refund Modal */}
        {showRefundModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Refund All Payouts
              </h3>

              {/* Show reference or member details */}
              {refundReferenceNumber &&
                (() => {
                  const referenceRequests = doubleRequests.filter(
                    (r) =>
                      r.referenceNumber === refundReferenceNumber &&
                      r.status === "APPROVED" &&
                      activeCycle &&
                      payouts.some(
                        (p) =>
                          p.share?.id === r.share.id &&
                          p.cycle?.id === activeCycle.id,
                      ),
                  );
                  return referenceRequests.length > 0 ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                      <p className="text-sm text-amber-900 font-semibold mb-2">
                        Reference:{" "}
                        <span className="font-mono bg-white px-2 py-0.5 rounded border border-amber-300">
                          {refundReferenceNumber}
                        </span>
                      </p>
                      <p className="text-sm text-amber-900 mb-2">
                        {referenceRequests[0].share.member?.fullName} -{" "}
                        {referenceRequests.length} Paid Share
                        {referenceRequests.length !== 1 ? "s" : ""}
                      </p>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {referenceRequests.map((req) => (
                          <div
                            key={req.id}
                            className="text-xs text-amber-800 bg-white px-2 py-1 rounded"
                          >
                            Share #{req.share.shareNumber} -{" "}
                            {req.cost.toLocaleString()} RWF
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })()}

              {refundMemberId &&
                !refundReferenceNumber &&
                (() => {
                  const memberRequests = doubleRequests.filter(
                    (r) =>
                      r.share.member?.id === refundMemberId &&
                      r.status === "APPROVED" &&
                      activeCycle &&
                      payouts.some(
                        (p) =>
                          p.share?.id === r.share.id &&
                          p.cycle?.id === activeCycle.id,
                      ),
                  );
                  return memberRequests.length > 0 ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                      <p className="text-sm text-amber-900 font-semibold mb-2">
                        {memberRequests[0].share.member?.fullName} -{" "}
                        {memberRequests.length} Paid Request
                        {memberRequests.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                  ) : null;
                })()}

              <hr className="my-4" />

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Refund Reason *
                  </label>
                  <textarea
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder="Enter reason for refunding all payouts..."
                  />
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-sm text-amber-800">
                    <strong>Note:</strong> This will refund all paid out
                    approved requests for this{" "}
                    {refundReferenceNumber ? "reference" : "member"}. This
                    action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowRefundModal(false);
                    setRefundReason("");
                    setRefundMemberId(null);
                    setRefundReferenceNumber(null);
                  }}
                  className="px-4 py-2 bg-gray-600 text-white border border-gray-300 rounded-lg hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRefundAllPayoutsForMember}
                  disabled={!refundReason.trim() || loading}
                  className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50"
                >
                  {loading ? "Refunding..." : "Refund All Payouts"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Approval Modal */}
        {showApprovalModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                {approvalMode === "single"
                  ? "Approve Request"
                  : "Approve All Requests"}
              </h3>

              {/* Show request details */}
              {approvalMode === "single" &&
                approvalRequestId &&
                (() => {
                  const request = doubleRequests.find(
                    (r) => r.id === approvalRequestId,
                  );
                  return request ? (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                      <p className="text-sm text-blue-900">
                        <span className="font-semibold">Reference:</span>{" "}
                        <span className="font-mono bg-white px-2 py-0.5 rounded border border-blue-300">
                          {request.referenceNumber}
                        </span>
                      </p>
                      <p className="text-sm text-blue-900 mt-1">
                        <span className="font-semibold">Member:</span>{" "}
                        {request.share.member?.fullName} (Share #
                        {request.share.shareNumber})
                      </p>
                      <p className="text-sm text-blue-900 mt-1">
                        <span className="font-semibold">Cost:</span>{" "}
                        {request.cost.toLocaleString()} RWF
                      </p>
                    </div>
                  ) : null;
                })()}

              {approvalMode === "bulk" &&
                approvalReferenceNumber &&
                (() => {
                  const referenceRequests = doubleRequests.filter(
                    (r) =>
                      r.referenceNumber === approvalReferenceNumber &&
                      r.status === "PENDING",
                  );
                  return referenceRequests.length > 0 ? (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                      <p className="text-sm text-blue-900 font-semibold mb-2">
                        Reference:{" "}
                        <span className="font-mono bg-white px-2 py-0.5 rounded border border-blue-300">
                          {approvalReferenceNumber}
                        </span>
                      </p>
                      <p className="text-sm text-blue-900 mb-2">
                        {referenceRequests[0].share.member?.fullName} -{" "}
                        {referenceRequests.length} Share
                        {referenceRequests.length !== 1 ? "s" : ""}
                      </p>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {referenceRequests.map((req) => (
                          <div
                            key={req.id}
                            className="text-xs text-blue-800 bg-white px-2 py-1 rounded"
                          >
                            Share #{req.share.shareNumber} -{" "}
                            {req.cost.toLocaleString()} RWF
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })()}

              {approvalMode === "bulk" &&
                approvalMemberId &&
                (() => {
                  const memberRequests = doubleRequests.filter(
                    (r) =>
                      r.share.member?.id === approvalMemberId &&
                      r.status === "PENDING",
                  );
                  return memberRequests.length > 0 ? (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                      <p className="text-sm text-blue-900 font-semibold mb-2">
                        {memberRequests[0].share.member?.fullName} -{" "}
                        {memberRequests.length} Request
                        {memberRequests.length !== 1 ? "s" : ""}
                      </p>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {memberRequests.map((req) => (
                          <div
                            key={req.id}
                            className="text-xs text-blue-800 bg-white px-2 py-1 rounded"
                          >
                            <span className="font-mono">
                              {req.referenceNumber}
                            </span>{" "}
                            - Share #{req.share.shareNumber} -{" "}
                            {req.cost.toLocaleString()} RWF
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })()}

              <hr className="my-4" />

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Double Purchase Rate *
                  </label>
                  {doublePurchaseRates.length > 0 ? (
                    <select
                      value={selectedDoubleRate}
                      onChange={(e) => setSelectedDoubleRate(e.target.value)}
                      className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                      <option value="">Select a rate...</option>
                      {doublePurchaseRates.map((rate, index) => (
                        <option key={index} value={rate.name}>
                          {rate.name} - {rate.amount.toLocaleString()} RWF
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <p className="text-sm text-yellow-800">
                        <strong>Warning:</strong> No double purchase rates
                        configured. Please add rates in the Settings before
                        approving requests.
                      </p>
                    </div>
                  )}
                </div>

                {approvalMode === "bulk" && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm text-green-800">
                      <strong>Note:</strong> This rate will be applied to all
                      pending requests for this member.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowApprovalModal(false);
                    setSelectedDoubleRate("");
                    setApprovalRequestId(null);
                    setApprovalMemberId(null);
                    setApprovalReferenceNumber(null);
                  }}
                  className="px-4 py-2 bg-gray-600 text-white border border-gray-300 rounded-lg hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitApproval}
                  disabled={
                    !selectedDoubleRate ||
                    loading ||
                    doublePurchaseRates.length === 0
                  }
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {loading
                    ? "Approving..."
                    : approvalMode === "single"
                      ? "Approve Request"
                      : "Approve All"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Rejection Modal */}
        {showRejectModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                {rejectMode === "single"
                  ? "Reject Request"
                  : "Reject All Requests"}
              </h3>

              {/* Show request details */}
              {rejectMode === "single" &&
                rejectRequestId &&
                (() => {
                  const request = doubleRequests.find(
                    (r) => r.id === rejectRequestId,
                  );
                  return request ? (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                      <p className="text-sm text-red-900">
                        <span className="font-semibold">Reference:</span>{" "}
                        <span className="font-mono bg-white px-2 py-0.5 rounded border border-red-300">
                          {request.referenceNumber}
                        </span>
                      </p>
                      <p className="text-sm text-red-900 mt-1">
                        <span className="font-semibold">Member:</span>{" "}
                        {request.share.member?.fullName} (Share #
                        {request.share.shareNumber})
                      </p>
                      <p className="text-sm text-red-900 mt-1">
                        <span className="font-semibold">Cost:</span>{" "}
                        {request.cost.toLocaleString()} RWF
                      </p>
                    </div>
                  ) : null;
                })()}

              {rejectMode === "bulk" &&
                rejectReferenceNumber &&
                (() => {
                  const referenceRequests = doubleRequests.filter(
                    (r) =>
                      r.referenceNumber === rejectReferenceNumber &&
                      r.status === "PENDING",
                  );
                  return referenceRequests.length > 0 ? (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                      <p className="text-sm text-red-900 font-semibold mb-2">
                        Reference:{" "}
                        <span className="font-mono bg-white px-2 py-0.5 rounded border border-red-300">
                          {rejectReferenceNumber}
                        </span>
                      </p>
                      <p className="text-sm text-red-900 mb-2">
                        {referenceRequests[0].share.member?.fullName} -{" "}
                        {referenceRequests.length} Share
                        {referenceRequests.length !== 1 ? "s" : ""}
                      </p>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {referenceRequests.map((req) => (
                          <div
                            key={req.id}
                            className="text-xs text-red-800 bg-white px-2 py-1 rounded"
                          >
                            Share #{req.share.shareNumber} -{" "}
                            {req.cost.toLocaleString()} RWF
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })()}

              {rejectMode === "bulk" &&
                rejectMemberId &&
                (() => {
                  const memberRequests = doubleRequests.filter(
                    (r) =>
                      r.share.member?.id === rejectMemberId &&
                      r.status === "PENDING",
                  );
                  return memberRequests.length > 0 ? (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                      <p className="text-sm text-red-900 font-semibold mb-2">
                        {memberRequests[0].share.member?.fullName} -{" "}
                        {memberRequests.length} Request
                        {memberRequests.length !== 1 ? "s" : ""}
                      </p>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {memberRequests.map((req) => (
                          <div
                            key={req.id}
                            className="text-xs text-red-800 bg-white px-2 py-1 rounded"
                          >
                            <span className="font-mono">
                              {req.referenceNumber}
                            </span>{" "}
                            - Share #{req.share.shareNumber} -{" "}
                            {req.cost.toLocaleString()} RWF
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })()}

              <hr className="my-4" />

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rejection Reason *
                  </label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="Enter reason for rejection..."
                  />
                </div>

                {rejectMode === "bulk" && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <p className="text-sm text-yellow-800">
                      <strong>Note:</strong> This reason will be applied to all
                      pending requests for this member.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowRejectModal(false);
                    setRejectReason("");
                    setRejectRequestId(null);
                    setRejectMemberId(null);
                    setRejectReferenceNumber(null);
                  }}
                  className="px-4 py-2 bg-gray-600 text-white border border-gray-300 rounded-lg hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitRejection}
                  disabled={!rejectReason.trim() || loading}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {loading
                    ? "Rejecting..."
                    : rejectMode === "single"
                      ? "Reject Request"
                      : "Reject All"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Report Modal */}
        {showReportModal &&
          (() => {
            const report = generateReportData();

            return (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
                  {/* Header */}
                  <div className="sticky top-0 bg-gradient-to-r from-gray-600 to-gray-700 text-white p-6 rounded-t-2xl z-10">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-2xl font-bold mb-1">
                          Double Purchase Report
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
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white rounded-xl p-4 border-2 border-gray-200">
                        <div className="text-xs text-gray-500 uppercase mb-1">
                          Total Requests
                        </div>
                        <div className="text-2xl font-bold text-gray-900">
                          {report.summary.totalRequests}
                        </div>
                      </div>
                      <div className="bg-yellow-50 rounded-xl p-4 border-2 border-yellow-200">
                        <div className="text-xs text-yellow-700 uppercase mb-1">
                          Pending
                        </div>
                        <div className="text-2xl font-bold text-yellow-900">
                          {report.summary.pendingRequests}
                        </div>
                      </div>
                      <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200">
                        <div className="text-xs text-green-700 uppercase mb-1">
                          Approved
                        </div>
                        <div className="text-2xl font-bold text-green-900">
                          {report.summary.approvedRequests}
                        </div>
                      </div>
                      <div className="bg-red-50 rounded-xl p-4 border-2 border-red-200">
                        <div className="text-xs text-red-700 uppercase mb-1">
                          Rejected
                        </div>
                        <div className="text-2xl font-bold text-red-900">
                          {report.summary.rejectedRequests}
                        </div>
                      </div>
                    </div>

                    {/* Financial Summary */}
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-5 border border-gray-200">
                      <h4 className="font-semibold text-gray-800 mb-3 text-lg">
                        Financial Summary
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div>
                          <div className="text-xs text-gray-600 mb-1">
                            Total Cost
                          </div>
                          <div className="text-lg font-bold text-gray-900">
                            {report.summary.totalCost.toLocaleString()} RWF
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">
                            Approved Cost
                          </div>
                          <div className="text-lg font-bold text-green-700">
                            {report.summary.approvedCost.toLocaleString()} RWF
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">
                            Double Rate Amount
                          </div>
                          <div className="text-lg font-bold text-blue-700">
                            {report.summary.totalDoubleRateAmount.toLocaleString()}{" "}
                            RWF
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">Paid</div>
                          <div className="text-lg font-bold text-teal-700">
                            {report.summary.paidAmount.toLocaleString()} RWF
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">
                            Unpaid
                          </div>
                          <div className="text-lg font-bold text-orange-700">
                            {report.summary.unpaidApprovedAmount.toLocaleString()}{" "}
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
                                Pending
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">
                                Approved
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">
                                Rejected
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">
                                Paid Out
                              </th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">
                                Total Cost (RWF)
                              </th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">
                                Double Rate (RWF)
                              </th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">
                                Paid Amount (RWF)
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
                                  {stat.totalRequests}
                                </td>
                                <td className="px-4 py-3 text-sm text-center">
                                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                                    {stat.pending}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-center">
                                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                                    {stat.approved}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-center">
                                  <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                                    {stat.rejected}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-center">
                                  <span className="px-2 py-1 bg-teal-100 text-teal-800 rounded-full text-xs font-medium">
                                    {stat.paidOut}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-right font-bold text-gray-900">
                                  {stat.totalCost.toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-sm text-right font-bold text-blue-700">
                                  {stat.doubleRateAmount.toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-sm text-right font-bold text-teal-700">
                                  {stat.paidAmount.toLocaleString()}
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
                        {report.summary.totalRequests} total requests •{" "}
                        {report.summary.totalCost.toLocaleString()} RWF total
                        cost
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
                          Print Report
                        </button>
                        <button
                          onClick={() => {
                            exportReportToCSV();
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
      </div>
    </DashboardLayout>
  );
}
