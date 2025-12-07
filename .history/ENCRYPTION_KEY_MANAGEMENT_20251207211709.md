# 🔐 Encryption Key Management Guide

Hướng dẫn quản lý encryption keys một cách an toàn cho metadata encryption.

## 📋 Tổng quan

Encryption key là một phần quan trọng của hệ thống. Nếu mất key, bạn sẽ **không thể decrypt** metadata đã được mã hóa trên IPFS.

## 🔑 Tạo Encryption Key

### Cách 1: Sử dụng OpenSSL (Recommended)

```bash
openssl rand -base64 32
```

**Output example:**
```
K8x9mP2nQ5rT7vW1yZ3aB6cD4eF8gH0jK2lM5nP8qR1sT4uV7wX0yZ3aB6cD
```

### Cách 2: Sử dụng Node.js

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Cách 3: Sử dụng Python

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

### Yêu cầu

- **Tối thiểu 32 ký tự** (khuyến nghị)
- **Random và unpredictable**
- **Không sử dụng** các patterns dễ đoán (birthday, name, etc.)

---

## 💾 Lưu trữ Keys

### ✅ Best Practices

1. **Lưu ở nhiều nơi an toàn:**
   - Password manager (1Password, LastPass, Bitwarden)
   - Encrypted file trên secure cloud storage
   - Physical backup (in ra và cất an toàn)

2. **Không lưu ở:**
   - ❌ Git repository
   - ❌ Plain text files trong code
   - ❌ Email
   - ❌ Chat messages
   - ❌ Screenshots trên cloud

3. **Sử dụng password manager:**
   ```
   Entry Name: Diploma DApp - Production Encryption Key
   Key: K8x9mP2nQ5rT7vW1yZ3aB6cD4eF8gH0jK2lM5nP8qR1sT4uV7wX0yZ3aB6cD
   Environment: Production
   Created: 2025-01-01
   Used in: Render (Backend), Vercel (Frontend)
   ```

### 📝 Template để lưu key

```
┌─────────────────────────────────────────┐
│ Encryption Key Record                   │
├─────────────────────────────────────────┤
│ Environment: Production                  │
│ Created: 2025-01-01                     │
│ Created By: [Your Name]                 │
│                                         │
│ Key:                                    │
│ K8x9mP2nQ5rT7vW1yZ3aB6cD4eF8gH0jK2lM5nP│
│ 8qR1sT4uV7wX0yZ3aB6cD                   │
│                                         │
│ Used in:                                │
│ - Render: ENCRYPTION_KEY                │
│ - Vercel: REACT_APP_ENCRYPTION_KEY      │
│                                         │
│ Backup Locations:                       │
│ - Password Manager: [Location]          │
│ - Encrypted File: [Location]            │
│ - Physical Backup: [Location]           │
└─────────────────────────────────────────┘
```

---

## 🔄 Quản lý Keys cho Multiple Environments

### Development Key

```bash
# Generate development key
openssl rand -base64 32 > dev-key.txt
```

**Lưu trong:**
- `backend/.env` (local development)
- `front-end/my-dapp/.env.local` (local development)
- **KHÔNG commit vào git**

### Production Key

```bash
# Generate production key
openssl rand -base64 32 > prod-key.txt
```

**Lưu trong:**
- Render Environment Variables: `ENCRYPTION_KEY`
- Vercel Environment Variables: `REACT_APP_ENCRYPTION_KEY`
- Password manager
- Encrypted backup

### Staging Key (nếu có)

```bash
# Generate staging key
openssl rand -base64 32 > staging-key.txt
```

**Lưu trong:**
- Staging environment variables
- Separate from production

---

## 🔐 Rotate Keys (Nếu cần)

⚠️ **Cảnh báo:** Rotate key sẽ làm cho metadata cũ không thể decrypt được!

### Khi nào cần rotate:

1. Key bị compromise (bị lộ)
2. Team member rời khỏi project
3. Security audit yêu cầu
4. Định kỳ (ví dụ: mỗi năm)

### Quy trình rotate:

1. **Tạo key mới:**
   ```bash
   openssl rand -base64 32
   ```

2. **Cập nhật environment variables:**
   - Render: Update `ENCRYPTION_KEY`
   - Vercel: Update `REACT_APP_ENCRYPTION_KEY`

3. **Redeploy:**
   - Backend trên Render
   - Frontend trên Vercel

4. **Lưu ý:**
   - Metadata cũ (đã mã hóa với key cũ) sẽ không thể decrypt
   - Metadata mới sẽ sử dụng key mới
   - Nếu cần decrypt metadata cũ, phải giữ key cũ

---

## 🚨 Emergency Procedures

### Nếu key bị mất:

1. **Đánh giá tình hình:**
   - Metadata nào đã được mã hóa với key này?
   - Có backup nào không?

2. **Nếu có backup:**
   - Restore key từ backup
   - Verify key hoạt động
   - Update documentation

3. **Nếu không có backup:**
   - ⚠️ **Metadata đã mã hóa sẽ không thể decrypt**
   - Tạo key mới
   - Update environment variables
   - Redeploy services

### Nếu key bị compromise:

1. **Ngay lập tức:**
   - Tạo key mới
   - Update environment variables
   - Redeploy services

2. **Đánh giá:**
   - Metadata nào có thể bị ảnh hưởng?
   - Có cần rotate tất cả metadata không?

3. **Documentation:**
   - Ghi lại incident
   - Update security procedures

---

## 📊 Key Inventory

Duy trì một bảng inventory để track keys:

| Environment | Key Location | Created | Last Updated | Status |
|-------------|--------------|---------|--------------|--------|
| Development | Local .env | 2025-01-01 | 2025-01-01 | Active |
| Production | Render + Vercel | 2025-01-01 | 2025-01-01 | Active |
| Staging | Staging env | - | - | - |

---

## ✅ Checklist

- [ ] Đã tạo encryption key (tối thiểu 32 ký tự)
- [ ] Key đã được lưu ở password manager
- [ ] Key đã được lưu ở encrypted backup
- [ ] Key đã được lưu ở physical backup (nếu cần)
- [ ] Key chưa được commit vào git
- [ ] Development key khác với production key
- [ ] Team members biết cách access keys (nếu cần)
- [ ] Emergency procedures đã được document
- [ ] Key inventory đã được maintain

---

## 🔗 Resources

- [OWASP Key Management](https://cheatsheetseries.owasp.org/cheatsheets/Key_Management_Cheat_Sheet.html)
- [NIST Key Management](https://csrc.nist.gov/publications/detail/sp/800-57-part-1/rev-5/final)
- [Password Manager Best Practices](https://www.passwordmanager.com/)

---

## 📞 Support

Nếu có vấn đề về key management:
1. Kiểm tra backup locations
2. Review emergency procedures
3. Contact security team (nếu có)
