# Logged Member Information - Updated
**Date**: February 10, 2026  
**Member**: GWIZA Diana  
**Phone**: 0782289350  
**IKIMINA**: UMUCYO

---

## Active Cycle Information

| Field | Value |
|-------|-------|
| **Cycle Name** | Pompo |
| **Cycle Number** | 4 |
| **Start Date** | December 13, 2025 |
| **Current Date** | February 10, 2026 |
| **Days Elapsed** | 59 days |
| **Weeks Elapsed** | 9 weeks |
| **Cycle Frequency** | WEEKLY |

---

## IKIMINA Settings (UMUCYO)

| Setting | Value |
|---------|-------|
| **Contribution Amount** | 22,000 RWF per share per week |
| **Late Fee Before Payout** | 1,000 RWF |
| **Late Fee After Payout** | 2,000 RWF |
| **Absence Fee** | 0 RWF |
| **Penalty Grace Days** | 0 days |

---

## Member Shares

**Total Shares**: 2

### Share #1
- **Contributions Made**: 2
- **Contribution Amount**: 44,000 RWF (2 × 22,000)
- **Dates**:
  - February 10, 2026: 22,000 RWF
  - February 10, 2026: 22,000 RWF

### Share #2
- **Contributions Made**: 2
- **Contribution Amount**: 44,000 RWF (2 × 22,000)
- **Dates**:
  - February 10, 2026: 22,000 RWF
  - February 10, 2026: 22,000 RWF

---

## Financial Summary

### Contributions

| Metric | Calculation | Amount |
|--------|-------------|--------|
| **Expected Total** | 9 weeks × 22,000 × 2 shares | **396,000 RWF** |
| **Paid** | 2 × 22,000 × 2 shares | **88,000 RWF** |
| **Arrears** | 396,000 - 88,000 | **308,000 RWF** |
| **Arrears Count** | (9-2) + (9-2) | **14 missed contributions** |

### Penalties (NEW FORMULA: Weeks × Rate × Shares)

| Metric | Calculation | Amount |
|--------|-------------|--------|
| **Expected Penalty** | 9 weeks × 1,000 × 2 shares | **18,000 RWF** |
| **Total Recorded** | 3 penalties | **27,000 RWF** |
| **Paid Penalties** | 2 penalties | **18,000 RWF** ✓ |
| **Unpaid Penalties** | 1 penalty | **9,000 RWF** ✗ |
| **Gap (To Be Applied)** | 18,000 - 9,000 | **9,000 RWF** |

### Recorded Penalty Details

1. **LATE_CONTRIBUTION** - Week 1
   - Amount: 9,000 RWF
   - Status: ✓ PAID
   - Date: February 10, 2026

2. **MISSED_CONTRIBUTION** - Week 2
   - Amount: 9,000 RWF
   - Status: ✗ UNPAID
   - Date: February 10, 2026

3. **LATE_CONTRIBUTION** - Week 3
   - Amount: 9,000 RWF
   - Status: ✓ PAID
   - Date: February 10, 2026

---

## Dashboard Display Values

### Overview Tab - Summary Cards

1. **Total Paid Card**
   - Formula: Contributions Paid + Penalties Paid
   - Value: 88,000 + 18,000 = **106,000 RWF**
   - Label: "Contributions + Penalties"

2. **Contributions Card**
   - Value: **88,000 RWF**
   - Label: "4 contributions made"

3. **Arrears Card**
   - Value: **308,000 RWF**
   - Label: "14 missed contributions"

4. **Penalties Card**
   - Value: **9,000 RWF**
   - Label: "1 unpaid penalties"

### Overview Tab - Financial Overview

#### Contributions Summary
- Total Expected: **396,000 RWF**
- Paid: **88,000 RWF**
- Arrears: **308,000 RWF**
- Payment Status: "4 Arrears"

#### Penalties Summary
- Total Penalties: **27,000 RWF** (3 records)
- Paid: **18,000 RWF** (2 paid)
- Unpaid: **9,000 RWF** (1 unpaid)
- Expected Unpaid: **18,000 RWF** (9 weeks × 1,000 × 2 shares)
- Penalty Types: 2 types

### Contributions Tab

#### Summary Cards
1. **Total Expected**: 396,000 RWF
2. **Paid**: 88,000 RWF
3. **Arrears**: 308,000 RWF (14 missed)
4. **Expected Penalty**: 18,000 RWF (9 weeks × 1,000 × 2 shares)

#### Contribution Breakdown Table
Shows 4 contributions (2 per share) with dates and amounts.

### Penalties Tab

#### Summary Cards
1. **Total Penalties**: 27,000 RWF (3 penalties)
2. **Paid**: 18,000 RWF (2 paid)
3. **Unpaid**: 9,000 RWF (1 unpaid)

#### Penalty Warning
```
⚠️ Automatic Penalties May Apply

Penalty of 9,000 RWF will be applied

Formula: 9 weeks × 1,000 RWF rate × 2 shares = 18,000 RWF expected

Recorded unpaid: 9,000 RWF | Expected: 18,000 RWF
```

---

## Penalty Calculation Formula

### Current Implementation (UPDATED)

```
Expected Penalty = Weeks Elapsed × Penalty Rate × Number of Shares
Expected Penalty = 9 × 1,000 × 2
Expected Penalty = 18,000 RWF
```

### Previous Implementation (OLD - NO LONGER USED)

```
Expected Penalty = Missed Contributions × Penalty Rate
Expected Penalty = 14 × 1,000
Expected Penalty = 14,000 RWF
```

---

## API Responses

### GET /api/member-portal/contributions

```json
{
  "total": 396000,
  "paid": 88000,
  "arrears": 308000,
  "arrearsCount": 14,
  "expectedPerContribution": 22000,
  "totalShares": 2,
  "breakdown": [
    {
      "id": "...",
      "shareNumber": 1,
      "amount": 22000,
      "paidAt": "2026-02-10",
      "weekNumber": null,
      "cycleName": "Pompo",
      "shareArrearsAmount": 154000,
      "shareArrearsCount": 7
    },
    // ... 3 more contributions
  ]
}
```

### GET /api/member-portal/penalties

```json
{
  "total": 27000,
  "paid": 18000,
  "unpaid": 9000,
  "paidCount": 2,
  "unpaidCount": 1,
  "count": 3,
  "expectedUnpaidPenalties": 18000,
  "weeksOrMonthsElapsed": 9,
  "shareCount": 2,
  "penaltyRate": 1000,
  "details": [
    {
      "id": "...",
      "amount": 9000,
      "reason": "Late payment - Week 1",
      "penaltyType": "LATE_CONTRIBUTION",
      "isPaid": true,
      "paidAt": "2026-02-10T..."
    },
    // ... 2 more penalties
  ],
  "byType": {
    "LATE_CONTRIBUTION": {
      "count": 2,
      "total": 18000,
      "paid": 18000,
      "unpaid": 0
    },
    "MISSED_CONTRIBUTION": {
      "count": 1,
      "total": 9000,
      "paid": 0,
      "unpaid": 9000
    }
  }
}
```

---

## Key Metrics Summary

| Category | Metric | Value |
|----------|--------|-------|
| **Member** | Name | GWIZA Diana |
| | Phone | 0782289350 |
| | IKIMINA | UMUCYO |
| | Shares | 2 |
| **Cycle** | Name | Pompo (Cycle 4) |
| | Weeks Elapsed | 9 weeks |
| | Contribution Rate | 22,000 RWF/share/week |
| **Contributions** | Expected | 396,000 RWF |
| | Paid | 88,000 RWF (4 contributions) |
| | Arrears | 308,000 RWF (14 missed) |
| **Penalties** | Penalty Rate | 1,000 RWF/week/share |
| | Expected | 18,000 RWF |
| | Recorded Total | 27,000 RWF |
| | Paid | 18,000 RWF |
| | Unpaid | 9,000 RWF |
| | To Be Applied | 9,000 RWF |

---

## Status & Eligibility

### Double Purchase Eligibility
- **Can Request Double**: ❌ NO
- **Reason**: Has unpaid penalties (9,000 RWF) and arrears (308,000 RWF)
- **Requirement**: Must have arrears = 0 AND unpaid penalties = 0

### Payment Status
- **Contribution Status**: ⚠️ Behind (14 missed contributions)
- **Penalty Status**: ⚠️ Unpaid (9,000 RWF unpaid, 9,000 RWF to be applied)
- **Overall Status**: ⚠️ Needs Attention

---

## Actions Required

1. **Pay Outstanding Arrears**: 308,000 RWF (14 missed contributions)
2. **Pay Unpaid Penalties**: 9,000 RWF (current) + 9,000 RWF (to be applied) = 18,000 RWF total
3. **Catch Up on Contributions**: Make 14 contributions to be current with the cycle

---

**Note**: All calculations use the updated formula: **Weeks × Penalty Rate × Shares**
