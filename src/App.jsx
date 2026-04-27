import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, RefreshCw, Camera, ZoomIn, ZoomOut, Move, Sparkles, Loader2 } from 'lucide-react';
import { removeBackground } from '@imgly/background-removal';

const MM_TO_PX = 300 / 25.4;

const COUNTRY_SPECS = {
  SG: {
    name: 'Singapore',
    width_mm: 35,
    height_mm: 45,
    notes: 'Plain white background. Neutral expression. No glasses.',
    bg: '#FFFFFF',
  },
  US: {
    name: 'United States',
    width_mm: 51,
    height_mm: 51,
    notes: '2×2 inches. White or off-white background.',
    bg: '#FFFFFF',
  },
  UK: {
    name: 'United Kingdom',
    width_mm: 35,
    height_mm: 45,
    notes: 'Light grey or cream background preferred.',
    bg: '#F5F5F0',
  },
  SCHENGEN: {
    name: 'Schengen / EU',
    width_mm: 35,
    height_mm: 45,
    notes: 'Light grey background. Used across EU Schengen states.',
    bg: '#F0F0F0',
  },
  AU: {
    name: 'Australia',
    width_mm: 35,
    height_mm: 45,
    notes: 'Plain light background. Mouth closed, neutral.',
    bg: '#F5F5F5',
  },
  CA: {
    name: 'Canada',
    width_mm: 50,
    height_mm: 70,
    notes: 'White or light background.',
    bg: '#FFFFFF',
  },
};

const PREVIEW_W = 280;

export default function App() {
  const [country, setCountry] = useState('SG');
  const [originalImage, setOriginalImage] = useState(null);
  const [cleanedImage, setCleanedImage] = useState(null);
  const [removingBg, setRemovingBg] = useState(false);
  const [bgProgress, setBgProgress] = useState(0);
  const [imgScale, setImgScale] = useState(1);
  const [imgX, setImgX] = useState(0);
  const [imgY, setImgY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0, imgX: 0, imgY: 0 });
  const [outputs, setOutputs] = useState(null);
  const fileInputRef = useRef(null);
  const previewCanvasRef = useRef(null);

  const spec = COUNTRY_SPECS[country];
  const aspect = spec.width_mm / spec.height_mm;
  const previewH = Math.round(PREVIEW_W / aspect);

  // The image we use for rendering: cleaned if available, otherwise original
  const renderImage = cleanedImage || originalImage;

  useEffect(() => {
    if (!renderImage || !previewCanvasRef.current) return;
    const canvas = previewCanvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = PREVIEW_W;
    canvas.height = previewH;

    ctx.fillStyle = spec.bg;
    ctx.fillRect(0, 0, PREVIEW_W, previewH);

    const imgRatio = renderImage.width / renderImage.height;
    const previewRatio = PREVIEW_W / previewH;
    let baseW, baseH;
    if (imgRatio > previewRatio) {
      baseH = previewH;
      baseW = baseH * imgRatio;
    } else {
      baseW = PREVIEW_W;
      baseH = baseW / imgRatio;
    }

    const drawW = baseW * imgScale;
    const drawH = baseH * imgScale;
    const drawX = (PREVIEW_W - drawW) / 2 + imgX;
    const drawY = (previewH - drawH) / 2 + imgY;

    ctx.drawImage(renderImage, drawX, drawY, drawW, drawH);

    // Oval guide
    ctx.strokeStyle = 'rgba(107, 123, 90, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    const ovalCenterX = PREVIEW_W / 2;
    const ovalCenterY = previewH * 0.42;
    const ovalH = previewH * 0.62;
    const ovalW = ovalH * 0.72;
    ctx.beginPath();
    ctx.ellipse(ovalCenterX, ovalCenterY, ovalW / 2, ovalH / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#2C2A26';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, PREVIEW_W, previewH);
  }, [renderImage, imgScale, imgX, imgY, country, previewH, spec.bg]);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setOriginalImage(img);
        setCleanedImage(null);
        setImgScale(1);
        setImgX(0);
        setImgY(0);
        setOutputs(null);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveBackground = async () => {
    if (!originalImage) return;
    setRemovingBg(true);
    setBgProgress(0);

    try {
      // Convert image to blob for the library
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = originalImage.width;
      tempCanvas.height = originalImage.height;
      const tempCtx = tempCanvas.getContext('2d');
      tempCtx.drawImage(originalImage, 0, 0);

      const imageBlob = await new Promise((resolve) =>
        tempCanvas.toBlob(resolve, 'image/png')
      );

      const cleanedBlob = await removeBackground(imageBlob, {
        progress: (key, current, total) => {
          if (total > 0) {
            setBgProgress(Math.round((current / total) * 100));
          }
        },
      });

      const cleanedUrl = URL.createObjectURL(cleanedBlob);
      const cleanedImg = new Image();
      cleanedImg.onload = () => {
        setCleanedImage(cleanedImg);
        setRemovingBg(false);
        setBgProgress(0);
      };
      cleanedImg.src = cleanedUrl;
    } catch (err) {
      console.error('Background removal failed:', err);
      alert('Background removal failed. Please try again or use a clearer photo.');
      setRemovingBg(false);
      setBgProgress(0);
    }
  };

  const handleMouseDown = (e) => {
    if (!renderImage) return;
    setIsDragging(true);
    const rect = e.currentTarget.getBoundingClientRect();
    setDragStart({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      imgX,
      imgY,
    });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - rect.left) - dragStart.x;
    const dy = (e.clientY - rect.top) - dragStart.y;
    setImgX(dragStart.imgX + dx);
    setImgY(dragStart.imgY + dy);
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleTouchStart = (e) => {
    if (!renderImage) return;
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    setIsDragging(true);
    setDragStart({
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
      imgX,
      imgY,
    });
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (touch.clientX - rect.left) - dragStart.x;
    const dy = (touch.clientY - rect.top) - dragStart.y;
    setImgX(dragStart.imgX + dx);
    setImgY(dragStart.imgY + dy);
  };

  const handleTouchEnd = () => setIsDragging(false);

  const generateOutputs = () => {
    if (!renderImage) return;

    const targetW = Math.round(spec.width_mm * MM_TO_PX);
    const targetH = Math.round(spec.height_mm * MM_TO_PX);
    const previewToOutput = targetW / PREVIEW_W;

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = spec.bg;
    ctx.fillRect(0, 0, targetW, targetH);

    const imgRatio = renderImage.width / renderImage.height;
    const previewRatio = PREVIEW_W / previewH;
    let baseW, baseH;
    if (imgRatio > previewRatio) {
      baseH = previewH;
      baseW = baseH * imgRatio;
    } else {
      baseW = PREVIEW_W;
      baseH = baseW / imgRatio;
    }

    const drawW = baseW * imgScale * previewToOutput;
    const drawH = baseH * imgScale * previewToOutput;
    const drawX = (targetW - drawW) / 2 + imgX * previewToOutput;
    const drawY = (targetH - drawH) / 2 + imgY * previewToOutput;

    ctx.drawImage(renderImage, drawX, drawY, drawW, drawH);

    const photoUrl = canvas.toDataURL('image/jpeg', 0.95);

    // Print sheet
    const sheetW = 1800;
    const sheetH = 1200;
    const sheet = document.createElement('canvas');
    sheet.width = sheetW;
    sheet.height = sheetH;
    const sctx = sheet.getContext('2d');
    sctx.fillStyle = '#FFFFFF';
    sctx.fillRect(0, 0, sheetW, sheetH);

    const margin = 40;
    const gap = 20;
    const cols = Math.floor((sheetW - margin * 2 + gap) / (targetW + gap));
    const rows = Math.floor((sheetH - margin * 2 + gap) / (targetH + gap));
    const totalW = cols * targetW + (cols - 1) * gap;
    const totalH = rows * targetH + (rows - 1) * gap;
    const startX = (sheetW - totalW) / 2;
    const startY = (sheetH - totalH) / 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * (targetW + gap);
        const y = startY + r * (targetH + gap);
        sctx.drawImage(canvas, x, y);
        sctx.strokeStyle = '#CCCCCC';
        sctx.lineWidth = 1;
        sctx.setLineDash([4, 4]);
        sctx.strokeRect(x, y, targetW, targetH);
      }
    }
    sctx.setLineDash([]);

    const sheetUrl = sheet.toDataURL('image/jpeg', 0.92);

    setOutputs({
      photo: photoUrl,
      sheet: sheetUrl,
      count: cols * rows,
      width: targetW,
      height: targetH,
    });
  };

  // This works on Netlify because we're not in a sandboxed iframe
  const downloadImage = (url, filename) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const reset = () => {
    setOriginalImage(null);
    setCleanedImage(null);
    setImgScale(1);
    setImgX(0);
    setImgY(0);
    setOutputs(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#F5F1EA',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      color: '#2C2A26',
      padding: '32px 20px',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; }
        .serif { font-family: 'EB Garamond', Georgia, serif; }
        button, label { transition: all 0.2s ease; cursor: pointer; }
        button:hover:not(:disabled), label:hover { transform: translateY(-1px); }
        button:disabled { opacity: 0.5; cursor: not-allowed; }
        .country-btn.active {
          background: #6B7B5A !important;
          color: #F5F1EA !important;
          border-color: #6B7B5A !important;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .spin { animation: spin 1s linear infinite; }
      `}</style>

      <div style={{ maxWidth: 720, margin: '0 auto' }}>
        {/* Header */}
        <header style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            display: 'inline-block',
            padding: '6px 14px',
            border: '1px solid #6B7B5A',
            borderRadius: 100,
            fontSize: 11,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: '#6B7B5A',
            marginBottom: 20,
          }}>
            A DannyBunny Tool
          </div>
          <h1 className="serif" style={{
            fontSize: 'clamp(36px, 7vw, 54px)',
            fontWeight: 500,
            lineHeight: 1.1,
            margin: '0 0 12px',
            letterSpacing: '-0.02em',
          }}>
            The Passport Photo Maker
          </h1>
          <p style={{
            fontSize: 16,
            color: '#5C5852',
            maxWidth: 480,
            margin: '0 auto',
            lineHeight: 1.5,
          }}>
            Snap a photo, clean the background, get a properly sized passport photo. No CVS run, no fifteen-dollar booth.
          </p>
        </header>

        {/* Country selector */}
        <section style={{ marginBottom: 24 }}>
          <h2 style={{
            fontSize: 11,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: '#5C5852',
            marginBottom: 12,
            fontWeight: 600,
          }}>
            01. Choose your country
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
            gap: 8,
          }}>
            {Object.entries(COUNTRY_SPECS).map(([code, s]) => (
              <button
                key={code}
                onClick={() => { setCountry(code); setOutputs(null); }}
                className={`country-btn ${country === code ? 'active' : ''}`}
                style={{
                  padding: '12px 8px',
                  background: '#FFFFFF',
                  border: '1px solid #D9D3C7',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#2C2A26',
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
          <p style={{
            fontSize: 13,
            color: '#5C5852',
            marginTop: 12,
            fontStyle: 'italic',
            lineHeight: 1.5,
          }}>
            {spec.notes} Photo size: {spec.width_mm}×{spec.height_mm}mm.
          </p>
        </section>

        {/* Upload + position */}
        <section style={{ marginBottom: 24 }}>
          <h2 style={{
            fontSize: 11,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: '#5C5852',
            marginBottom: 12,
            fontWeight: 600,
          }}>
            02. {originalImage ? 'Position your face inside the oval' : 'Upload your photo'}
          </h2>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
            id="photo-input"
          />

          {!originalImage ? (
            <div style={{
              background: '#FFFFFF',
              border: '1px dashed #B8B0A0',
              borderRadius: 12,
              padding: 32,
              textAlign: 'center',
            }}>
              <Camera size={36} color="#6B7B5A" style={{ marginBottom: 12 }} />
              <p style={{ fontSize: 14, color: '#5C5852', marginBottom: 16, lineHeight: 1.5 }}>
                Face the camera straight on. Even light. No glasses, hat, or smile. The background can be anything, we'll clean it up.
              </p>
              <label
                htmlFor="photo-input"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '12px 24px',
                  background: '#2C2A26',
                  color: '#F5F1EA',
                  borderRadius: 100,
                  fontSize: 14,
                  fontWeight: 500,
                }}
              >
                <Upload size={16} />
                Choose photo
              </label>
            </div>
          ) : (
            <div style={{
              background: '#FFFFFF',
              borderRadius: 12,
              padding: 20,
              textAlign: 'center',
            }}>
              <div
                style={{
                  display: 'inline-block',
                  cursor: isDragging ? 'grabbing' : 'grab',
                  userSelect: 'none',
                  touchAction: 'none',
                  marginBottom: 16,
                }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                <canvas
                  ref={previewCanvasRef}
                  style={{
                    display: 'block',
                    boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
                    pointerEvents: 'none',
                  }}
                />
              </div>

              <p style={{
                fontSize: 12,
                color: '#5C5852',
                margin: '0 0 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}>
                <Move size={12} /> Drag to position. Use buttons to zoom.
              </p>

              {/* Background removal button or progress */}
              {!cleanedImage && !removingBg && (
                <button
                  onClick={handleRemoveBackground}
                  style={{
                    padding: '10px 20px',
                    background: '#F4E8D0',
                    color: '#6B5A2C',
                    border: '1px solid #E8D9B8',
                    borderRadius: 100,
                    fontSize: 13,
                    fontWeight: 500,
                    marginBottom: 16,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Sparkles size={14} />
                  Clean up background
                </button>
              )}

              {removingBg && (
                <div style={{
                  background: '#F4E8D0',
                  border: '1px solid #E8D9B8',
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 16,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  justifyContent: 'center',
                }}>
                  <Loader2 size={16} className="spin" color="#6B5A2C" />
                  <span style={{ fontSize: 13, color: '#6B5A2C' }}>
                    {bgProgress < 100
                      ? `Loading model & cleaning background... ${bgProgress}%`
                      : 'Almost done...'}
                  </span>
                </div>
              )}

              {cleanedImage && (
                <div style={{
                  background: '#E8F0E0',
                  border: '1px solid #B8D0A0',
                  borderRadius: 8,
                  padding: 12,
                  marginBottom: 16,
                  fontSize: 12,
                  color: '#3C5A2C',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}>
                  <Sparkles size={14} />
                  Background cleaned. You can adjust position before downloading.
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
                <button
                  onClick={() => setImgScale(s => Math.max(0.5, s - 0.1))}
                  style={{
                    width: 40, height: 40, padding: 0,
                    background: '#FFFFFF', border: '1px solid #D9D3C7',
                    borderRadius: 100, display: 'inline-flex',
                    alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <ZoomOut size={16} />
                </button>
                <span style={{ fontSize: 13, color: '#5C5852', minWidth: 50, textAlign: 'center' }}>
                  {Math.round(imgScale * 100)}%
                </span>
                <button
                  onClick={() => setImgScale(s => Math.min(3, s + 0.1))}
                  style={{
                    width: 40, height: 40, padding: 0,
                    background: '#FFFFFF', border: '1px solid #D9D3C7',
                    borderRadius: 100, display: 'inline-flex',
                    alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <ZoomIn size={16} />
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                <label
                  htmlFor="photo-input"
                  style={{
                    padding: '10px 20px',
                    background: 'transparent',
                    border: '1px solid #2C2A26',
                    color: '#2C2A26',
                    borderRadius: 100,
                    fontSize: 13,
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  Choose another
                </label>
                <button
                  onClick={generateOutputs}
                  disabled={removingBg}
                  style={{
                    padding: '10px 24px',
                    background: '#6B7B5A',
                    color: '#F5F1EA',
                    border: 'none',
                    borderRadius: 100,
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  Make passport photo
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Output */}
        {outputs && (
          <section style={{ marginBottom: 24 }}>
            <h2 style={{
              fontSize: 11,
              letterSpacing: 2,
              textTransform: 'uppercase',
              color: '#5C5852',
              marginBottom: 12,
              fontWeight: 600,
            }}>
              03. Your passport photo
            </h2>
            <div style={{
              background: '#FFFFFF',
              borderRadius: 12,
              padding: 24,
              textAlign: 'center',
            }}>
              <div style={{
                display: 'inline-block',
                padding: 16,
                background: '#F5F1EA',
                borderRadius: 8,
                marginBottom: 16,
              }}>
                <img
                  src={outputs.photo}
                  alt="Passport"
                  style={{
                    height: 220,
                    width: 'auto',
                    display: 'block',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                  }}
                />
              </div>
              <p style={{ fontSize: 12, color: '#5C5852', margin: '0 0 16px' }}>
                {spec.width_mm}×{spec.height_mm}mm at 300 DPI · {outputs.width}×{outputs.height}px
              </p>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => downloadImage(outputs.photo, `passport-${country.toLowerCase()}.jpg`)}
                  style={{
                    padding: '12px 24px',
                    background: '#2C2A26',
                    color: '#F5F1EA',
                    border: 'none',
                    borderRadius: 100,
                    fontSize: 13,
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Download size={14} />
                  Download photo
                </button>
                <button
                  onClick={() => downloadImage(outputs.sheet, `passport-${country.toLowerCase()}-printsheet.jpg`)}
                  style={{
                    padding: '12px 24px',
                    background: '#6B7B5A',
                    color: '#F5F1EA',
                    border: 'none',
                    borderRadius: 100,
                    fontSize: 13,
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Download size={14} />
                  Download 4×6 print sheet ({outputs.count} copies)
                </button>
                <button
                  onClick={reset}
                  style={{
                    padding: '12px 20px',
                    background: 'transparent',
                    border: '1px solid #2C2A26',
                    color: '#2C2A26',
                    borderRadius: 100,
                    fontSize: 13,
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <RefreshCw size={14} />
                  Start over
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Honest note */}
        <section style={{
          background: '#EFE9DD',
          border: '1px solid #D9D3C7',
          borderRadius: 8,
          padding: 18,
          marginBottom: 32,
        }}>
          <p style={{ fontSize: 12, color: '#5C5852', margin: 0, lineHeight: 1.6 }}>
            <strong style={{ color: '#2C2A26' }}>Honest note.</strong> Background removal happens entirely in your browser. Your photo never leaves your device. Some embassies and government offices may still require an in-person photo. Use this for digital applications, renewals, and visa forms where accepted.
          </p>
        </section>

        <footer style={{ textAlign: 'center', paddingTop: 16, borderTop: '1px solid #D9D3C7' }}>
          <p className="serif" style={{
            fontSize: 14,
            color: '#5C5852',
            margin: 0,
            fontStyle: 'italic',
          }}>
            © DannyBunny · dannybunny.co
          </p>
        </footer>
      </div>
    </div>
  );
}
