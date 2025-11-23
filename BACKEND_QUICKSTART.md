# Backend API Quick Start Guide

This guide will help you get the IPFS backend API up and running in minutes.

## 📦 What You Need

1. **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
2. **Pinata Account** - [Sign up free](https://app.pinata.cloud/)

## 🚀 Setup Steps

### Step 1: Get Pinata API Keys

1. Go to [Pinata Dashboard](https://app.pinata.cloud/)
2. Click on "API Keys" in the sidebar
3. Click "New Key" button
4. Configure permissions:
   - ✅ Enable `pinFileToIPFS`
   - ✅ Enable `pinJSONToIPFS`
5. Give it a name like "Diploma DApp"
6. Click "Create Key"
7. **Important:** Copy both the API Key and API Secret immediately (you won't see the secret again!)

### Step 2: Install Backend

Open terminal and run:

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install
```

### Step 3: Configure Environment

```bash
# Copy example environment file
cp env.example .env
```

Edit the `.env` file and add your Pinata credentials:

```env
PINATA_API_KEY=your_api_key_here
PINATA_SECRET_KEY=your_secret_key_here
PORT=3001
ALLOWED_ORIGINS=http://localhost:3000
MAX_FILE_SIZE=10485760
```

### Step 4: Start the Server

```bash
npm start
```

You should see:

```
🔐 Testing Pinata authentication...
✅ Pinata authentication successful

========================================
🚀 Diploma DApp IPFS API Server
========================================
📡 Server running on port 3001
🌐 API URL: http://localhost:3001
✅ Server is ready to accept requests
```

## ✅ Verify It's Working

### Test 1: Health Check

Open browser and visit: http://localhost:3001/api/health

You should see:
```json
{
  "success": true,
  "message": "API is running",
  "timestamp": "2025-11-23T..."
}
```

### Test 2: Upload Test (Optional)

```bash
# Create a test file
echo "Test diploma content" > test.pdf

# Upload it
curl -X POST http://localhost:3001/api/upload-diploma \
  -F "file=@test.pdf"
```

You should get a response with an IPFS CID!

## 🔗 Connect to Frontend

1. Make sure backend is running on port 3001
2. In a new terminal, start the frontend:
   ```bash
   cd front-end/my-dapp
   npm start
   ```
3. Frontend will automatically connect to backend at `http://localhost:3001`

## 🐛 Troubleshooting

### "Pinata authentication failed"
- Double-check your API keys in `.env`
- Make sure there are no extra spaces
- Verify permissions are enabled in Pinata dashboard

### "Port 3001 already in use"
- Change PORT in `.env` to a different port (e.g., 3002)
- Or kill the process using port 3001:
  ```bash
  # Windows
  netstat -ano | findstr :3001
  taskkill /PID <PID> /F
  
  # Mac/Linux
  lsof -ti:3001 | xargs kill -9
  ```

### "Module not found"
- Run `npm install` again
- Delete `node_modules` and run `npm install` again

### "CORS error" in frontend
- Make sure `ALLOWED_ORIGINS` in backend `.env` includes your frontend URL
- Default is `http://localhost:3000`
- Restart backend after changing `.env`

## 📊 What's Next?

Your backend is now ready! Here's what you can do:

1. **Issue diplomas** - Use the frontend to issue diplomas with real IPFS storage
2. **Check Pinata dashboard** - View all uploaded files at https://app.pinata.cloud/
3. **Monitor logs** - Watch the terminal for upload activity
4. **Deploy to production** - See `backend/README.md` for deployment guides

## 🔗 Resources

- [Backend API Documentation](backend/README.md) - Full API reference
- [Pinata Documentation](https://docs.pinata.cloud/) - Learn more about Pinata
- [Main Project README](README.md) - Complete project documentation

---

**Need help?** Check the full documentation in `backend/README.md` or open an issue on GitHub.

