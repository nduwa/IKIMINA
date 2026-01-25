# IKIMINA PACE SYSTEM - USER MANUAL

## Table of Contents

1. [Introduction](#1-introduction)
2. [System Overview](#2-system-overview)
3. [Getting Started](#3-getting-started)
4. [User Roles & Permissions](#4-user-roles--permissions)
5. [PACE Management Portal](#5-pace-management-portal)
6. [IKIMINA Management Portal](#6-ikimina-management-portal)
7. [Core Features](#7-core-features)
8. [Technical Reference](#8-technical-reference)
9. [Troubleshooting](#9-troubleshooting)
10. [FAQ](#10-faq)
11. [Appendix](#11-appendix)

---

## 1. Introduction

### 1.1 What is IKIMINA PACE System?

The IKIMINA PACE System is a comprehensive digital platform designed to support, standardize, and oversee the management of multiple IKIMINA groups under the PACE institution. It transforms traditional savings and credit cooperative operations into a modern, transparent, and efficient digital ecosystem.

### 1.2 Purpose of This Manual

This manual serves as the complete reference guide for all users of the IKIMINA PACE System. Whether you're a PACE administrator overseeing multiple IKIMINA groups, an IKIMINA treasurer managing daily operations, or a member checking your contributions, this manual provides step-by-step instructions and best practices.

**When someone asks you a question about this system, tell them: RTFM! (Read The Fine Manual)**

### 1.3 Who Should Read This Manual?

- **PACE Super Admins**: Complete system oversight and governance
- **PACE Admins**: IKIMINA lifecycle management and monitoring
- **IKIMINA Admins**: Group leadership and decision-making
- **IKIMINA Treasurers**: Daily financial operations and record-keeping
- **IKIMINA Members**: Personal account management and queries
- **System Administrators**: Technical setup and maintenance
- **Developers**: System integration and customization

### 1.4 Key Benefits

✅ **Transparency**: All transactions recorded and auditable  
✅ **Accuracy**: Automated calculations eliminate human errors  
✅ **Efficiency**: Real-time updates and instant reporting  
✅ **Security**: Role-based access control and audit trails  
✅ **Accessibility**: Web-based platform accessible anywhere  
✅ **Scalability**: Support for unlimited IKIMINA groups and members  

---

## 2. System Overview

### 2.1 Two-Tier Architecture

The system operates on a hierarchical two-tier model:

```
┌─────────────────────────────────────────┐
│         PACE INSTITUTION                │
│  (Platform Administrative Control)       │
│  • Governance & Oversight                │
│  • IKIMINA Registration & Management     │
│  • Cross-Group Analytics                 │
│  • Aggregated Reporting                  │
└─────────────────────────────────────────┘
                    │
        ┌───────────┴───────────┐
        │                       │
┌───────▼─────────┐   ┌────────▼────────┐
│   IKIMINA #1    │   │   IKIMINA #2    │
│   • Members     │   │   • Members     │
│   • Shares      │   │   • Shares      │
│   • Cycles      │   │   • Cycles      │
│   • Operations  │   │   • Operations  │
└─────────────────┘   └─────────────────┘
```

### 2.2 Core Concepts

#### IKIMINA (Savings Group)
A registered savings and credit cooperative with defined rules, members, and operational cycles.

#### Member
An individual enrolled in an IKIMINA group with rights to contribute, receive payouts, and access loans.

#### Share
A membership unit representing one contribution stream. Members can hold multiple shares (e.g., Share #1, Share #5, Share #10).

#### Season
An annual or defined period during which shares are assigned and managed (e.g., "2026 Season").

#### Cycle
A recurring time period (weekly or monthly) during which contributions are collected and payouts are distributed.

#### Week
Subdivision of a cycle for weekly contribution tracking (applicable for weekly IKIMINA groups).

#### Contribution
Payment made by a share holder during a specific cycle or week.

#### Payout
Distribution of accumulated funds to a share holder based on the rotation schedule.

#### Double Purchase
Early payout mechanism allowing members to receive their turn ahead of schedule by paying a premium.

#### Loan
Credit facility provided to members from the group's pooled funds.

#### Penalty
Fees imposed for late contributions, missed payments, or policy violations.

#### RevEx (Revenue & Expense)
Income and expense tracking for the IKIMINA's financial operations.

---

## 3. Getting Started

### 3.1 System Requirements

#### For Users:
- **Modern Web Browser**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **Internet Connection**: Stable broadband or mobile data
- **Device**: Desktop, laptop, tablet, or smartphone
- **Screen Resolution**: Minimum 1024x768 (responsive design supports all sizes)

#### For System Administrators:
- **Server**: Node.js 18+ runtime environment
- **Database**: PostgreSQL 13+ database server
- **Operating System**: Linux (Ubuntu 20.04+), macOS, or Windows Server
- **Memory**: Minimum 2GB RAM (4GB+ recommended)
- **Storage**: 20GB+ available disk space

### 3.2 Accessing the System

#### Web Access
1. Open your web browser
2. Navigate to: `http://your-domain.com` or `http://localhost:3000` (development)
3. You will be redirected to the login page

#### First-Time Access
On initial system deployment, a default PACE Super Admin account is automatically created:
- **Email**: `pacerwanda@gmail.com`
- **Password**: `Pa$$word`

⚠️ **SECURITY NOTICE**: Change the default password immediately after first login!

### 3.3 Login Process

1. **Navigate to Login Page**
   - URL automatically redirects unauthenticated users to `/login`

2. **Enter Credentials**
   - Email or Phone Number
   - Password
   - Click "Sign In"

3. **Authentication**
   - System validates credentials
   - Updates last login timestamp
   - Creates authenticated session

4. **Dashboard Redirect**
   - PACE users → `/pace/dashboard`
   - IKIMINA users → `/ikimina/dashboard`

### 3.4 Password Requirements

Strong passwords must include:
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (recommended)

### 3.5 User Account Setup

#### For PACE Admins Creating IKIMINA Admins:
1. Navigate to **PACE → Users**
2. Click "Add New User"
3. Fill in user details:
   - Full Name
   - Email Address
   - Phone Number
   - National ID (NID) - optional
   - Role: Select from dropdown
   - Scope: IKIMINA
   - Assign to IKIMINA: Select group
4. System generates temporary password
5. Notify user via email/phone

#### For IKIMINA Admins Creating Members:
1. Navigate to **IKIMINA → Members**
2. Click "Add Member"
3. Enter member information
4. Assign shares during registration or later

---

## 4. User Roles & Permissions

### 4.1 Role Hierarchy

```
SUPER_ADMIN (Highest Authority)
    │
    ├── PACE_ADMIN
    │
    └── IKIMINA_ADMIN
            │
            ├── IKIMINA_TREASURER
            │
            └── IKIMINA_MEMBER
```

### 4.2 SUPER_ADMIN (Platform Owner)

**Scope**: PACE  
**Access Level**: Complete system control

**Permissions**:
- ✅ Create and manage PACE administrators
- ✅ Register and deactivate IKIMINA groups
- ✅ Access all IKIMINA data (read-only for oversight)
- ✅ View system-wide analytics and reports
- ✅ Manage module activations
- ✅ Configure platform-wide settings
- ✅ Review complete audit logs
- ✅ System maintenance and updates

**Typical Users**: Platform owners, system architects

### 4.3 PACE_ADMIN (PACE Administrator)

**Scope**: PACE  
**Access Level**: Multi-IKIMINA oversight

**Permissions**:
- ✅ Create and manage IKIMINA groups
- ✅ Monitor IKIMINA performance and compliance
- ✅ View aggregated financial reports
- ✅ Access read-only IKIMINA dashboards
- ✅ Generate cross-IKIMINA analytics
- ✅ Manage IKIMINA lifecycle (activation/suspension)
- ❌ Cannot modify individual IKIMINA transactions
- ❌ Cannot create PACE Super Admins

**Typical Users**: PACE institution staff, regional coordinators

### 4.4 IKIMINA_ADMIN (IKIMINA Administrator)

**Scope**: IKIMINA (Single Group)  
**Access Level**: Full group management

**Permissions**:
- ✅ Configure IKIMINA settings and rules
- ✅ Create and manage members
- ✅ Manage shares and seasons
- ✅ Create and manage cycles
- ✅ Approve loans and double purchases
- ✅ Manage penalties
- ✅ Generate group reports
- ✅ Create treasurer and member accounts
- ✅ Access all group financial data
- ❌ Cannot delete IKIMINA group
- ❌ Cannot access other IKIMINA groups

**Typical Users**: IKIMINA chairpersons, board members

### 4.5 IKIMINA_TREASURER (IKIMINA Treasurer)

**Scope**: IKIMINA (Single Group)  
**Access Level**: Operational financial management

**Permissions**:
- ✅ Record contributions
- ✅ Process payouts
- ✅ Record loan repayments
- ✅ Manage double purchase requests
- ✅ Apply penalties
- ✅ Track revenue and expenses (RevEx)
- ✅ View financial reports
- ✅ Update bank balance
- ✅ Export financial data
- ❌ Cannot modify IKIMINA settings
- ❌ Cannot approve loans (requires IKIMINA_ADMIN)
- ❌ Cannot create or delete members

**Typical Users**: Elected treasurers, financial officers

### 4.6 IKIMINA_MEMBER (Member)

**Scope**: IKIMINA (Single Group)  
**Access Level**: Personal account view

**Permissions**:
- ✅ View personal contribution history
- ✅ View personal shares and status
- ✅ View payout schedule
- ✅ View personal loan status
- ✅ View personal penalties
- ✅ View personal double purchase requests
- ✅ Receive notifications
- ✅ Update personal profile
- ❌ Cannot view other members' data
- ❌ Cannot perform any transactions
- ❌ Cannot access administrative features

**Typical Users**: IKIMINA group members

### 4.7 Scope-Based Access Control

#### PACE Scope
- Access to PACE management portal (`/pace/*`)
- Cross-IKIMINA visibility
- Platform administration tools

#### IKIMINA Scope
- Access to IKIMINA management portal (`/ikimina/*`)
- Single group operations
- Member-focused features

---

## 5. PACE Management Portal

### 5.1 PACE Dashboard Overview

**Path**: `/pace/dashboard`  
**Access**: SUPER_ADMIN, PACE_ADMIN

#### Key Metrics Display:
- **Total IKIMINA Groups**: Count of registered groups
- **Active IKIMINA**: Currently operational groups
- **Total Members**: Across all IKIMINA groups
- **Total Contributions**: Aggregate contribution amount
- **Total Payouts**: Aggregate payout amount
- **Active Loans**: Current outstanding loans
- **Pending Double Purchases**: Awaiting approval

#### Visual Analytics:
- Growth trends over time
- IKIMINA performance comparison
- Regional distribution maps (if applicable)
- Financial health indicators

### 5.2 IKIMINA Management

**Path**: `/pace/ikimina`

#### Creating New IKIMINA

1. **Navigate to IKIMINA Page**
   - Click "IKIMINA Management" in sidebar
   - Click "Register New IKIMINA" button

2. **Basic Information**
   ```
   • IKIMINA Name: [Required]
   • Location: [Optional]
   • Description: [Optional]
   • Registration Number: [Optional, Unique]
   ```

3. **Operational Configuration**
   ```
   • Cycle Type: Weekly / Monthly
   • Cycle Frequency: Weekly / Monthly
   • Contribution Amount: Default amount per share
   • Share Amount per Contribution: Optional fixed amount
   ```

4. **Financial Rules**
   ```
   • Grace Period Days: Days before late fees apply
   • Late Fee Before Payout: Penalty amount
   • Late Fee After Payout: Higher penalty amount
   • Absence Fee: Fee for missing meetings
   • Penalty Grace Days: Days before penalties apply
   ```

5. **Payout Configuration**
   ```
   • Payout Rules: Text description of rotation methodology
   • Max Shares Per Member: Default 2, adjustable
   ```

6. **Double Purchase Settings**
   ```
   • Enable Double Purchase: Yes / No
   • Double Purchase Rules: Terms and conditions
   • Double Purchase Rates: JSON object with rate tiers
     Example: {"6_cycles": 10000, "12_cycles": 5000}
   ```

7. **Loan Configuration**
   ```
   • Loan Rules: Text description of policies
   • Max Loan Amount: Maximum borrowing limit
   • Loan Interest Rate: Percentage (e.g., 10%)
   ```

8. **Activation**
   - Click "Create IKIMINA"
   - System assigns unique ID
   - IKIMINA appears in management list

#### Viewing IKIMINA Details

- **List View**: Table with all registered IKIMINA groups
- **Filters**: Active/Inactive, Location, Date range
- **Quick Stats**: Members, Active shares, Current cycle
- **Actions**: View details, Edit, Activate/Deactivate

#### Editing IKIMINA Settings

1. Click on IKIMINA name or "Edit" button
2. Modify allowed fields
3. Save changes
4. Changes are audit logged

#### Deactivating IKIMINA

⚠️ **Caution**: This prevents all operations for the group

1. Navigate to IKIMINA details
2. Click "Deactivate" button
3. Confirm action
4. IKIMINA status changes to inactive
5. Users cannot access IKIMINA dashboard

### 5.3 User Management

**Path**: `/pace/users`

#### User List View

Displays all system users with:
- Full Name
- Email
- Phone
- Role
- Scope
- Associated IKIMINA (if applicable)
- Status (Active/Inactive)
- Last Login
- Actions (View, Edit, Deactivate)

#### Creating New User

1. **Click "Create User"**

2. **User Details Form**
   ```
   • Full Name: [Required]
   • Email: [Required, Unique]
   • Phone: [Optional, Unique if provided]
   • National ID (NID): [Optional, Unique]
   • Personal ID (PID): [Optional, Unique]
   • Password: [Required, Auto-generate or manual]
   • Confirm Password: [Required]
   ```

3. **Role Assignment**
   ```
   • Role: Dropdown selection
     - PACE_ADMIN (for PACE staff)
     - IKIMINA_ADMIN (for group leaders)
     - IKIMINA_TREASURER (for group treasurers)
     - IKIMINA_MEMBER (for regular members)
   ```

4. **Scope Configuration**
   ```
   • Scope: Automatic based on role
     - PACE_ADMIN → PACE scope
     - Others → IKIMINA scope
   • Associated IKIMINA: [Required for IKIMINA scope users]
   ```

5. **Activation**
   - Click "Create User"
   - System generates account
   - Credentials sent to user (if email configured)

#### Password Management

- **Temporary Password**: Generated automatically
- **User Must Change**: On first login (best practice)
- **Password Reset**: Admin can reset via "Reset Password" button
- **Security**: Passwords hashed using bcrypt

#### User Deactivation

1. Locate user in list
2. Click "Deactivate" button
3. Confirm action
4. User cannot log in
5. Can be reactivated later

### 5.4 Module Management

**Path**: `/pace/modules`

IKIMINA groups can activate optional modules for enhanced functionality.

#### Available Modules:

1. **Loans Module**
   - Member loan requests and approvals
   - Repayment tracking
   - Interest calculations

2. **Double Purchase Module**
   - Early payout requests
   - Premium rate calculations
   - Rotation adjustments

3. **Penalties Module**
   - Automated late fee calculations
   - Manual penalty application
   - Payment tracking

4. **RevEx Module**
   - Revenue and expense tracking
   - Category management
   - Financial reporting

5. **Notifications Module**
   - System alerts and reminders
   - Email/SMS integration (if configured)
   - Announcement broadcasts

#### Activating Modules

1. Navigate to Module Management
2. View IKIMINA group's active modules
3. Toggle module activation
4. Module becomes available in IKIMINA dashboard

### 5.5 Monitoring & Analytics

**Path**: `/pace/monitoring`

#### Real-Time Dashboards

- **Financial Health**: Contribution rates, payout completion, loan defaults
- **Member Activity**: Active members, new registrations, churn rate
- **Operational Metrics**: Cycle completion, transaction volume
- **Risk Indicators**: Late payments, penalty accumulation, loan delinquency

#### Alert System

- **Critical Alerts**: Loan defaults, system errors
- **Warnings**: High late payment rates, low participation
- **Information**: New IKIMINA registration, milestone achievements

### 5.6 Audit Logs

**Path**: `/pace/audit-logs`

Complete audit trail of all system actions:
- **Who**: User who performed action
- **What**: Action type and description
- **When**: Timestamp of action
- **Where**: Entity type and ID
- **Details**: Old value vs. new value
- **IP Address**: Request origin

#### Filterable by:
- User
- Date range
- Action type
- Entity type

---

## 6. IKIMINA Management Portal

### 6.1 IKIMINA Dashboard

**Path**: `/ikimina/dashboard`  
**Access**: IKIMINA_ADMIN, IKIMINA_TREASURER, IKIMINA_MEMBER

#### For Admins & Treasurers:

**Key Metrics Cards:**
- 📊 **Total Members**: Count of active members
- 💰 **Total Contributions**: Sum of all contributions to date
- 💸 **Total Payouts**: Sum of all distributed payouts
- 🏦 **Bank Balance**: Current cash on hand
- 📈 **Active Shares**: Number of active share units
- 🔄 **Current Cycle**: Active cycle number and date range
- 📅 **Current Week**: Active week number (for weekly cycles)
- ⏰ **Pending Approvals**: Loans and double purchases awaiting action

**Quick Actions:**
- Record Contribution
- Process Payout
- Add Member
- Create Cycle
- View Reports

**Recent Activity Feed:**
- Latest contributions
- Recent payouts
- New member registrations
- Loan approvals
- System notifications

#### For Members:

**Personal Overview:**
- 📋 **My Shares**: List of assigned shares
- 💵 **My Contributions**: Total contributed to date
- 🎁 **My Payouts**: Total received payouts
- 💳 **My Loans**: Active loan balance
- ⚠️ **My Penalties**: Outstanding penalties
- 📆 **My Payout Schedule**: Upcoming payout turn

### 6.2 Member Management

**Path**: `/ikimina/members`  
**Access**: IKIMINA_ADMIN, IKIMINA_TREASURER (view only)

#### Member List View

**Table Columns:**
- Full Name
- Phone Number
- Email (if provided)
- National ID (NID)
- Active Shares Count
- Join Date
- Status
- Actions

**Features:**
- Search by name, phone, or ID
- Filter by active/inactive status
- Sort by any column
- Export to CSV/Excel

#### Adding New Member

1. **Click "Add Member" Button**

2. **Member Information Form**
   ```
   • Full Name: [Required]
   • Phone Number: [Required]
   • Email: [Optional]
   • National ID (NID): [Optional, Unique]
   • Personal ID (PID): [Optional, Unique]
   • Address: [Optional]
   • Join Date: [Auto-filled with today]
   ```

3. **Share Assignment (Optional)**
   - Can be done now or later
   - Select available share number(s)
   - Maximum per member: Defined in IKIMINA settings

4. **Create Member**
   - Click "Save Member"
   - Member appears in list
   - Can now be assigned shares and contribute

#### Editing Member Information

1. Click "Edit" button on member row
2. Modify allowed fields
3. Save changes
4. Audit log records update

#### Deactivating Member

⚠️ **Note**: Deactivation does not delete contribution history

1. Click "Deactivate" button
2. Confirm action
3. Member status changes to inactive
4. Cannot make new contributions
5. Historical data preserved

#### Member Detail View

Click on member name to see:
- **Personal Information**: Full profile
- **Share Assignments**: List of held shares
- **Contribution History**: All contributions with dates and amounts
- **Payout History**: All received payouts
- **Loan History**: All loans (past and present)
- **Penalty History**: All applied penalties
- **Double Purchase Requests**: All requests and statuses

### 6.3 Share Management

**Path**: `/ikimina/members` (integrated)

#### Understanding Shares

A **share** is a membership unit representing one contribution stream. Key points:
- Each share has a unique share number (e.g., Share #1, Share #5, Share #23)
- One member can hold multiple shares (up to max limit)
- Each share contributes independently
- Each share receives payout in rotation
- Shares are tied to seasons

#### Creating Shares

Shares are created in bulk or individually:

**Bulk Creation (Recommended for New Seasons):**
1. Navigate to Settings → Share Management
2. Click "Create Shares for Season"
3. Specify:
   - Season (e.g., "2026 Season")
   - Start Share Number (e.g., 1)
   - End Share Number (e.g., 50)
4. System creates all shares in range
5. Shares initially unassigned

**Individual Assignment:**
1. Go to Member Detail page
2. Click "Assign Share"
3. Select available share number
4. Confirm assignment

#### Share Status

- **Active**: Currently in use, making contributions
- **Inactive**: Temporarily suspended
- **Paid**: Completed full cycle, received payout

### 6.4 Season Management

**Path**: `/ikimina/settings` (seasons section)

#### What is a Season?

A season is a time-bound period (typically one year) during which shares are grouped and managed together.

**Example:**
- **Season Name**: "2026 Season"
- **Start Date**: January 1, 2026
- **End Date**: December 31, 2026
- **Shares**: Share #1 through Share #50

#### Creating a Season

1. **Navigate to Settings → Seasons**
2. **Click "Create Season"**
3. **Season Details Form**
   ```
   • Season Name: [Required] (e.g., "2026 Season")
   • Year: [Required] (e.g., 2026)
   • Start Date: [Required]
   • End Date: [Required]
   • Description: [Optional]
   ```
4. **Activation**
   - Click "Create Season"
   - Season appears in list
   - Can now assign shares to this season

#### Managing Seasons

- **One Active Season**: Only one season can be active at a time
- **Season Completion**: Mark season as completed when year ends
- **Historical Seasons**: Remain in system for audit purposes

### 6.5 Cycle Management

**Path**: `/ikimina/dashboard` (cycles section)

#### Understanding Cycles

A **cycle** is a recurring time period during which:
- Contributions are collected
- One or more payouts are distributed
- Loan repayments are made

**Cycle Types:**
- **Weekly**: Cycle runs for one week (7 days)
- **Monthly**: Cycle runs for one month (~30 days)

#### Creating a Cycle

1. **Navigate to Dashboard → Cycles**
2. **Click "Create Cycle"**
3. **Cycle Configuration**
   ```
   • Cycle Number: [Auto-increment or manual]
   • Start Date: [Required]
   • End Date: [Required, auto-calculated based on type]
   • Cycle Type: [Weekly/Monthly]
   • Bank Balance: [Optional, initial balance]
   ```
4. **Create Cycle**
   - Click "Create"
   - Cycle becomes available for contributions

#### Auto-Generate Weeks (Weekly Cycles)

For weekly cycles, the system can automatically create weeks:
1. After creating cycle, click "Generate Weeks"
2. System divides cycle period into weekly segments
3. Each week gets a unique week number
4. Contributions can be recorded per week

#### Activating a Cycle

- **One Active Cycle**: Only one cycle can be active at a time
- **Activation**: Click "Activate" on desired cycle
- **Current Cycle Badge**: Shows which cycle is active

#### Completing a Cycle

1. Verify all contributions recorded
2. Verify all payouts distributed
3. Click "Complete Cycle"
4. Cycle status changes to "Completed"
5. Cannot modify completed cycles (prevents tampering)

#### Locking a Cycle

- **Lock Feature**: Prevents further modifications
- **Use Case**: After reconciliation and approval
- **Unlock**: Can be unlocked by admin if needed

### 6.6 Contribution Management

**Path**: `/ikimina/contributions`  
**Access**: IKIMINA_ADMIN, IKIMINA_TREASURER

#### Recording Contributions

1. **Navigate to Contributions Page**
2. **Click "Record Contribution"**
3. **Contribution Form**
   ```
   • Select Member: [Dropdown of active members]
   • Select Share: [Dropdown of member's shares]
   • Select Cycle: [Current active cycle]
   • Select Week: [If weekly cycle, current week]
   • Amount: [Auto-filled with default amount, editable]
   • Payment Date: [Default today, can change]
   • Is Late?: [Checkbox]
   • Arrears: [Auto-calculated or manual entry]
   ```
4. **Submit Contribution**
   - Click "Save Contribution"
   - Contribution recorded in database
   - Member's contribution history updated
   - Cycle total updated

#### Bulk Contribution Recording

For efficiency, record multiple contributions at once:
1. Click "Bulk Record"
2. Select cycle and week
3. Table shows all active shares
4. Enter amounts for each share
5. Mark late payments
6. Save all contributions at once

#### Viewing Contribution History

**List View:**
- All contributions with filters
- Filter by cycle, week, member, share
- Sort by date, amount, status
- Export to CSV/Excel

**Member View:**
- Navigate to member detail page
- See all contributions for that member
- Grouped by share

#### Late Contributions

**Automatic Late Fee Calculation:**
- System compares payment date to cycle end date
- Applies grace period (if configured)
- Adds late fee amount (before or after payout)
- Records as "arrears" on contribution

**Manual Override:**
- Treasurer can manually mark as late
- Treasurer can adjust arrears amount

### 6.7 Payout Management

**Path**: `/ikimina/payouts`  
**Access**: IKIMINA_ADMIN, IKIMINA_TREASURER

#### Payout Rotation

The core of IKIMINA is the rotating payout system:
1. Each cycle, one or more members receive their payout
2. Payout amount = sum of all contributions in the cycle
3. Rotation order determined by share number or draw
4. Each share receives payout exactly once per full rotation

#### Processing a Payout

1. **Navigate to Payouts Page**
2. **Click "Process Payout"**
3. **Payout Form**
   ```
   • Select Share: [Dropdown of eligible shares]
   • Select Cycle: [Current active cycle]
   • Payout Amount: [Auto-calculated from cycle contributions]
   • Payout Type: [REGULAR or DOUBLE_PURCHASE]
   • Payment Date: [Default today]
   • Notes: [Optional]
   ```
4. **Validation**
   - System checks if share already paid in current rotation
   - Verifies sufficient funds in cycle
   - Checks for outstanding arrears (optional blocking)
5. **Confirm Payout**
   - Click "Confirm Payout"
   - Amount deducted from cycle balance
   - Share marked as paid for this cycle
   - Payout recorded in history

#### Payout Schedule

View rotation schedule:
- **Next in Line**: Shows which shares are due for payout
- **Past Payouts**: Historical payout records
- **Projected Schedule**: Estimated future payout dates

#### Payout Rules

Configurable rules (set in IKIMINA settings):
- **Arrears Blocking**: Cannot receive payout if contributions are in arrears
- **Penalty Blocking**: Cannot receive payout if penalties are unpaid
- **Minimum Contribution**: Must have contributed minimum percentage
- **Grace Periods**: Days after cycle end to clear arrears

### 6.8 Double Purchase Management

**Path**: `/ikimina/double-management`  
**Access**: IKIMINA_ADMIN, IKIMINA_TREASURER, IKIMINA_MEMBER (view own)

#### What is Double Purchase?

**Double Purchase** allows a member to receive their payout turn early (ahead of rotation schedule) by paying a premium fee. It's essentially "buying" someone else's turn.

#### Double Purchase Process Flow

```
Member Request → Treasurer Review → Admin Approval → Payout Processing
```

#### Requesting Double Purchase (Member)

1. **Navigate to Double Management**
2. **Click "Request Double Purchase"**
3. **Request Form**
   ```
   • Select Share: [My shares eligible for double]
   • Reason: [Optional text explanation]
   • Urgency: [Optional selection]
   ```
4. **Cost Calculation**
   - System calculates cost based on:
     * Remaining cycles until normal payout
     * Double purchase rate tier
     * IKIMINA's configured rates
   - Example: If 6 cycles remain and rate is 10,000 RWF, cost = 10,000 RWF
5. **Submit Request**
   - Click "Submit Request"
   - System generates unique reference number (e.g., `DP-20260119-123456`)
   - Request status: PENDING

#### Reviewing Double Purchase (Treasurer)

1. **Navigate to Double Management**
2. **View Pending Requests**
   - List shows all pending requests
   - Reference number for each request
   - Member name and share number
   - Requested date
   - Calculated cost
3. **Check Eligibility**
   - Verify member has no outstanding arrears
   - Verify member has no unpaid penalties
   - Verify share hasn't already received payout
   - Verify funds available in cycle

#### Approving/Rejecting Double Purchase (Admin)

1. **Navigate to Double Management**
2. **Click on Request**
3. **Review Details**
   - Member information
   - Share number
   - Cost calculation breakdown
   - Remaining cycles
4. **Decision**
   - **Approve**: Click "Approve"
     * System processes payout immediately
     * Cost deducted from payout amount or paid separately
     * Share marked as paid
     * Rotation schedule adjusted
     * Request status: APPROVED
   - **Reject**: Click "Reject"
     * Enter rejection reason
     * Request status: REJECTED
     * Member notified

#### Double Purchase Rates

Configured in IKIMINA settings as JSON:
```json
{
  "6_cycles": 10000,
  "12_cycles": 5000,
  "18_cycles": 3000,
  "24_cycles": 2000
}
```

**Interpretation:**
- If 6 or fewer cycles remain: 10,000 RWF premium
- If 7-12 cycles remain: 5,000 RWF premium
- If 13-18 cycles remain: 3,000 RWF premium
- If 19-24 cycles remain: 2,000 RWF premium

#### Reference Number System

Each double purchase request has a unique reference number:
- **Format**: `DP-YYYYMMDD-XXXXXX`
- **Example**: `DP-20260119-123456`
- **Components**:
  - `DP` = Double Purchase
  - `YYYYMMDD` = Request date (20260119 = Jan 19, 2026)
  - `XXXXXX` = Random 6-digit number

**Use Cases:**
- Tracking multiple requests from same member
- Communication reference ("Check status of DP-20260119-123456")
- Audit trail
- Report generation

### 6.9 Loan Management

**Path**: `/ikimina/member-benefit` (loans section)  
**Access**: IKIMINA_ADMIN (approve), IKIMINA_TREASURER (manage)

#### Understanding Loans

The loan module allows members to borrow from the IKIMINA's pooled funds with interest.

**Loan Lifecycle:**
```
Request → Review → Approval → Disbursement → Repayment → Completion
```

#### Requesting a Loan (Member)

1. **Navigate to Member Benefit → Loans**
2. **Click "Request Loan"**
3. **Loan Request Form**
   ```
   • Loan Amount: [Required, max defined by IKIMINA]
   • Purpose: [Optional text description]
   • Repayment Period: [Number of cycles]
   • Guarantors: [Optional, other members]
   ```
4. **Interest Calculation**
   - System calculates interest based on IKIMINA rate
   - Example: 100,000 RWF at 10% = 10,000 RWF interest
   - Total Amount: 110,000 RWF
5. **Submit Request**
   - Click "Submit"
   - Request status: PENDING

#### Reviewing Loan Requests (Admin)

1. **Navigate to Loans Page**
2. **View Pending Requests**
   - Member name
   - Amount requested
   - Total with interest
   - Purpose
   - Request date
3. **Eligibility Check**
   - Verify member's contribution history
   - Check for existing loans
   - Verify available IKIMINA funds
   - Check member's share count (more shares = higher trust)

#### Approving/Rejecting Loans (Admin)

1. **Click on Loan Request**
2. **Review Details**
3. **Decision**
   - **Approve**: Click "Approve Loan"
     * Loan status: APPROVED → ACTIVE
     * Funds marked as disbursed
     * Repayment schedule generated
   - **Reject**: Click "Reject"
     * Enter rejection reason
     * Loan status: REJECTED
     * Member notified

#### Recording Loan Repayment (Treasurer)

1. **Navigate to Loans → Active Loans**
2. **Select Loan**
3. **Click "Record Repayment"**
4. **Repayment Form**
   ```
   • Repayment Amount: [Can be partial or full]
   • Repayment Date: [Default today]
   • Cycle: [Current cycle]
   • Is Late?: [Checkbox]
   • Notes: [Optional]
   ```
5. **Submit Repayment**
   - Loan balance updated
   - If fully paid: Loan status = COMPLETED

#### Loan Reports

- **Active Loans**: All currently outstanding loans
- **Completed Loans**: Historical loan records
- **Default Report**: Loans with overdue repayments
- **Interest Income**: Total interest earned

### 6.10 Penalty Management

**Path**: `/ikimina/penalties` (integrated in contributions)  
**Access**: IKIMINA_ADMIN, IKIMINA_TREASURER

#### Penalty Types

The system supports four penalty types:

1. **LATE_CONTRIBUTION**
   - Applied automatically or manually
   - For contributions past grace period

2. **MISSED_CONTRIBUTION**
   - For completely missed contributions
   - Higher penalty than late payment

3. **LATE_LOAN_REPAYMENT**
   - For overdue loan repayments
   - Can accumulate over time

4. **MANUAL**
   - Applied by admin/treasurer for other violations
   - Requires reason description

#### Automatic Penalty Calculation

System can auto-calculate penalties based on IKIMINA rules:
- **Grace Period Days**: Number of days before penalty applies
- **Late Fee Before Payout**: Lower penalty amount
- **Late Fee After Payout**: Higher penalty amount
- **Absence Fee**: Penalty for missing meeting (if attendance tracked)

#### Applying Manual Penalty

1. **Navigate to Member Detail Page**
2. **Click "Apply Penalty"**
3. **Penalty Form**
   ```
   • Member: [Pre-selected]
   • Penalty Type: [Dropdown selection]
   • Amount: [Required]
   • Reason: [Required text description]
   • Date: [Default today]
   • Auto-Calculated: [No for manual penalties]
   ```
4. **Submit Penalty**
   - Penalty recorded
   - Member's penalty balance increased
   - Can block payout eligibility (if configured)

#### Viewing Penalties

- **Per Member**: Navigate to member detail page
- **All Penalties**: Navigate to Penalties page
- **Filters**: Paid/Unpaid, Type, Date range
- **Export**: CSV/Excel download

#### Recording Penalty Payment

1. **Navigate to Penalties Page**
2. **Locate Unpaid Penalty**
3. **Click "Mark as Paid"**
4. **Payment Form**
   ```
   • Payment Amount: [Full penalty amount]
   • Payment Date: [Default today]
   • Notes: [Optional]
   ```
5. **Submit Payment**
   - Penalty status: PAID
   - Member's penalty balance decreased

### 6.11 Revenue & Expense (RevEx) Tracking

**Path**: `/ikimina/revex`  
**Access**: IKIMINA_ADMIN, IKIMINA_TREASURER

#### Understanding RevEx

The RevEx module tracks all income and expenses beyond regular contributions:
- **Revenue (Income)**: Interest from loans, penalty fees, late fees, external donations
- **Expense**: Meeting venue costs, stationery, transportation, administrative costs

#### Recording Revenue

1. **Navigate to RevEx Page**
2. **Click "Record Revenue"**
3. **Revenue Form**
   ```
   • Category: [Dropdown or custom]
     - Loan Interest
     - Late Fees
     - Penalty Fees
     - Donations
     - Other Income
   • Amount: [Required]
   • Date: [Required]
   • Description: [Optional text]
   • Recorded By: [Auto-filled]
   ```
4. **Submit Revenue**
   - Revenue recorded
   - Total revenue increased
   - Affects net income calculation

#### Recording Expense

1. **Navigate to RevEx Page**
2. **Click "Record Expense"**
3. **Expense Form**
   ```
   • Category: [Dropdown or custom]
     - Venue Rental
     - Stationery
     - Transportation
     - Utilities
     - Administrative
     - Other Expense
   • Amount: [Required]
   • Date: [Required]
   • Description: [Required text]
   • Recorded By: [Auto-filled]
   ```
4. **Submit Expense**
   - Expense recorded
   - Total expenses increased
   - Affects net income calculation

#### RevEx Reports

- **Income Statement**: Revenue vs. Expenses
- **Category Breakdown**: Pie charts showing distribution
- **Trend Analysis**: Over time graphs
- **Export**: PDF, CSV, Excel

### 6.12 Bank Balance Management

**Path**: `/ikimina/settings` (bank balance section)  
**Access**: IKIMINA_ADMIN, IKIMINA_TREASURER

#### Understanding Bank Balance

The IKIMINA's bank balance represents physical cash on hand or in bank account.

**Two Levels:**
1. **IKIMINA-Level**: Overall group's bank balance
2. **Cycle-Level**: Balance specific to a cycle

#### Updating Bank Balance

1. **Navigate to Settings → Bank Balance**
2. **Click "Update Balance"**
3. **Balance Form**
   ```
   • New Balance: [Required]
   • Update Type: [Set Absolute / Add / Subtract]
   • Reason: [Required text]
   • Date: [Default today]
   ```
4. **Submit Update**
   - Balance updated
   - Audit log created
   - Change visible in dashboard

#### Reconciliation

Compare system-calculated balance vs. actual bank balance:
- **System Balance**: Sum of contributions - payouts - expenses
- **Actual Balance**: Physical cash count or bank statement
- **Difference**: Investigate discrepancies

### 6.13 Reports & Analytics

**Path**: `/ikimina/reports`  
**Access**: IKIMINA_ADMIN, IKIMINA_TREASURER

#### Available Reports

1. **Member Contribution Report**
   - All contributions per member
   - Total contributed, average per cycle
   - Late payment frequency
   - Export: CSV, Excel, PDF

2. **Payout Report**
   - All payouts with dates
   - Payout amounts
   - Rotation schedule
   - Export: CSV, Excel, PDF

3. **Financial Summary**
   - Total contributions
   - Total payouts
   - Total loans disbursed
   - Total loan repayments
   - Total penalties
   - Net income (revenue - expenses)
   - Bank balance
   - Export: PDF

4. **Member Statement**
   - Individual member's complete transaction history
   - Contributions, payouts, loans, penalties
   - Export: PDF (for member distribution)

5. **Cycle Report**
   - Detailed breakdown of a specific cycle
   - Contributions collected
   - Payouts distributed
   - Attendance (if tracked)
   - Export: PDF, Excel

6. **Loan Portfolio Report**
   - All active loans
   - Repayment status
   - Overdue loans
   - Interest earned
   - Export: Excel, PDF

7. **Double Purchase Report**
   - All double purchase requests
   - Approved vs. rejected
   - Revenue from premiums
   - Export: CSV, Excel

8. **Penalty Report**
   - All penalties applied
   - Paid vs. unpaid
   - By member, by type
   - Export: CSV, Excel

#### Report Generation

1. **Navigate to Reports Page**
2. **Select Report Type**
3. **Set Filters**
   - Date range
   - Member selection
   - Cycle selection
   - Status filters
4. **Preview Report**
   - View on screen
5. **Export Report**
   - Choose format (PDF, CSV, Excel)
   - Download file

### 6.14 Settings & Configuration

**Path**: `/ikimina/settings`  
**Access**: IKIMINA_ADMIN

#### IKIMINA Profile

Edit basic IKIMINA information:
- Name
- Location
- Description
- Registration number

#### Contribution Settings

- Default contribution amount
- Grace period for late payments
- Late fee amounts (before/after payout)
- Absence fee

#### Payout Settings

- Payout rotation methodology
- Arrears blocking rules
- Penalty blocking rules
- Maximum shares per member

#### Double Purchase Settings

- Enable/disable module
- Double purchase rates (JSON)
- Approval workflow
- Terms and conditions text

#### Loan Settings

- Enable/disable module
- Maximum loan amount
- Interest rate percentage
- Repayment terms
- Guarantor requirements

#### Penalty Settings

- Grace period days
- Auto-calculation rules
- Penalty amounts by type
- Payout blocking rules

#### Notification Settings

- Enable/disable notifications
- Notification types
- Email/SMS integration (if configured)
- Reminder schedules

### 6.15 Notifications

**Path**: `/ikimina/notifications`  
**Access**: All IKIMINA users

#### Notification Types

1. **ANNOUNCEMENT**: General group announcements
2. **REMINDER**: Contribution reminders, meeting reminders
3. **PAYOUT_ALERT**: Your payout is coming up
4. **CONTRIBUTION_DUE**: Contribution deadline approaching
5. **LOAN_APPROVED**: Your loan request was approved
6. **LOAN_REJECTED**: Your loan request was rejected
7. **INFO**: Informational messages
8. **SUCCESS**: Success confirmations
9. **WARNING**: Warning messages
10. **ERROR**: Error notifications

#### Viewing Notifications

1. **Navigate to Notifications Page**
2. **List View**
   - All notifications ordered by date
   - Unread highlighted
   - Read greyed out
3. **Mark as Read**
   - Click on notification
   - Status changes to read

#### Creating Announcements (Admin)

1. **Click "New Announcement"**
2. **Announcement Form**
   ```
   • Title: [Required]
   • Message: [Required text]
   • Type: [Dropdown selection]
   • Recipients: [All members / Specific members]
   ```
3. **Send Announcement**
   - All recipients receive notification
   - Appears in notification center

---

## 7. Core Features

### 7.1 Multiple Shares Per Member

#### Concept

Unlike traditional IKIMINA where each member has one share, this system allows members to hold multiple shares simultaneously.

**Example:**
- **Member A** holds shares #1, #5, and #12
- **Member B** holds shares #3 and #8
- **Member C** holds share #7

#### Benefits

1. **Flexible Investment**: Members can invest more by holding more shares
2. **Independent Tracking**: Each share tracked separately
3. **Separate Payouts**: Each share gets its own payout turn
4. **Risk Distribution**: Multiple shares spread payout timing

#### Implementation

- Member profile shows all assigned shares
- Contributions recorded per share
- Payouts processed per share
- Loans and penalties can be share-specific or member-level

#### Maximum Shares

Configurable in IKIMINA settings:
- Default: 2 shares per member
- Can be adjusted based on group policy
- System enforces limit during share assignment

### 7.2 Cycle and Week Management

#### Weekly Cycles

For weekly IKIMINA groups:
- **Cycle**: Full rotation period (e.g., 52 weeks)
- **Week**: Individual week within cycle (Week 1, Week 2, ..., Week 52)
- **Contributions**: Recorded per week
- **Payouts**: Typically one payout per week

**Workflow:**
1. Create cycle with start/end date
2. Auto-generate weeks (divides cycle into 7-day segments)
3. Set current week
4. Record contributions for current week
5. Process payouts for current week
6. Advance to next week

#### Monthly Cycles

For monthly IKIMINA groups:
- **Cycle**: Full rotation period (e.g., 12 months)
- **No Weeks**: Contributions recorded directly to cycle
- **Contributions**: Recorded per month/cycle
- **Payouts**: Typically one payout per month

**Workflow:**
1. Create cycle with start/end date
2. Set as active cycle
3. Record contributions for cycle
4. Process payouts for cycle
5. Complete cycle
6. Create next cycle

### 7.3 Audit Trail

Every action in the system is logged for accountability and transparency.

#### What is Logged?

- User authentication (login/logout)
- Data creation (new members, shares, cycles)
- Data modification (edits to settings, amounts)
- Data deletion (member deactivation)
- Financial transactions (contributions, payouts, loans)
- Approvals (loans, double purchases)
- Settings changes

#### Audit Log Fields

- **Action**: Description of what happened
- **Entity Type**: What was affected (Member, Contribution, Payout, etc.)
- **Entity ID**: Unique identifier of affected entity
- **Old Value**: Previous state (JSON)
- **New Value**: New state (JSON)
- **User ID**: Who performed the action
- **IP Address**: Where the action originated
- **Timestamp**: When the action occurred

#### Accessing Audit Logs

- **PACE Level**: `/pace/audit-logs` (all IKIMINA groups)
- **IKIMINA Level**: Can be added as feature

### 7.4 Role-Based Access Control (RBAC)

#### Security Model

The system implements strict role-based access control:
- Each user has exactly one role
- Roles define permissions
- API endpoints check permissions before allowing actions
- UI elements hidden based on permissions

#### Permission Checking

**Server-Side (API):**
```typescript
// Example: Only IKIMINA_ADMIN can approve loans
if (session.user.role !== 'IKIMINA_ADMIN') {
  return Response.json({ error: 'Unauthorized' }, { status: 403 })
}
```

**Client-Side (UI):**
```typescript
// Example: Show approve button only to admins
{session?.user.role === 'IKIMINA_ADMIN' && (
  <button onClick={approveLoan}>Approve</button>
)}
```

#### Scope Isolation

- **PACE Scope**: Cannot access IKIMINA operations
- **IKIMINA Scope**: Cannot access other IKIMINA groups
- Enforced at database query level

### 7.5 Data Export

All major data views support export:

#### Supported Formats

- **CSV**: Comma-separated values, opens in Excel/Sheets
- **Excel (XLSX)**: Native Excel format with formatting
- **PDF**: Print-ready formatted reports

#### Export Features

- **Filtered Exports**: Only export visible/filtered data
- **Date Stamped**: Filename includes generation date
- **Metadata**: Includes IKIMINA name, date range, etc.

#### Common Exports

1. **Member List**: All members with contact info
2. **Contribution Report**: All contributions with dates and amounts
3. **Payout Report**: All payouts with recipients
4. **Financial Summary**: Complete financial overview
5. **Loan Portfolio**: All active loans
6. **Penalty Report**: All penalties

### 7.6 Search and Filter

#### Global Search

- Search bar in navigation
- Searches across members, shares, contributions
- Real-time results

#### List Filters

Each list view includes filters:
- **Date Range**: Start date to end date
- **Status**: Active/Inactive, Paid/Unpaid
- **Member**: Filter by specific member
- **Cycle**: Filter by specific cycle
- **Amount Range**: Min to max amount

#### Sorting

Click column headers to sort:
- **Ascending**: First click
- **Descending**: Second click
- **Default**: Third click

### 7.7 Responsive Design

The system is fully responsive:
- **Desktop**: Full feature set with expanded layouts
- **Tablet**: Optimized for medium screens
- **Mobile**: Touch-friendly, condensed views
- **Print**: Optimized print stylesheets for reports

#### Mobile Considerations

- Large touch targets
- Simplified forms
- Swipe gestures
- Bottom navigation (if applicable)

---

## 8. Technical Reference

### 8.1 System Architecture

#### Technology Stack

**Frontend:**
- **Framework**: Next.js 16 (React 19)
- **Routing**: App Router (server components)
- **Styling**: Tailwind CSS 4
- **Forms**: React Hook Form + Zod validation
- **State Management**: React Context + Server State
- **Icons**: Lucide React

**Backend:**
- **Runtime**: Node.js 18+
- **API**: Next.js API Routes (serverless functions)
- **Authentication**: NextAuth.js 4
- **ORM**: Prisma 6
- **Database**: PostgreSQL 13+

**DevOps:**
- **Version Control**: Git
- **Package Manager**: npm
- **Build Tool**: Next.js built-in
- **TypeScript**: 5.x

#### Architecture Pattern

```
┌─────────────────────────────────────────┐
│         Client Browser                   │
│  (React Components + Tailwind CSS)      │
└─────────────┬───────────────────────────┘
              │ HTTP/HTTPS
              │
┌─────────────▼───────────────────────────┐
│       Next.js Application                │
│  ┌─────────────────────────────────┐   │
│  │   API Routes (/api/*)            │   │
│  │   - Authentication               │   │
│  │   - Business Logic               │   │
│  │   - Validation                   │   │
│  └─────────────┬───────────────────┘   │
│                │                         │
│  ┌─────────────▼───────────────────┐   │
│  │   Prisma ORM                     │   │
│  │   - Query Builder                │   │
│  │   - Type Safety                  │   │
│  │   - Migrations                   │   │
│  └─────────────┬───────────────────┘   │
└────────────────┼─────────────────────────┘
                 │ SQL
                 │
┌────────────────▼─────────────────────────┐
│       PostgreSQL Database                │
│  - Users, IKIMINA, Members               │
│  - Contributions, Payouts, Loans         │
│  - Audit Logs, Notifications             │
└──────────────────────────────────────────┘
```

### 8.2 Database Schema

#### Core Tables

**users**
- User accounts for all system users
- Role-based permissions
- Scope (PACE or IKIMINA)
- Authentication credentials

**ikiminas**
- IKIMINA group definitions
- Configuration and rules
- Financial settings
- Module activations

**members**
- Individual IKIMINA members
- Personal information
- Join date and status

**shares**
- Share assignments
- Linked to members and seasons
- Share numbers and status

**seasons**
- Time-bound share groupings
- Annual or custom periods

**cycles**
- Recurring contribution/payout periods
- Weekly or monthly
- Bank balance tracking

**weeks**
- Subdivisions of weekly cycles
- Current week tracking

**contributions**
- Individual contribution records
- Linked to shares, cycles, weeks
- Late fees and arrears

**payouts**
- Payout distribution records
- Regular or double purchase
- Linked to shares and cycles

**loans**
- Loan requests and approvals
- Repayment tracking
- Interest calculations

**loan_repayments**
- Individual loan payment records
- Linked to loans and cycles

**double_purchases**
- Early payout requests
- Reference numbers
- Approval workflow

**penalties**
- Penalty assessments
- Payment tracking
- Auto-calculated or manual

**revex_entries**
- Revenue and expense records
- Category tracking
- Financial reporting

**notifications**
- System notifications
- User-specific or broadcast
- Read status

**audit_logs**
- Complete action history
- User accountability
- System transparency

#### Relationships

```
IKIMINA
  ├── Users (many)
  ├── Members (many)
  │     └── Shares (many)
  │           ├── Contributions (many)
  │           ├── Payouts (many)
  │           └── DoublePurchases (many)
  ├── Seasons (many)
  │     └── Shares (many)
  ├── Cycles (many)
  │     ├── Weeks (many)
  │     ├── Contributions (many)
  │     ├── Payouts (many)
  │     └── LoanRepayments (many)
  ├── Loans (many)
  │     └── LoanRepayments (many)
  ├── Penalties (many)
  ├── RevexEntries (many)
  └── Notifications (many)
```

### 8.3 API Endpoints

#### Authentication

- `POST /api/auth/[...nextauth]` - NextAuth.js handler
  - `/api/auth/signin` - Login
  - `/api/auth/signout` - Logout
  - `/api/auth/session` - Get session

#### Users

- `GET /api/users` - List all users
- `POST /api/users` - Create new user
- `GET /api/users/[id]` - Get user details
- `PATCH /api/users/[id]` - Update user
- `DELETE /api/users/[id]` - Deactivate user

#### IKIMINA

- `GET /api/ikimina` - List all IKIMINA groups
- `POST /api/ikimina` - Create new IKIMINA
- `GET /api/ikimina/[id]` - Get IKIMINA details
- `PATCH /api/ikimina/[id]` - Update IKIMINA
- `DELETE /api/ikimina/[id]` - Deactivate IKIMINA

#### Members

- `GET /api/members` - List members
- `POST /api/members` - Create member
- `GET /api/members/[id]` - Get member details
- `PATCH /api/members/[id]` - Update member
- `DELETE /api/members/[id]` - Deactivate member

#### Shares

- `GET /api/shares` - List shares
- `POST /api/shares` - Create share(s)
- `GET /api/shares/[id]` - Get share details
- `PATCH /api/shares/[id]` - Update share
- `DELETE /api/shares/[id]` - Deactivate share

#### Cycles

- `GET /api/cycles` - List cycles
- `POST /api/cycles` - Create cycle
- `GET /api/cycles/[id]` - Get cycle details
- `PATCH /api/cycles/[id]` - Update cycle
- `POST /api/cycles/[id]/complete` - Complete cycle

#### Weeks

- `GET /api/weeks` - List weeks
- `POST /api/weeks` - Create week(s)
- `PATCH /api/weeks/[id]` - Update week

#### Contributions

- `GET /api/contributions` - List contributions
- `POST /api/contributions` - Record contribution
- `GET /api/contributions/[id]` - Get contribution details
- `PATCH /api/contributions/[id]` - Update contribution
- `DELETE /api/contributions/[id]` - Delete contribution

#### Payouts

- `GET /api/payouts` - List payouts
- `POST /api/payouts` - Process payout
- `GET /api/payouts/[id]` - Get payout details

#### Loans

- `GET /api/loans` - List loans (filtered by status)
- `POST /api/loans` - Request loan
- `GET /api/loans/[id]` - Get loan details
- `PATCH /api/loans/[id]/approve` - Approve loan
- `PATCH /api/loans/[id]/reject` - Reject loan
- `POST /api/loans/[id]/repayment` - Record repayment

#### Double Purchases

- `GET /api/double-purchases` - List double purchase requests
- `POST /api/double-purchases` - Create request
- `GET /api/double-purchases/[id]` - Get request details
- `PATCH /api/double-purchases/[id]/approve` - Approve request
- `PATCH /api/double-purchases/[id]/reject` - Reject request

#### Penalties

- `GET /api/penalties` - List penalties
- `POST /api/penalties` - Apply penalty
- `PATCH /api/penalties/[id]/pay` - Mark penalty as paid

#### RevEx

- `GET /api/revex` - List revenue/expense entries
- `POST /api/revex` - Create entry
- `GET /api/revex/[id]` - Get entry details
- `PATCH /api/revex/[id]` - Update entry
- `DELETE /api/revex/[id]` - Delete entry

#### Notifications

- `GET /api/notifications` - List notifications
- `POST /api/notifications` - Create notification
- `PATCH /api/notifications/[id]/read` - Mark as read

#### Analytics

- `GET /api/analytics` - Get dashboard analytics
- `GET /api/analytics/activities` - Get recent activities

#### Audit Logs

- `GET /api/audit-logs` - List audit logs (paginated)

### 8.4 Environment Variables

Required environment variables (`.env` file):

```env
# Database Connection
DATABASE_URL="postgresql://username:password@host:port/database"

# NextAuth Configuration
NEXTAUTH_SECRET="your-secret-key-minimum-32-characters"
NEXTAUTH_URL="http://localhost:3000"

# Optional: Email Configuration (for notifications)
SMTP_HOST="smtp.example.com"
SMTP_PORT="587"
SMTP_USER="noreply@example.com"
SMTP_PASSWORD="email-password"

# Optional: SMS Configuration (for notifications)
SMS_API_KEY="your-sms-api-key"
SMS_SENDER_ID="IKIMINA"
```

### 8.5 Installation & Deployment

#### Development Setup

```bash
# 1. Clone repository
git clone <repository-url>
cd ikimina-pace-web

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your database credentials

# 4. Setup database
createdb ikimina_pace_db

# 5. Run migrations
npx prisma db push

# 6. (Optional) Seed demo data
npm run db:seed

# 7. Start development server
npm run dev

# 8. Open browser
# http://localhost:3000
```

#### Production Deployment

**Option 1: Vercel (Recommended)**
```bash
# 1. Install Vercel CLI
npm install -g vercel

# 2. Login to Vercel
vercel login

# 3. Deploy
vercel

# 4. Set environment variables in Vercel dashboard
# - DATABASE_URL
# - NEXTAUTH_SECRET
# - NEXTAUTH_URL
```

**Option 2: Self-Hosted (VPS)**
```bash
# 1. Build application
npm run build

# 2. Start production server
npm run start

# 3. Use process manager (PM2)
npm install -g pm2
pm2 start npm --name "ikimina" -- start
pm2 startup
pm2 save

# 4. Configure Nginx reverse proxy
# /etc/nginx/sites-available/ikimina
```

**Nginx Configuration Example:**
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**Option 3: Docker**
```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npx prisma generate
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

```bash
# Build and run
docker build -t ikimina-pace .
docker run -p 3000:3000 --env-file .env ikimina-pace
```

### 8.6 Database Backup & Restore

#### Backup

```bash
# Manual backup
pg_dump -U postgres -h localhost ikimina_pace_db > backup_$(date +%Y%m%d).sql

# Automated daily backup (cron)
# Add to crontab: crontab -e
0 2 * * * pg_dump -U postgres ikimina_pace_db > /backups/ikimina_$(date +\%Y\%m\%d).sql
```

#### Restore

```bash
# Restore from backup
psql -U postgres -h localhost ikimina_pace_db < backup_20260119.sql
```

### 8.7 Security Best Practices

1. **Change Default Credentials**
   - Immediately change default admin password
   - Use strong, unique passwords

2. **Environment Variables**
   - Never commit `.env` to version control
   - Use secure secret generation: `openssl rand -base64 32`

3. **Database Security**
   - Use strong database passwords
   - Limit database user permissions
   - Enable SSL connections in production

4. **HTTPS**
   - Always use HTTPS in production
   - Use Let's Encrypt for free SSL certificates

5. **Regular Updates**
   - Keep dependencies updated: `npm audit`
   - Monitor security advisories

6. **Access Control**
   - Enforce role-based permissions
   - Regular user access audits
   - Deactivate unused accounts

7. **Audit Logging**
   - Review audit logs regularly
   - Monitor for suspicious activity
   - Retain logs for compliance

---

## 9. Troubleshooting

### 9.1 Common Issues

#### Cannot Login

**Symptoms**: "Invalid credentials" error

**Solutions**:
1. Verify email/phone is correct
2. Check password (case-sensitive)
3. Ensure account is active
4. Check database connection
5. Verify NextAuth configuration

**Debug Steps**:
```bash
# Check database connection
psql -U postgres -h localhost -d ikimina_pace_db

# Query user
SELECT email, "isActive" FROM users WHERE email = 'user@example.com';
```

#### Database Connection Errors

**Symptoms**: "Can't reach database server" error

**Solutions**:
1. Verify PostgreSQL is running
   ```bash
   sudo systemctl status postgresql
   ```
2. Check `DATABASE_URL` in `.env`
3. Verify database exists
   ```bash
   psql -U postgres -l | grep ikimina
   ```
4. Check firewall rules
5. Verify PostgreSQL is listening on correct port

#### Contribution Not Saving

**Symptoms**: Form submits but contribution doesn't appear

**Solutions**:
1. Check browser console for errors
2. Verify cycle is active
3. Verify share is active
4. Check API response in Network tab
5. Review server logs

#### Payout Cannot Be Processed

**Symptoms**: "Insufficient funds" or "Share already paid" error

**Solutions**:
1. Verify cycle has sufficient contributions
2. Check if share already received payout in current rotation
3. Verify share has no outstanding arrears (if blocking enabled)
4. Check cycle is active and not completed

#### Double Purchase Cost Not Calculating

**Symptoms**: Cost shows as 0 or undefined

**Solutions**:
1. Verify double purchase is enabled in IKIMINA settings
2. Check double purchase rates are configured (JSON format)
3. Verify share has remaining cycles until normal payout
4. Check console for JavaScript errors

### 9.2 Error Messages

#### "Unauthorized Access"

**Meaning**: User lacks permission for requested action

**Solution**: Verify user role and permissions

#### "IKIMINA Not Found"

**Meaning**: User's session references non-existent IKIMINA

**Solution**: 
1. Check user's `ikiminaId` in database
2. Verify IKIMINA exists and is active
3. Re-assign user to correct IKIMINA

#### "Cycle Not Active"

**Meaning**: Attempting operation on inactive cycle

**Solution**:
1. Activate the cycle
2. Or create a new cycle

#### "Share Already Assigned"

**Meaning**: Attempting to assign share that's already taken

**Solution**:
1. Choose different share number
2. Or unassign share from previous member

#### "Maximum Shares Exceeded"

**Meaning**: Member already has maximum allowed shares

**Solution**:
1. Increase max shares in IKIMINA settings
2. Or unassign an existing share

### 9.3 Performance Issues

#### Slow Page Load

**Causes**:
- Large data sets
- Missing database indexes
- Network latency

**Solutions**:
1. Enable pagination
2. Add database indexes:
   ```sql
   CREATE INDEX idx_contributions_cycle ON contributions(cycleId);
   CREATE INDEX idx_contributions_share ON contributions(shareId);
   ```
3. Optimize queries with Prisma
4. Enable caching

#### Slow Reports

**Causes**:
- Complex calculations
- Large date ranges
- Unoptimized queries

**Solutions**:
1. Limit date range
2. Use pre-aggregated data
3. Generate reports asynchronously
4. Cache frequently requested reports

### 9.4 Data Issues

#### Contribution Totals Don't Match

**Symptoms**: Dashboard shows different total than manual calculation

**Solutions**:
1. Run data reconciliation:
   ```sql
   SELECT 
     COUNT(*) as total_contributions,
     SUM(amount) as total_amount
   FROM contributions
   WHERE "ikiminaId" = 'your-ikimina-id';
   ```
2. Check for soft-deleted records
3. Verify cycle filters

#### Missing Transactions

**Symptoms**: Transaction performed but not visible

**Solutions**:
1. Check audit logs for the action
2. Verify transaction wasn't rolled back due to error
3. Check database directly:
   ```sql
   SELECT * FROM contributions 
   WHERE "createdAt" > NOW() - INTERVAL '1 day'
   ORDER BY "createdAt" DESC;
   ```

### 9.5 Getting Help

#### Support Channels

1. **System Administrator**: Contact your organization's IT admin
2. **PACE Administrator**: Email pacerwanda@gmail.com
3. **Documentation**: Re-read relevant section of this manual (RTFM!)
4. **GitHub Issues**: Report bugs at repository issue tracker

#### Providing Information

When reporting issues, include:
- User role and IKIMINA
- Steps to reproduce
- Expected behavior
- Actual behavior
- Screenshots (if applicable)
- Browser console errors
- Timestamp of issue

---

## 10. FAQ

### General Questions

**Q: What does IKIMINA mean?**  
A: IKIMINA is a Kinyarwanda term for a traditional rotating savings and credit association (ROSCA) common in Rwanda and East Africa.

**Q: What does PACE stand for?**  
A: PACE typically stands for "Platform for African Community Empowerment" or similar, representing the institutional oversight layer.

**Q: Can one person have multiple roles?**  
A: No, each user account has exactly one role. If someone needs multiple roles, create separate accounts.

**Q: Can a member belong to multiple IKIMINA groups?**  
A: Not with a single user account. The system is designed for one user = one IKIMINA. For multiple groups, create separate member records.

### Member Management

**Q: How do I add a new member?**  
A: Navigate to `/ikimina/members`, click "Add Member", fill in the form with member details, and save.

**Q: Can a member have more than one share?**  
A: Yes! Members can hold multiple shares up to the maximum defined in IKIMINA settings (default: 2).

**Q: What happens when a member leaves?**  
A: Deactivate the member account. Their historical data remains for audit purposes, but they cannot make new transactions.

**Q: Can I transfer a share from one member to another?**  
A: Yes, unassign the share from the first member and assign it to the second. Historical contributions remain with original member.

### Contributions

**Q: What if a member pays late?**  
A: Mark the contribution as late, and the system will apply the configured late fee automatically or allow manual entry.

**Q: Can I edit a contribution after it's recorded?**  
A: Admins and treasurers can edit contributions. Changes are logged in audit trail.

**Q: What if a member misses a contribution entirely?**  
A: Record the missed contribution with a zero amount or apply a missed contribution penalty.

**Q: How do I handle partial contributions?**  
A: Enter the actual amount paid. The system tracks arrears automatically (expected amount - paid amount).

### Payouts

**Q: How is the payout order determined?**  
A: Typically by share number (Share #1, then Share #2, etc.) or by random draw. Configure in IKIMINA settings.

**Q: Can a member receive multiple payouts?**  
A: If they hold multiple shares, each share receives its own payout in the rotation.

**Q: What if a member with arrears is next for payout?**  
A: Configure IKIMINA settings to block payout until arrears are cleared, or allow payout with deduction.

**Q: How is the payout amount calculated?**  
A: Sum of all contributions in the cycle, minus any deductions (e.g., operating expenses).

### Double Purchase

**Q: What exactly is double purchase?**  
A: It's a mechanism allowing a member to receive their payout turn early by paying a premium fee.

**Q: Who sets the double purchase rates?**  
A: IKIMINA administrators configure rates in the settings.

**Q: Can anyone request double purchase?**  
A: Yes, any member can request it, but it requires admin approval.

**Q: What happens to the rotation after a double purchase?**  
A: The member who gave up their turn moves to the back of the rotation queue.

### Loans

**Q: Who can approve loans?**  
A: Only users with IKIMINA_ADMIN role can approve loans.

**Q: How is loan interest calculated?**  
A: Simple interest: Loan Amount × Interest Rate (e.g., 100,000 × 10% = 10,000).

**Q: Can a member have multiple active loans?**  
A: The system allows it, but IKIMINA policy may prohibit it. Configure in loan rules.

**Q: What if a loan is not repaid?**  
A: Apply late repayment penalties, block future payouts, or handle according to IKIMINA policy.

### Technical

**Q: What browsers are supported?**  
A: Modern browsers: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

**Q: Can I use this on my phone?**  
A: Yes! The system is fully responsive and works on smartphones and tablets.

**Q: Is my data secure?**  
A: Yes. Passwords are hashed, role-based access control is enforced, and all actions are audit logged.

**Q: Can I export data to Excel?**  
A: Yes! Most reports and lists have export buttons for CSV, Excel, and PDF formats.

**Q: How do I backup the system?**  
A: Regular database backups using `pg_dump`. See Section 8.6 for details.

### PACE Administration

**Q: How many IKIMINA groups can PACE manage?**  
A: Unlimited. The system is designed to scale to hundreds or thousands of groups.

**Q: Can PACE admins modify IKIMINA transactions?**  
A: No. PACE admins have read-only access to IKIMINA data for oversight purposes.

**Q: How do I register a new IKIMINA?**  
A: Navigate to `/pace/ikimina`, click "Register New IKIMINA", and fill in the configuration form.

**Q: Can IKIMINA groups have different rules?**  
A: Yes! Each IKIMINA configures its own contribution amounts, payout rules, late fees, etc.

---

## 11. Appendix

### A. Glossary

**IKIMINA**: Traditional rotating savings and credit association

**PACE**: Platform Administrative Control Entity (institutional oversight layer)

**Share**: Unit of membership representing one contribution stream

**Season**: Time-bound period for share groupings (typically one year)

**Cycle**: Recurring period for contributions and payouts (weekly or monthly)

**Week**: Subdivision of cycle for weekly contribution tracking

**Contribution**: Payment made by share holder

**Payout**: Distribution of pooled funds to share holder

**Double Purchase**: Early payout by paying premium

**Rotation**: Sequential payout order through all shares

**Arrears**: Unpaid or partially paid contributions

**RevEx**: Revenue and Expense tracking

**Grace Period**: Days before late fees apply

**Audit Log**: Complete record of all system actions

### B. Default Values

**User:**
- isActive: true
- lastLogin: null

**IKIMINA:**
- isActive: true
- cycleType: WEEKLY
- contributionAmount: 0
- shareAmountPerContribution: 0
- cycleFrequency: WEEKLY
- doublePurchaseEnabled: false
- maxSharesPerMember: 2

**Member:**
- isActive: true
- joinedAt: current timestamp

**Share:**
- isActive: true
- isPaid: false

**Season:**
- isActive: false
- isCompleted: false

**Cycle:**
- isActive: false
- isCompleted: false
- isLocked: false
- bankBalance: 0

**Contribution:**
- isLate: false
- arrears: 0
- paidAt: current timestamp

**Payout:**
- payoutType: REGULAR
- paidAt: current timestamp

**Loan:**
- status: PENDING
- interestRate: 0

**DoublePurchase:**
- status: PENDING

**Penalty:**
- isPaid: false
- isAutoCalculated: true

**Notification:**
- isRead: false
- sentAt: current timestamp

### C. Enumeration Values

**UserRole:**
- SUPER_ADMIN
- PACE_ADMIN
- IKIMINA_ADMIN
- IKIMINA_TREASURER
- IKIMINA_MEMBER

**UserScope:**
- PACE
- IKIMINA

**CycleType:**
- WEEKLY
- MONTHLY

**CycleFrequency:**
- WEEKLY
- MONTHLY

**PayoutType:**
- REGULAR
- DOUBLE_PURCHASE

**LoanStatus:**
- PENDING
- APPROVED
- REJECTED
- ACTIVE
- COMPLETED

**DoublePurchaseStatus:**
- PENDING
- APPROVED
- REJECTED

**PenaltyType:**
- LATE_CONTRIBUTION
- MISSED_CONTRIBUTION
- LATE_LOAN_REPAYMENT
- MANUAL

**RevexType:**
- INCOME
- EXPENSE

**NotificationType:**
- ANNOUNCEMENT
- REMINDER
- PAYOUT_ALERT
- CONTRIBUTION_DUE
- LOAN_APPROVED
- LOAN_REJECTED
- INFO
- SUCCESS
- WARNING
- ERROR

### D. Database Field Mappings

Prisma uses custom field mappings for legacy compatibility:

**Primary Keys:**
- All IDs mapped to `__kp_<EntityName>`

**Foreign Keys:**
- All foreign keys mapped to `_kf_<EntityName>`

**Examples:**
- User.id → `__kp_User`
- Member.ikiminaId → `_kf_IKIMINA`
- Contribution.shareId → `_kf_Share`

### E. Keyboard Shortcuts

(If implemented in future)

- `Ctrl+K` / `Cmd+K`: Global search
- `Ctrl+N` / `Cmd+N`: New record
- `Ctrl+S` / `Cmd+S`: Save form
- `Esc`: Close modal

### F. Date Formats

**Display Format:**
- Long: January 19, 2026
- Short: 01/19/2026
- ISO: 2026-01-19

**Database Format:**
- ISO 8601: 2026-01-19T10:30:00.000Z

**User Input:**
- Locale-aware date pickers

### G. Number Formats

**Currency:**
- Format: RWF 50,000 or 50,000.00
- No decimal places for whole numbers
- Two decimal places for fractional amounts

**Percentages:**
- Format: 10% or 10.5%
- One decimal place precision

### H. Sample Data

**Sample IKIMINA Configuration:**
```json
{
  "name": "IKIMINA Demo Group",
  "location": "Kigali, Rwanda",
  "cycleType": "WEEKLY",
  "contributionAmount": 5000,
  "shareAmountPerContribution": 5000,
  "gracePeriodDays": 3,
  "lateFeeBeforePayout": 500,
  "lateFeeAfterPayout": 1000,
  "absenceFee": 1000,
  "doublePurchaseEnabled": true,
  "maxSharesPerMember": 2,
  "doublePurchaseRates": {
    "6_cycles": 10000,
    "12_cycles": 5000,
    "18_cycles": 3000
  },
  "maxLoanAmount": 200000,
  "loanInterestRate": 10
}
```

**Sample Double Purchase Rates:**
```json
{
  "6_cycles": 10000,
  "12_cycles": 5000,
  "18_cycles": 3000,
  "24_cycles": 2000,
  "30_cycles": 1000
}
```

### I. Change Log

**Version 1.0 (Current)**
- Initial release
- Core IKIMINA management features
- PACE oversight portal
- Member, contribution, payout management
- Loan module
- Double purchase module with reference numbers
- Penalty management
- RevEx tracking
- Audit logging
- Reporting and exports

**Upcoming Features (Future Versions)**
- SMS/Email notifications
- Mobile app (iOS/Android)
- Advanced analytics and forecasting
- Multi-language support (Kinyarwanda, French, English)
- Integration with mobile money (MTN, Airtel)
- Bank account reconciliation
- Advanced reporting dashboards

### J. Credits

**Development Team:**
- [Your organization name]
- [Developer names]

**Framework & Libraries:**
- Next.js - React framework
- Prisma - Database ORM
- NextAuth.js - Authentication
- Tailwind CSS - Styling
- PostgreSQL - Database

**Community:**
- Thanks to all IKIMINA groups for feedback and requirements

---

## Conclusion

This manual provides comprehensive documentation for the IKIMINA PACE System. Whether you're a PACE administrator overseeing multiple groups, an IKIMINA treasurer managing daily operations, or a member checking your account, this guide has the information you need.

**Remember: When in doubt, RTFM! (Read The Fine Manual)**

For additional support or questions not covered in this manual, contact your system administrator or PACE support team.

---

**Document Version**: 1.0  
**Last Updated**: January 21, 2026  
**System Version**: 0.1.0  

**Copyright © 2026 IKIMINA PACE System. All rights reserved.**
