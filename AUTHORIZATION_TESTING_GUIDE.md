# Authorization Testing Guide

This guide provides step-by-step instructions to verify that all authorization scenarios are working correctly in the Diploma DApp.

## Overview

The system now implements role-based access control with:
- **ADMIN_ROLE**: Can manage system settings, add/remove issuers, and revoke diplomas
- **ISSUER_ROLE**: Can issue diplomas to students
- **Public Access**: Anyone can view their own diplomas, verify diplomas, and approve tokens

## Test Setup

### Prerequisites
1. MetaMask installed and connected to Sepolia testnet
2. At least 3 different wallet addresses:
   - **Admin Wallet**: Should have ADMIN_ROLE (usually the contract deployer)
   - **Issuer Wallet**: Should have ISSUER_ROLE
   - **Regular User Wallet**: No special roles
3. EDU tokens distributed to wallets that need them
4. Sepolia ETH for gas fees

### Granting Roles

If you need to grant roles for testing:

1. **Connect as Admin** (contract owner/deployer)
2. Navigate to the **Admin** tab
3. In **Manage Issuers** section:
   - Enter the issuer wallet address
   - Click **Add Issuer**
   - Confirm transaction in MetaMask

---

## Scenario 1: Educational Institution Issues Diploma (ISSUER_ROLE)

### Expected Behavior
- Only users with ISSUER_ROLE can access the "Issue Diploma" tab
- Tab is visible only to issuers
- Form includes authorization badge

### Test Steps

#### Test 1A: Issuer Can Issue Diploma ✓

1. **Connect wallet** with ISSUER_ROLE
2. **Verify UI**:
   - "Issue Diploma" tab should be visible in navigation
   - Tab shows "ISSUER" role indicator
   - Role badge shows "Issuer" in wallet info card
3. **Navigate** to "Issue Diploma" tab
4. **Verify**:
   - "✓ Authorized Issuer" badge appears at top
   - Form is accessible and functional
5. **Complete the workflow**:
   - Approve EDU tokens first (if not already approved)
   - Fill in student details
   - Upload diploma file (optional)
   - Click "Issue Diploma"
6. **Confirm transaction** in MetaMask
7. **Verify success**:
   - Success message appears
   - Token ID is displayed
   - Transaction link works

**Expected Result**: ✅ Diploma issued successfully

#### Test 1B: Non-Issuer Cannot Issue Diploma ✓

1. **Connect wallet** WITHOUT ISSUER_ROLE (regular user)
2. **Verify UI**:
   - "Issue Diploma" tab should NOT appear in navigation
   - Only "Approve Tokens", "My Diplomas", and "Verify" tabs visible
3. **Attempt direct access** (if implemented):
   - If tab becomes accessible somehow, error message should appear
   - Message: "Access Denied - ISSUER_ROLE Required"

**Expected Result**: ✅ Access properly restricted

---

## Scenario 2: Student Views Their Diplomas (No Role Required)

### Expected Behavior
- Any connected wallet can view their own diplomas
- No role restrictions
- "My Diplomas" tab always visible

### Test Steps

#### Test 2A: View Diplomas with Any Wallet ✓

1. **Connect any wallet** (admin, issuer, or regular user)
2. **Verify UI**:
   - "My Diplomas" tab is visible to everyone
3. **Navigate** to "My Diplomas" tab
4. **Verify**:
   - Diplomas owned by connected wallet are displayed
   - Each diploma shows:
     - Token ID
     - Student name
     - Course
     - Institution
     - Issue date
     - Valid/Revoked status
   - If no diplomas: "No Diplomas Found" message appears
5. **Check diploma details**:
   - Diploma image loads (if uploaded)
   - All metadata displays correctly
   - "View on Etherscan" link works

**Expected Result**: ✅ All users can view their diplomas

---

## Scenario 3: Employer/Verifier Checks Diploma Authenticity (No Role Required)

### Expected Behavior
- Anyone can verify any diploma by token ID
- No wallet connection required (but enhanced with connection)
- "Verify" tab always visible and accessible

### Test Steps

#### Test 3A: Verify Valid Diploma ✓

1. **Connect any wallet** (or even without wallet)
2. **Navigate** to "Verify" tab
3. **Enter a valid token ID** (from previously issued diploma)
4. **Click** "Verify Diploma"
5. **Verify results**:
   - Status shows "Valid Diploma" with green styling
   - Blockchain information displays:
     - Token ID
     - Owner address
     - Issue date
     - Status badge: "Valid"
   - Diploma information shows:
     - Student name
     - Course
     - Institution
     - Diploma ID
   - Diploma image displays (if available)
   - "View on Etherscan" link works

**Expected Result**: ✅ Diploma verified as valid

#### Test 3B: Verify Revoked Diploma ✓

1. **Connect any wallet**
2. **Navigate** to "Verify" tab
3. **Enter a revoked token ID** (admin must revoke a diploma first)
4. **Click** "Verify Diploma"
5. **Verify results**:
   - Status shows "Invalid / Revoked Diploma" with red styling
   - Status badge: "Revoked"
   - All other information still displays

**Expected Result**: ✅ Diploma shows as revoked/invalid

#### Test 3C: Verify Non-Existent Diploma ✓

1. **Connect any wallet**
2. **Navigate** to "Verify" tab
3. **Enter an invalid token ID** (e.g., 99999)
4. **Click** "Verify Diploma"
5. **Verify error**:
   - Error message appears: "Verification Failed"
   - Message indicates diploma doesn't exist

**Expected Result**: ✅ Proper error handling

---

## Scenario 4: Admin Manages System (ADMIN_ROLE)

### Expected Behavior
- Only users with ADMIN_ROLE can access admin functions
- "Admin" tab visible only to admins
- Can set pricing, manage issuers, and revoke diplomas

### Test Steps

#### Test 4A: Admin Can Access Admin Panel ✓

1. **Connect wallet** with ADMIN_ROLE
2. **Verify UI**:
   - "Admin" tab visible in navigation
   - Tab shows "ADMIN" role indicator
   - Role badge shows "Admin" in wallet info card (red background)
3. **Navigate** to "Admin" tab
4. **Verify sections**:
   - Pricing
   - Manage Issuers
   - Revoke Diplomas
   - All sections accessible

**Expected Result**: ✅ Full admin access

#### Test 4B: Set Issuance Price ✓

1. **In Admin panel**, click "Pricing" section
2. **Verify current price** displays
3. **Enter new price** (e.g., 150 EDU)
4. **Click** "Update Price"
5. **Confirm transaction** in MetaMask
6. **Verify**:
   - Success message appears
   - Current price updates to new value
   - Transaction link works

**Expected Result**: ✅ Price updated successfully

#### Test 4C: Add Issuer ✓

1. **In Admin panel**, click "Manage Issuers"
2. **Enter issuer wallet address**
3. **Click** "Add Issuer"
4. **Confirm transaction** in MetaMask
5. **Verify**:
   - Success message appears
   - That wallet now has ISSUER_ROLE
6. **Test with that wallet**:
   - Disconnect current wallet
   - Connect the newly added issuer wallet
   - Verify "Issue Diploma" tab now appears

**Expected Result**: ✅ Issuer role granted successfully

#### Test 4D: Remove Issuer ✓

1. **In Admin panel**, click "Manage Issuers"
2. **Enter an existing issuer wallet address**
3. **Click** "Remove Issuer"
4. **Confirm transaction** in MetaMask
5. **Verify**:
   - Success message appears
6. **Test with that wallet**:
   - Connect the removed issuer wallet
   - Verify "Issue Diploma" tab no longer appears

**Expected Result**: ✅ Issuer role revoked successfully

#### Test 4E: Revoke Diploma ✓

1. **In Admin panel**, click "Revoke Diplomas"
2. **Warning message** should display
3. **Enter valid token ID**
4. **Click** "Revoke Diploma"
5. **Confirm transaction** in MetaMask
6. **Verify**:
   - Success message appears
7. **Verify in "My Diplomas"**:
   - Diploma shows "REVOKED" badge
   - Card appears dimmed/grayed out
8. **Verify in "Verify" tab**:
   - Diploma shows as "Invalid / Revoked"

**Expected Result**: ✅ Diploma revoked successfully

#### Test 4F: Non-Admin Cannot Access Admin Panel ✓

1. **Connect wallet** WITHOUT ADMIN_ROLE (regular user or issuer)
2. **Verify UI**:
   - "Admin" tab should NOT appear in navigation
3. **Attempt access**:
   - If somehow accessible, error message should appear
   - Message: "Access Denied - ADMIN_ROLE Required"

**Expected Result**: ✅ Admin access properly restricted

---

## Scenario 5: Token Management (No Role Required)

### Expected Behavior
- Any user can approve their own EDU tokens
- "Approve Tokens" tab always visible
- Required before issuing diplomas

### Test Steps

#### Test 5A: Approve EDU Tokens ✓

1. **Connect any wallet** with EDU balance
2. **Verify UI**:
   - "Approve Tokens" tab visible to everyone
3. **Navigate** to "Approve Tokens" tab
4. **Verify display**:
   - Current EDU balance shows
   - Current allowance shows
5. **Enter amount** to approve (e.g., 500 EDU)
6. **Click** "Approve EDU Tokens"
7. **Confirm transaction** in MetaMask
8. **Verify**:
   - Success message appears
   - Current allowance updates
   - Transaction link works

**Expected Result**: ✅ Tokens approved successfully

#### Test 5B: Approve with MAX Button ✓

1. **Navigate** to "Approve Tokens" tab
2. **Click** "MAX" button
3. **Verify**: Input filled with entire balance
4. **Click** "Approve EDU Tokens"
5. **Confirm transaction**
6. **Verify**: Allowance equals full balance

**Expected Result**: ✅ MAX functionality works

---

## Role Combinations Testing

### Test Wallet with Multiple Roles

If a wallet has both ADMIN and ISSUER roles:

1. **Connect the wallet**
2. **Verify UI**:
   - Both "Admin" and "Issue Diploma" tabs visible
   - Role badges show both "Admin" and "Issuer"
   - Both badges have different colors (Admin: red, Issuer: blue)
3. **Verify functionality**:
   - Can access both admin panel and issue diplomas
   - All features work correctly

**Expected Result**: ✅ Multiple roles work correctly

---

## Visual Verification Checklist

### Navigation
- [ ] Tabs appear/disappear based on roles
- [ ] Role indicators show on restricted tabs
- [ ] Active tab styling works correctly
- [ ] "Loading your permissions..." appears during role check

### Wallet Info Card
- [ ] Role badges display correctly
- [ ] Admin badge: red background
- [ ] Issuer badge: blue background
- [ ] "No special roles" for regular users
- [ ] Tooltips show role descriptions on hover

### Access Control
- [ ] Issue Diploma: Only visible to ISSUER_ROLE
- [ ] Admin Panel: Only visible to ADMIN_ROLE
- [ ] Error messages clear and informative
- [ ] Instructions on how to obtain roles

### Styling
- [ ] All new components match Stanford theme
- [ ] Buttons, forms, and alerts consistent
- [ ] Responsive design works on mobile
- [ ] No layout breaks or visual glitches

---

## Troubleshooting

### Issue: Roles not loading
**Solution**: 
- Ensure wallet is connected to Sepolia network
- Refresh the page
- Check contract deployment and ABI files

### Issue: "Issue Diploma" tab not appearing for issuer
**Solution**:
- Verify wallet has ISSUER_ROLE using smart contract
- Use admin panel to grant role
- Clear browser cache and reconnect wallet

### Issue: Admin functions failing
**Solution**:
- Verify wallet has ADMIN_ROLE
- Check for sufficient gas
- Ensure correct network (Sepolia)

### Issue: Transactions failing
**Solution**:
- Ensure sufficient Sepolia ETH for gas
- Verify EDU token approval for issuance
- Check contract state (not paused, etc.)

---

## Success Criteria

All scenarios pass if:

✅ **Scenario 1**: Issuers can issue diplomas, non-issuers cannot
✅ **Scenario 2**: Anyone can view their own diplomas
✅ **Scenario 3**: Anyone can verify any diploma
✅ **Scenario 4**: Admins can manage system, non-admins cannot
✅ **Scenario 5**: Anyone can approve their tokens

## Next Steps

After successful testing:
1. Document any issues found
2. Test on mainnet-equivalent testnet if deploying to mainnet
3. Perform security audit if handling real value
4. Update user documentation
5. Train administrators and issuers on proper usage

---

**Testing Date**: _______________
**Tester Name**: _______________
**All Tests Passed**: [ ] YES [ ] NO

**Notes**:

