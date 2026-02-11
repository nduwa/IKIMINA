# Contribution and Penalty Relationship

## Overview
Contributions and penalties are now linked. When you delete a contribution, all associated penalties are automatically deleted (CASCADE).

## Database Changes

### Schema Updates
- Added `contributionId` field to the `Penalty` model
- Added `penalties` relation to the `Contribution` model  
- Set up CASCADE delete: when a contribution is deleted, its penalties are auto-deleted

## API Changes

### POST /api/contributions
Now supports creating penalties along with contributions:

```json
{
  "shareId": "uuid",
  "cycleId": "uuid",
  "weekId": "uuid",
  "amount": 5000,
  "isLate": false,
  "arrears": 0,
  "penalties": [
    {
      "amount": 500,
      "reason": "Late payment penalty",
      "penaltyType": "LATE_CONTRIBUTION",
      "isAutoCalculated": true,
      "isPaid": false
    }
  ]
}
```

**Penalties array (optional):**
- `amount` (required): Penalty amount in RWF
- `reason` (optional): Description of the penalty
- `penaltyType` (optional): One of LATE_CONTRIBUTION, MISSED_CONTRIBUTION, etc. Default: LATE_CONTRIBUTION
- `isAutoCalculated` (optional): Whether penalty was calculated automatically. Default: true
- `isPaid` (optional): Whether penalty is already paid. Default: false

### DELETE /api/contributions/[id]
When you delete a contribution:
1. The contribution is removed from the database
2. **All related penalties are automatically deleted** (CASCADE)
3. Response confirms both contribution and penalties were removed

## Usage Examples

### Creating a contribution with penalty
```typescript
const response = await fetch('/api/contributions', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    shareId: 'share-123',
    cycleId: 'cycle-456',
    weekId: 'week-789',
    amount: 5000,
    isLate: true,
    penalties: [
      {
        amount: 500,
        reason: 'Late contribution for week 5',
        penaltyType: 'LATE_CONTRIBUTION'
      }
    ]
  })
})
```

### Deleting a contribution (and its penalties)
```typescript
const response = await fetch('/api/contributions/contrib-id', {
  method: 'DELETE'
})
// Result: Contribution AND all its penalties are deleted
```

## Benefits
1. **Data Integrity**: Penalties are always linked to their contributions
2. **Automatic Cleanup**: No orphaned penalties when contributions are deleted
3. **Audit Trail**: Can track which penalties were created for which contributions
4. **Batch Operations**: Create contribution and penalties in one transaction

## Migration
Run the migration to add the contributionId field:
```bash
npx prisma db push
```

## Notes
- Existing penalties (created before this update) have `contributionId = null`
- Formula-based penalties (calculated on-the-fly) are NOT stored in the database
- Only manually created or system-generated penalties are stored with the contribution link
