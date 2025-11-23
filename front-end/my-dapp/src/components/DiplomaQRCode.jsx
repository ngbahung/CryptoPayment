import React, { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';

/**
 * DiplomaQRCode Component
 * Generates a QR code for diploma verification with download functionality
 * 
 * @param {string} tokenId - The diploma token ID
 * @param {number} size - QR code size in pixels (default: 200)
 * @param {boolean} showDownload - Whether to show download button (default: true)
 */
const DiplomaQRCode = ({ tokenId, size = 200, showDownload = true }) => {
  const qrRef = useRef(null);

  // Generate verification URL
  const verificationUrl = `${window.location.origin}${window.location.pathname}#verify?tokenId=${tokenId}`;

  /**
   * Download QR code as PNG image
   */
  const handleDownload = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) {
      console.error('QR code canvas not found');
      return;
    }

    try {
      // Convert canvas to data URL
      const dataUrl = canvas.toDataURL('image/png');
      
      // Create temporary link and trigger download
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `diploma-qr-${tokenId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error downloading QR code:', error);
      alert('Failed to download QR code. Please try again.');
    }
  };

  return (
    <div className="qr-code-section">
      <div className="qr-code-container" ref={qrRef}>
        <QRCodeCanvas
          value={verificationUrl}
          size={size}
          level="M"
          includeMargin={true}
          className="qr-code-canvas"
        />
      </div>
      
      {showDownload && (
        <button
          onClick={handleDownload}
          className="btn btn-secondary btn-sm qr-download-btn"
          title="Download QR code as PNG image"
        >
          📥 Download QR Code
        </button>
      )}
      
      <p className="qr-code-description">
        Scan to verify diploma #{tokenId}
      </p>
    </div>
  );
};

export default DiplomaQRCode;

