# 📊 Monitoring & Maintenance Guide

## Giám Sát Backend Production

### 1. Render Dashboard

#### Truy Cập Dashboard
- URL: https://dashboard.render.com/
- Chọn service backend của bạn

#### Các Tab Quan Trọng

##### 📈 **Metrics Tab**
Monitor các chỉ số:
- **CPU Usage**: Nên < 80% trong hầu hết thời gian
- **Memory Usage**: Free tier có 512MB, nên < 400MB
- **Response Time**: Nên < 500ms cho hầu hết requests
- **Request Count**: Theo dõi traffic patterns

🚨 **Warning Signs:**
- CPU > 90% liên tục → Service có thể chậm hoặc crash
- Memory > 450MB → Gần hết RAM, có thể OOM (Out of Memory)
- Response time > 2s → Performance issues

##### 📝 **Logs Tab**
Xem real-time logs:
```
View logs → Live logs
```

**Logs quan trọng cần theo dõi:**
- ✅ Success uploads: `📤 Uploading diploma file`
- ✅ Health checks: `📨 GET /api/health`
- ❌ Errors: `Error in upload-diploma route`
- ⚠️ Rate limit hits: `Too many requests`

**Tip**: Bookmark URL logs để truy cập nhanh khi cần debug

##### ⚙️ **Settings Tab**
- Environment Variables
- Auto-Deploy settings
- Health Check configuration
- Deployment history

---

### 2. Health Check Monitoring

#### Setup Automated Monitoring

Sử dụng **UptimeRobot** (Free):
1. Đăng ký tại: https://uptimerobot.com/
2. Add New Monitor:
   - Monitor Type: **HTTP(s)**
   - URL: `https://your-service.onrender.com/api/health`
   - Monitoring Interval: **5 minutes** (free tier)
   - Alert Contacts: Email của bạn

3. Nhận thông báo khi:
   - ❌ Service down
   - ⚠️ Slow response (>2s)
   - ✅ Service back online

#### Manual Check
```bash
# Quick health check
curl https://your-service.onrender.com/api/health

# With response time
curl -w "\nTime: %{time_total}s\n" \
  https://your-service.onrender.com/api/health
```

**Expected:**
- Status: 200
- Response time: < 1s (nếu service đang wake)
- Response time: < 30s (nếu service đang sleep - free tier)

---

### 3. Error Tracking

#### Setup Sentry (Optional - Recommended)

1. **Tạo tài khoản Sentry**:
   - https://sentry.io/signup/
   - Free tier: 5,000 events/month

2. **Install Sentry SDK**:
```bash
npm install @sentry/node
```

3. **Add to src/index.js**:
```javascript
const Sentry = require("@sentry/node");

// Initialize Sentry (before other code)
if (config.isProduction && process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: config.nodeEnv,
    tracesSampleRate: 1.0,
  });
}

// ... rest of your code

// Add Sentry error handler (before other error handlers)
app.use(Sentry.Handlers.errorHandler());
```

4. **Add SENTRY_DSN to Render env variables**

#### Monitor Errors
- Sentry dashboard sẽ hiện tất cả errors
- Nhận email alerts khi có errors
- Xem stack traces để debug

---

### 4. IPFS/Pinata Monitoring

#### Pinata Dashboard
URL: https://app.pinata.cloud/

##### **Pin Manager**
- Xem tất cả files đã upload
- Monitor storage usage
- Verify files integrity

##### **Usage Tab**
Monitor:
- **API Requests**: Số requests đến Pinata API
- **Bandwidth**: Data transfer
- **Storage**: Total storage used
- **Pin Count**: Số files đang pin

🚨 **Free Tier Limits:**
- Storage: 1GB
- Bandwidth: Variable
- Nếu gần đạt limit, cân nhắc upgrade hoặc clean up old files

##### **API Keys**
- Verify keys status: Active
- Rotate keys định kỳ (mỗi 3-6 tháng) cho security
- Monitor key usage

---

### 5. Performance Monitoring

#### Response Time Tracking

Test từ different locations:
```bash
# Test from your location
time curl https://your-service.onrender.com/api/health

# Use online tools:
# - https://www.webpagetest.org/
# - https://tools.pingdom.com/
```

**Benchmarks:**
- Awake service: < 500ms
- After sleep (free tier): 30s - 1min first request
- Subsequent requests: < 500ms

#### Upload Performance

Test upload speeds:
```bash
# Small file
time curl -X POST https://your-service.onrender.com/api/upload-diploma \
  -F "file=@small.pdf"

# Large file (near limit)
time curl -X POST https://your-service.onrender.com/api/upload-diploma \
  -F "file=@large.pdf"
```

**Expected:**
- Small files (<1MB): 1-3s
- Large files (5-10MB): 5-15s

---

### 6. Daily/Weekly Checks

#### Daily Checks (5 minutes)
- [ ] Check Render dashboard - Service status green?
- [ ] Check error count in logs - Any unusual errors?
- [ ] Quick health check - Service responding?
- [ ] Check Pinata - Upload working?

#### Weekly Checks (15 minutes)
- [ ] Review Metrics - CPU/Memory trends normal?
- [ ] Check storage usage - Within limits?
- [ ] Review logs - Patterns or recurring errors?
- [ ] Test key endpoints - All working?
- [ ] Check Pinata storage - Files intact?

#### Monthly Checks (30 minutes)
- [ ] Full API testing - All endpoints working?
- [ ] Performance audit - Speed acceptable?
- [ ] Security review - Any vulnerabilities?
- [ ] Dependency updates - Packages up to date?
- [ ] Cost review - Usage within free tier?
- [ ] Backup check - Critical data backed up?

---

### 7. Common Issues & Solutions

#### Issue: Service Shows "Unhealthy"

**Symptoms:**
- Health check failing
- Red status on Render dashboard
- 503 errors

**Debug Steps:**
1. Check logs for errors
   ```
   Render Dashboard → Logs → Check recent errors
   ```

2. Verify environment variables
   ```
   Settings → Environment → Verify all variables set
   ```

3. Check Pinata connection
   - Verify API keys valid
   - Check Pinata dashboard status

4. Manual redeploy
   ```
   Manual Deploy → Deploy latest commit
   ```

---

#### Issue: Slow Response Times

**Symptoms:**
- Requests taking >5s
- Timeouts
- Poor user experience

**Solutions:**
1. **Free tier wake-up**: First request after sleep takes time
   - Use uptime monitor to ping regularly
   - Or upgrade to paid plan

2. **High load**: Too many concurrent requests
   - Check metrics for spike
   - May need to upgrade plan

3. **Large file uploads**: 
   - Reduce MAX_FILE_SIZE if needed
   - Optimize file processing

---

#### Issue: CORS Errors

**Symptoms:**
- Frontend can't connect to backend
- CORS errors in browser console

**Solutions:**
1. Check ALLOWED_ORIGINS in env variables
   ```
   Settings → Environment → ALLOWED_ORIGINS
   ```

2. Verify frontend domain correct
   - Include protocol (https://)
   - Check for typos
   - Multiple domains comma-separated (no spaces)

3. Redeploy after changing env variables
   ```
   Manual Deploy → Deploy latest commit
   ```

---

#### Issue: Upload Failures

**Symptoms:**
- Files not uploading
- Errors in upload endpoint

**Debug:**
1. Check Pinata API keys valid
2. Verify file size within limit
3. Check file type allowed
4. Review Pinata dashboard for errors
5. Check Pinata storage quota

---

#### Issue: Memory Limit Exceeded (OOM)

**Symptoms:**
- Service crashes
- "Out of memory" in logs
- Frequent restarts

**Solutions:**
1. Reduce MAX_FILE_SIZE
   ```env
   MAX_FILE_SIZE=5242880  # 5MB instead of 10MB
   ```

2. Optimize code
   - Use streams for large files
   - Clean up temp files
   - Optimize memory usage

3. Upgrade to paid plan (more RAM)

---

### 8. Backup & Recovery

#### Environment Variables Backup
Lưu lại tất cả env variables trong password manager:
- Pinata API keys
- ALLOWED_ORIGINS
- Other settings

#### Code Backup
- ✅ Code trên GitHub (primary)
- ✅ Local backup
- ✅ Document deployment process

#### Recovery Plan
Nếu service crashed hoàn toàn:
1. Check last working commit
2. Revert to that commit if needed
3. Redeploy
4. Verify env variables
5. Test all endpoints

---

### 9. Scaling Considerations

#### When to Upgrade from Free Tier?

**Upgrade if:**
- Need to avoid sleep (24/7 availability)
- Consistent high traffic (>100 req/hr)
- Larger file uploads needed
- Better performance required
- More than 750 hrs/month needed

#### Paid Plan Benefits:
- ✅ No sleep
- ✅ More RAM (1GB+)
- ✅ Better performance
- ✅ More concurrent connections
- ✅ Support SLA

---

### 10. Maintenance Tasks

#### Monthly Updates
```bash
# Update dependencies
npm outdated
npm update

# Security audit
npm audit
npm audit fix

# Test locally
npm start

# Deploy to production
git add .
git commit -m "Update dependencies"
git push
```

#### Security Best Practices
- 🔐 Rotate Pinata API keys every 3-6 months
- 🔍 Regular security audits
- 📊 Monitor access logs
- 🚨 Set up security alerts
- 🔒 Keep dependencies updated

---

## 📱 Quick Reference

### Important URLs
- **Render Dashboard**: https://dashboard.render.com/
- **Pinata Dashboard**: https://app.pinata.cloud/
- **Service Health**: `https://your-service.onrender.com/api/health`
- **API Docs**: `https://your-service.onrender.com/`

### Emergency Contacts
- Render Support: https://render.com/support
- Pinata Support: support@pinata.cloud

### Quick Commands
```bash
# Health check
curl https://your-service.onrender.com/api/health

# View logs
# → Go to Render Dashboard → Your Service → Logs

# Redeploy
# → Go to Render Dashboard → Your Service → Manual Deploy
```

---

**Remember**: Proactive monitoring prevents issues! 🛡️

Check your service regularly and address issues early before they become critical.

