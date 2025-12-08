# Diploma DApp - IPFS Upload Backend API

Backend API server for handling IPFS uploads for the Diploma DApp using Pinata.

## 📋 Overview

This Express.js backend provides secure IPFS upload functionality for diploma files and metadata through Pinata. It includes:

- ✅ File upload handling (PDF, JPG, PNG)
- ✅ JSON metadata upload
- ✅ File validation (size, type)
- ✅ Rate limiting
- ✅ CORS configuration
- ✅ Error handling and logging
- ✅ Pinata integration

## 🏗️ Architecture

```
backend/
├── src/
│   ├── index.js              # Main Express server
│   ├── config/
│   │   └── config.js         # Configuration loader
│   ├── routes/
│   │   └── upload.js         # Upload endpoints
│   ├── services/
│   │   └── pinataService.js  # Pinata IPFS integration
│   └── middleware/
│       ├── validation.js     # File validation
│       ├── rateLimiter.js    # Rate limiting
│       └── errorHandler.js   # Error handling
├── package.json
├── env.example               # Environment variables template
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Pinata account with API keys ([Sign up here](https://app.pinata.cloud/))

### Installation

1. **Navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create a `.env` file in the backend directory:
   ```bash
   cp env.example .env
   ```

   Edit `.env` and add your Pinata credentials:
   ```env
   # Pinata API Credentials
   PINATA_API_KEY=your_pinata_api_key_here
   PINATA_SECRET_KEY=your_pinata_secret_key_here

   # Server Configuration
   PORT=3001

   # CORS - Frontend URL
   ALLOWED_ORIGINS=http://localhost:3000

   # File Upload Configuration (in bytes)
   MAX_FILE_SIZE=10485760

   # Metadata Encryption Configuration
   # Generate a strong encryption key (32+ characters recommended)
   # You can use: openssl rand -base64 32
   # Or: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ENCRYPTION_KEY=your_encryption_key_here_minimum_32_characters

   # Enable/disable metadata encryption (default: true)
   ENABLE_METADATA_ENCRYPTION=true
   ```

   **Getting Pinata API Keys:**
   1. Go to [Pinata Dashboard](https://app.pinata.cloud/)
   2. Sign up or log in
   3. Navigate to "API Keys" section
   4. Click "New Key"
   5. Enable "pinFileToIPFS" and "pinJSONToIPFS" permissions
   6. Copy the API Key and API Secret

4. **Start the server**

   Development mode (with auto-reload):
   ```bash
   npm run dev
   ```

   Production mode:
   ```bash
   npm start
   ```

   You should see:
   ```
   ========================================
   🚀 Diploma DApp IPFS API Server
   ========================================
   📡 Server running on port 3001
   🌐 API URL: http://localhost:3001
   ✅ Server is ready to accept requests
   ```

## 📡 API Endpoints

### Health Check

**GET /** or **GET /api/health**

Check if the API is running.

**Response:**
```json
{
  "success": true,
  "message": "API is running",
  "timestamp": "2025-11-23T10:30:00.000Z"
}
```

### Upload Diploma File

**POST /api/upload-diploma**

Upload a diploma file (PDF/image) to IPFS.

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body: Form data with `file` field

**Example (JavaScript):**
```javascript
const formData = new FormData();
formData.append('file', fileObject);

const response = await fetch('http://localhost:3001/api/upload-diploma', {
  method: 'POST',
  body: formData,
});

const data = await response.json();
console.log('CID:', data.cid);
```

**Response (Success - 200):**
```json
{
  "success": true,
  "cid": "QmXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXx",
  "fileName": "diploma.pdf",
  "fileSize": 245678,
  "mimeType": "application/pdf",
  "timestamp": "2025-11-23T10:30:00.000Z",
  "ipfsUrl": "ipfs://QmXxXxXx...",
  "gatewayUrl": "https://gateway.pinata.cloud/ipfs/QmXxXxXx..."
}
```

**Response (Error - 400):**
```json
{
  "success": false,
  "error": "File size exceeds maximum limit of 10MB"
}
```

**Validation Rules:**
- Maximum file size: 10MB (configurable)
- Allowed file types: PDF, JPG, JPEG, PNG
- File field name must be `file`

### Upload Metadata

**POST /api/upload-metadata**

Upload diploma metadata JSON to IPFS.

**Request:**
- Method: `POST`
- Content-Type: `application/json`
- Body: JSON metadata object

**Example (JavaScript):**
```javascript
const metadata = {
  name: "Diploma #1",
  description: "Diploma for John Doe",
  image: "ipfs://QmXxXxXx...",
  attributes: [
    { trait_type: "Recipient", value: "John Doe" },
    { trait_type: "Course", value: "Computer Science" },
    { trait_type: "Institution", value: "University Name" },
    { trait_type: "Issue Date", value: "2025-11-22" },
    { trait_type: "Diploma ID", value: "CERT-2025-001" }
  ]
};

const response = await fetch('http://localhost:3001/api/upload-metadata', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(metadata),
});

const data = await response.json();
console.log('Metadata CID:', data.cid);
```

**Response (Success - 200):**
```json
{
  "success": true,
  "cid": "QmYyYyYyYyYyYyYyYyYyYyYyYyYyYyYyYyYyYyYyYyYy",
  "metadata": { ... },
  "timestamp": "2025-11-23T10:30:00.000Z",
  "ipfsUrl": "ipfs://QmYyYyYy...",
  "gatewayUrl": "https://gateway.pinata.cloud/ipfs/QmYyYyYy..."
}
```

**Response (Error - 400):**
```json
{
  "success": false,
  "error": "Missing required fields: name, description"
}
```

**Validation Rules:**
- Required fields: `name`, `description`
- `attributes` must be an array (if provided)

## 🔒 Security Features

### Metadata Encryption

All metadata uploaded to IPFS is automatically encrypted using **AES-256-GCM** encryption before being stored. This ensures that sensitive diploma information remains confidential even if IPFS content is publicly accessible.

**How it works:**
1. Metadata is encrypted on the backend using a strong encryption key
2. Encrypted data is stored on IPFS in a format: `{ encrypted: true, data: "encrypted_base64_string" }`
3. When fetching metadata, the frontend automatically detects encryption and decrypts using the same key

**Configuration:**
- Set `ENCRYPTION_KEY` in your `.env` file (minimum 32 characters recommended)
- Generate a secure key using:
  ```bash
  # Using OpenSSL
  openssl rand -base64 32
  
  # Using Node.js
  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
  ```
- Set `ENABLE_METADATA_ENCRYPTION=false` to disable encryption (not recommended for production)

**Frontend Configuration:**
- Set `REACT_APP_ENCRYPTION_KEY` in your frontend `.env` file with the same key
- The frontend will automatically decrypt metadata when fetching from IPFS

**Security Notes:**
- ⚠️ **Never commit encryption keys to version control**
- ⚠️ **Use different keys for development and production**
- ⚠️ **Store production keys securely (e.g., environment variables, secret management services)**
- ⚠️ **If you lose the encryption key, encrypted metadata cannot be recovered**

### Rate Limiting

- **File uploads:** 100 requests per 15 minutes per IP
- **Metadata uploads:** 200 requests per 15 minutes per IP

When rate limit is exceeded:
```json
{
  "success": false,
  "error": "Too many upload requests from this IP, please try again later."
}
```

### CORS Configuration

By default, only requests from `http://localhost:3000` are allowed. Configure additional origins in `.env`:

```env
ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com
```

### File Validation

- File size limits (default: 10MB)
- MIME type validation (PDF, JPG, PNG only)
- Filename sanitization

## 🧪 Testing

### Test Metadata Encryption

**Option 1: Test encryption/decryption locally (without IPFS)**

Test the encryption service directly:

```bash
cd backend
node test-encryption.js
```

This will:
- ✅ Test encryption of metadata
- ✅ Test decryption of encrypted data
- ✅ Verify data integrity
- ✅ Test encryption detection
- ✅ Test wrong key protection

**Option 2: Test with actual IPFS upload**

Test the full flow including IPFS upload:

```bash
cd backend
node test-ipfs-encryption.js
```

This will:
- ✅ Upload encrypted metadata to IPFS
- ✅ Fetch metadata from IPFS
- ✅ Verify encryption status
- ✅ Decrypt and verify data integrity

**Option 3: Test via API endpoint**

1. **Start the backend server:**
   ```bash
   npm start
   ```

2. **Upload metadata via API:**
   ```bash
   curl -X POST http://localhost:3001/api/upload-metadata \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Test Diploma",
       "description": "Test encryption",
       "attributes": [
         {"trait_type": "Recipient", "value": "John Doe"}
       ]
     }'
   ```

3. **Check the response** - it should return a CID:
   ```json
   {
     "success": true,
     "cid": "QmXxXxXx...",
     "ipfsUrl": "ipfs://QmXxXxXx...",
     "gatewayUrl": "https://gateway.pinata.cloud/ipfs/QmXxXxXx..."
   }
   ```

4. **Fetch from IPFS gateway** to verify encryption:
   ```bash
   curl https://gateway.pinata.cloud/ipfs/QmXxXxXx...
   ```

   The response should look like:
   ```json
   {
     "encrypted": true,
     "data": "base64_encrypted_string_here..."
   }
   ```

   If you see the original metadata structure instead, encryption is not working.

**Option 4: Test via Frontend**

1. **Set encryption key in frontend `.env`:**
   ```env
   REACT_APP_ENCRYPTION_KEY=your_encryption_key_here
   ```

2. **Start frontend:**
   ```bash
   cd front-end/my-dapp
   npm start
   ```

3. **Issue a diploma** through the UI
4. **Check browser console** for encryption/decryption logs:
   - Look for: `🔒 Metadata encrypted before upload`
   - Look for: `🔓 Decrypting metadata from IPFS...`
   - Look for: `✅ Metadata decrypted successfully`

5. **Verify in browser DevTools:**
   - Open Network tab
   - Find the IPFS gateway request
   - Check response - should show `{"encrypted": true, "data": "..."}`

### Test with cURL

**Upload a file:**
```bash
curl -X POST http://localhost:3001/api/upload-diploma \
  -F "file=@/path/to/diploma.pdf"
```

**Upload metadata:**
```bash
curl -X POST http://localhost:3001/api/upload-metadata \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Diploma",
    "description": "Test diploma description",
    "attributes": []
  }'
```

**Health check:**
```bash
curl http://localhost:3001/api/health
```

### Test with Frontend

1. Ensure backend is running on port 3001
2. Start frontend: `cd ../front-end/my-dapp && npm start`
3. Navigate to "Issue Diploma" page
4. Fill in form and upload a diploma file
5. Check backend logs for upload confirmation

## 📊 Logging

The server logs all requests using Morgan:

```
📨 POST /api/upload-diploma - ::1
📤 Uploading diploma file: diploma.pdf (245678 bytes)
✅ File uploaded to IPFS: QmXxXxXx...
```

Error logs include:
- Request path and method
- Error message and stack trace
- IP address
- Timestamp

## 🚢 Production Deployment

### Quick Deploy to Render (Recommended)

**📖 For detailed deployment guide, see [DEPLOY.md](./DEPLOY.md)**

**✅ For pre-deployment testing, see [PREDEPLOYMENT_TEST.md](./PREDEPLOYMENT_TEST.md)**

**📋 For step-by-step checklist, see [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)**

**📊 For monitoring guide, see [MONITORING.md](./MONITORING.md)**

#### Quick Steps:

1. **Push code to GitHub**
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push
   ```

2. **Create new Web Service on Render**
   - Go to https://dashboard.render.com/
   - New → Web Service
   - Connect your GitHub repo
   - Select `backend` as root directory

3. **Configure:**
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Add Environment Variables:**
     ```
     NODE_ENV=production
     PINATA_API_KEY=your_key
     PINATA_SECRET_KEY=your_secret
     PORT=10000
     ALLOWED_ORIGINS=https://your-frontend-domain.com
     MAX_FILE_SIZE=10485760
     ```

4. **Deploy** and wait for build to complete!

### Environment Variables

Update `.env` for production:

```env
NODE_ENV=production
PORT=10000
ALLOWED_ORIGINS=https://yourdomain.com
MAX_FILE_SIZE=10485760
```

### Using PM2 (Process Manager)

```bash
npm install -g pm2

# Start server
pm2 start src/index.js --name diploma-api

# View logs
pm2 logs diploma-api

# Restart
pm2 restart diploma-api

# Stop
pm2 stop diploma-api
```

### Docker Deployment

Create `Dockerfile`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3001
CMD ["node", "src/index.js"]
```

Build and run:
```bash
docker build -t diploma-api .
docker run -p 3001:3001 --env-file .env diploma-api
```

### Reverse Proxy (Nginx)

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

## 🐛 Troubleshooting

### "Pinata authentication failed"

- Check your `PINATA_API_KEY` and `PINATA_SECRET_KEY` in `.env`
- Ensure API keys have correct permissions in Pinata dashboard
- Verify you copied keys correctly (no extra spaces)

### "Not allowed by CORS"

- Add your frontend URL to `ALLOWED_ORIGINS` in `.env`
- Ensure URLs match exactly (including protocol and port)
- Restart server after changing `.env`

### "File size exceeds maximum limit"

- Check `MAX_FILE_SIZE` in `.env` (value in bytes)
- Default is 10MB (10485760 bytes)
- Increase if needed: `MAX_FILE_SIZE=20971520` (20MB)

### "Too many upload requests"

- Rate limit protection is active
- Wait 15 minutes or adjust limits in `src/config/config.js`
- Check if someone is spamming your API

### Port already in use

```bash
# Find process using port 3001
lsof -i :3001

# Kill process
kill -9 <PID>

# Or use different port
PORT=3002 npm start
```

## 🔗 Integration with Frontend

The frontend is already configured to use this backend. Just ensure:

1. Backend is running on `http://localhost:3001`
2. Frontend `constants.js` has: `BACKEND_API_URL = 'http://localhost:3001/api'`
3. Both servers are running simultaneously

The frontend's `ipfsService.js` will automatically:
- Upload files via `/api/upload-diploma`
- Upload metadata via `/api/upload-metadata`
- Handle errors and display them to users

## 📚 Additional Resources

- [Pinata Documentation](https://docs.pinata.cloud/)
- [IPFS Documentation](https://docs.ipfs.tech/)
- [Express.js Documentation](https://expressjs.com/)
- [Multer Documentation](https://github.com/expressjs/multer)

## 📄 License

MIT License - See main project LICENSE file

## 🤝 Contributing

Contributions are welcome! Please follow the project's contributing guidelines.

---

**Built with ❤️ for the Diploma DApp**

