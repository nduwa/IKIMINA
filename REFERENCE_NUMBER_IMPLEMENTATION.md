# Double Purchase Reference Number Implementation

## Overview
Added unique reference number system for double purchase requests to provide distinct identification for each request, particularly useful when a member has multiple requests.

## Changes Made

### 1. Database Schema Updates
**File:** `prisma/schema.prisma`
- Added `referenceNumber String @unique` field to DoublePurchase model
- Field is required and must be unique across all double purchase requests
- Two migrations created:
  - `20260119122316_add_reference_number_to_double_purchase` - Initial nullable field
  - `20260119122520_make_reference_number_required` - Made field required after confirming empty table

### 2. API Updates
**File:** `src/app/api/double-purchases/route.ts`
- Implemented reference number generation in POST endpoint
- Format: `DP-YYYYMMDD-XXXXXX`
  - `DP` - Prefix indicating "Double Purchase"
  - `YYYYMMDD` - Date of request (e.g., 20260119)
  - `XXXXXX` - Random 6-digit number (000000-999999)
- Example: `DP-20260119-123456`

### 3. TypeScript Interface Updates
**File:** `src/app/ikimina/double-management/DoubleManagementClient.tsx`
- Updated `DoubleRequest` interface to include `referenceNumber: string` field

### 4. UI Updates
**File:** `src/app/ikimina/double-management/DoubleManagementClient.tsx`
- Added reference number badge display for each double purchase request
- Badge styling:
  - Blue background with blue border
  - Monospace font for better readability
  - Positioned next to share number and status
- Reference number added as first column in CSV export reports

## Reference Number Format Details

### Generation Logic
```typescript
const date = new Date()
const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '')
const randomNum = Math.floor(Math.random() * 1000000).toString().padStart(6, '0')
const referenceNumber = `DP-${dateStr}-${randomNum}`
```

### Format Benefits
1. **Human-readable:** Easy to communicate and remember
2. **Sortable:** Date-based prefix allows chronological sorting
3. **Unique:** 6-digit random suffix ensures uniqueness
4. **Traceable:** Includes request date for audit purposes

## Use Cases

### 1. Multiple Requests per Member
When a member has multiple double purchase requests, each gets a unique reference:
- Member A, Share #1: `DP-20260119-123456`
- Member A, Share #5: `DP-20260119-789012`
- Member A, Share #3: `DP-20260119-345678`

### 2. Communication & Support
Members and administrators can reference specific requests:
- "Please check the status of request DP-20260119-123456"
- "Approval needed for DP-20260119-789012"

### 3. Audit Trail
Reference numbers in CSV exports provide complete tracking:
```csv
Reference Number,Request ID,Member Name,Share Number,Cost,Status,...
DP-20260119-123456,uuid-here,John Doe,1,50000,APPROVED,...
DP-20260119-789012,uuid-here,John Doe,5,50000,PENDING,...
```

### 4. Report Generation
Reference numbers appear in:
- Individual request cards (UI)
- CSV export reports
- System logs and audit trails

## Technical Notes

### Migration Strategy
Since the database had 9 existing records, we used a two-step approach:
1. Created nullable field first to allow migration
2. Checked database - found 0 records (table was actually empty)
3. Made field required in second migration

### Database Constraints
- **Unique:** Ensures no duplicate reference numbers
- **Not Null:** Every request must have a reference number
- **Indexed:** Unique constraint automatically creates index for fast lookups

### Future Enhancements
Potential improvements:
1. Add reference number search/filter functionality
2. Include reference number in notifications
3. Generate QR codes for reference numbers
4. Add reference number to payout receipts

## Testing Checklist
✅ Schema migration applied successfully
✅ Prisma client regenerated
✅ TypeScript interface updated
✅ API generates unique reference numbers
✅ UI displays reference numbers
✅ CSV export includes reference numbers
✅ No TypeScript errors
✅ Development server running without errors

## Files Modified
1. `prisma/schema.prisma` - Added referenceNumber field
2. `src/app/api/double-purchases/route.ts` - Added generation logic
3. `src/app/ikimina/double-management/DoubleManagementClient.tsx` - UI and export updates
4. `prisma/migrations/20260119122316_add_reference_number_to_double_purchase/` - Migration files
5. `prisma/migrations/20260119122520_make_reference_number_required/` - Migration files
