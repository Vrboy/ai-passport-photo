
/* Simple single-file "React-like" app without React dependency to keep it lightweight.
   Uses face-api (loaded from CDN) for face detection. Default language: Bahasa Melayu.
*/
export default function App(){
  let lang = 'ms'; // 'ms' for Bahasa Melayu, 'en' for English
  let state = {
    stream: null,
    capturedDataUrl: null,
    detectedBox: null,
    paid: false
  };

  function t(ms, en){
    return lang==='ms' ? ms : en;
  }

  function el(html){
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    return template.content.firstChild;
  }

  function render(){
    const html = `
      <div class="container">
        <div class="card">
          <div class="header">
            <div>
              <h1>AI Passport Photo Booth</h1>
              <div class="small">Tangkap foto passport secara langsung dari kamera anda</div>
            </div>
            <div class="controls">
              <button id="langBtn" class="lang-toggle">${lang==='ms' ? 'BM' : 'EN'}</button>
            </div>
          </div>

          <div style="display:flex;gap:20px;flex-wrap:wrap;">
            <div>
              <div class="video-wrap card" style="padding:0;">
                <video id="video" autoplay muted playsinline></video>
                <div class="guide-box" id="guideBox"></div>
              </div>

              <div class="buttons">
                <button id="startBtn" class="btn">${t('Mula Kamera','Start Camera')}</button>
                <button id="captureBtn" class="btn secondary">${t('Ambil Gambar','Capture')}</button>
                <button id="processBtn" class="btn secondary">${t('Proses','Process')}</button>
              </div>

              <div class="footer small">
                ${t('Foto akan dipadam secara automatik selepas 24 jam.','Photos are auto-deleted after 24 hours.')}
              </div>
            </div>

            <div style="flex:1;min-width:260px;">
              <div class="card">
                <div class="small">${t('Pratonton Foto','Photo Preview')}</div>
                <div class="preview" id="previewArea">
                  ${state.capturedDataUrl ? `<img src="${state.capturedDataUrl}" />` : '<div class="small">Tiada gambar</div>'}
                </div>

                <div style="margin-top:12px;">
                  <button id="payBtn" class="btn">${t('Bayar & Muat Turun (DuitNow)','Pay & Download (DuitNow)')}</button>
                </div>

                <div id="paymentSection" style="display:none;">
                  <div class="payment">
                    <div class="qr" id="qrBox">
                      QR DuitNow Placeholder
                    </div>
                    <div>
                      <div class="small">Scan QR dengan app perbankan / e-wallet anda (DuitNow).</div>
                      <div class="small">Selepas pembayaran, klik "Selesai" untuk muat turun.</div>
                      <button id="paidBtn" class="btn" style="margin-top:8px;">${t('Selesai (Saya Dah Bayar)','Done (I Paid)')}</button>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </div>

          <div style="margin-top:12px;" class="small">
            <a href="#privacy">Polisi Privasi & Terma</a>
          </div>

        </div>

        <div id="privacy" style="margin-top:12px;" class="card">
          <h3>Polisi Privasi</h3>
          <p class="small">Kami tidak menyimpan gambar lebih lama dari 24 jam. Foto hanya diproses untuk tujuan menghasilkan gambar passport. Dengan menggunakan perkhidmatan ini, anda bersetuju kepada terma kami.</p>
        </div>

      </div>
    `;
    const node = el(html);
    bindEvents(node);
    return node.outerHTML;
  }

  function bindEvents(containerNode){
    // lang toggle
    setTimeout(()=>{
      document.getElementById('langBtn').onclick = ()=>{
        lang = (lang==='ms') ? 'en' : 'ms';
        // re-render
        document.getElementById('root').innerHTML = App();
      };
      document.getElementById('startBtn').onclick = startCamera;
      document.getElementById('captureBtn').onclick = capturePhoto;
      document.getElementById('processBtn').onclick = processPhoto;
      document.getElementById('payBtn').onclick = showPayment;
      document.getElementById('paidBtn').onclick = markPaidAndDownload;
    }, 50);
  }

  async function startCamera(){
    try{
      const v = document.getElementById('video');
      const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}, audio:false});
      v.srcObject = stream;
      state.stream = stream;
      // attempt to load face-api models
      loadFaceModels();
    }catch(e){
      alert('Gagal akses kamera: ' + e.message);
    }
  }

  async function loadFaceModels(){
    if(!window.faceapi && !window.faceapi.nets){
      // vladmandic face-api exposes as faceapi; models are large — attempt to load from CDN
      try{
        // load lightweight model from CDN location - using TinyFaceDetector
        const base = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
        await faceapi.nets.tinyFaceDetector.loadFromUri(base);
        await faceapi.nets.faceLandmark68TinyNet.loadFromUri(base);
        console.log('face models loaded');
      }catch(e){
        console.warn('Gagal load face-api models:', e);
      }
    }
  }

  async function capturePhoto(){
    const v = document.getElementById('video');
    if(!v.srcObject){
      alert('Sila mula kamera dahulu.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth || 640;
    canvas.height = v.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(v,0,0,canvas.width,canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    state.capturedDataUrl = dataUrl;
    // show preview
    const preview = document.getElementById('previewArea');
    preview.innerHTML = `<img src="${dataUrl}" />`;
    // run detection
    detectFaceFromCanvas(canvas);
  }

  async function detectFaceFromCanvas(canvas){
    const img = await faceapi.fetchImage(canvas.toDataURL());
    const options = new faceapi.TinyFaceDetectorOptions({inputSize:224, scoreThreshold:0.5});
    try{
      const results = await faceapi.detectSingleFace(img, options).withFaceLandmarks(true);
      if(results && results.detection){
        const box = results.detection.box;
        state.detectedBox = box;
        console.log('Detected box', box);
        // Draw guide overlay (for demo only)
        const guide = document.getElementById('guideBox');
        guide.style.borderColor = 'rgba(3,102,214,0.9)';
      } else {
        alert('Tiada muka dikesan. Sila cuba lagi dan pastikan muka jelas.');
      }
    }catch(e){
      console.warn('Detect error', e);
    }
  }

  async function processPhoto(){
    if(!state.capturedDataUrl){
      alert('Sila ambil gambar terlebih dahulu.');
      return;
    }
    // For demo: create square crop centered on detected box or center of image
    const img = new Image();
    img.src = state.capturedDataUrl;
    img.onload = ()=>{
      const cw = img.width, ch = img.height;
      let cx = cw/2, cy = ch/2, size = Math.min(cw,ch)*0.6;
      if(state.detectedBox){
        cx = state.detectedBox.x + state.detectedBox.width/2;
        cy = state.detectedBox.y + state.detectedBox.height/2;
        size = Math.max(state.detectedBox.width, state.detectedBox.height)*1.6;
      }
      const sx = Math.max(0, cx - size/2), sy = Math.max(0, cy - size/2);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(413); // approx 35x45 mm at 300dpi ~ 413x531, but keep smaller for web
      canvas.height = Math.round(531);
      const ctx = canvas.getContext('2d');
      // fill white background
      ctx.fillStyle = '#fff';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      // draw cropped face scaled to canvas
      ctx.drawImage(img, sx, sy, size, size, 0, 0, canvas.width, canvas.height);
      const out = canvas.toDataURL('image/jpeg', 0.95);
      state.capturedDataUrl = out;
      const preview = document.getElementById('previewArea');
      preview.innerHTML = `<img src="${out}" />`;
      alert('Proses selesai. Sila bayar untuk muat turun.');
    };
  }

  function showPayment(){
    if(!state.capturedDataUrl){
      alert('Sila ambil gambar dahulu.');
      return;
    }
    document.getElementById('paymentSection').style.display = 'block';
    // generate a dummy DuitNow QR image using a static placeholder (in production replace with merchant QR)
    const qrBox = document.getElementById('qrBox');
    qrBox.innerHTML = '';
    const img = document.createElement('img');
    // Using Google Chart API for QR encode of a sample DuitNow payload URL (this will load externally)
    const sample = encodeURIComponent('duitnow://merchant/sample-merchant-id');
    img.src = 'https://chart.googleapis.com/chart?cht=qr&chs=200x200&chl=' + sample;
    img.style.width = '160px';
    img.style.height = '160px';
    qrBox.appendChild(img);
  }

  function markPaidAndDownload(){
    state.paid = true;
    // create a link to download image
    const a = document.createElement('a');
    a.href = state.capturedDataUrl;
    a.download = 'passport-photo.jpg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    alert('Terima kasih! Foto akan dimuat turun. Pastikan semak spesifikasi rasmi sebelum guna untuk permohonan passport.');
  }

  // return HTML for root
  return render();
}
