/* ===========================
   PASSPORT PHOTOGRAPH EDITOR & CROPPER (35mm × 45mm / 280×360 px JPEG)
   Savannah Valley University — Admissions & Official Student Identity
   Features: drag-to-position, zoom, X/Y fine adjust, brightness, rotate 90°,
   Auto-Fit Passport framing, head/shoulders guide overlay (never baked in).
   =========================== */

const PREVIEW_W = 210;
const PREVIEW_H = 270;
const EXPORT_W = 280;
const EXPORT_H = 360;

export function createPassportPhotoEditor(mountEl, { onChange = () => {}, initialDataUrl = '', required = true } = {}) {
    if (!mountEl) {
        return { getDataUrl: () => '', clear: () => {} };
    }

    const state = {
        img: null,
        dataUrl: initialDataUrl || '',
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        brightness: 100,
        rotation: 0,
        dragging: false,
        dragStartX: 0,
        dragStartY: 0,
        dragOriginX: 0,
        dragOriginY: 0,
        showGuide: true
    };

    const fileId = `passportFile_${Math.random().toString(36).slice(2, 8)}`;

    mountEl.innerHTML = `
        <div class="pp-editor" style="border:1.5px solid #cbd5e1;border-radius:12px;padding:0.95rem;background:#f8fafc;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;flex-wrap:wrap;margin-bottom:0.7rem;">
                <div>
                    <div style="font-size:0.84rem;font-weight:800;color:#0f1b3d;">Passport-Size Photograph ${required ? '<span style="color:#dc2626;">*</span>' : ''}</div>
                    <div style="font-size:0.73rem;color:#475569;margin-top:2px;">Standard 35mm &times; 45mm (280&times;360 px JPEG) &middot; White/plain background &middot; Embedded on your Admission Letter, Official Transcript &amp; Student ID.</div>
                </div>
                <label for="${fileId}" style="display:inline-flex;align-items:center;gap:6px;background:#1e3a8a;color:#fff;padding:0.48rem 0.85rem;border-radius:8px;font-size:0.78rem;font-weight:700;cursor:pointer;white-space:nowrap;">
                    <span id="ppUploadLabel">${state.dataUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                </label>
                <input id="${fileId}" type="file" accept="image/jpeg,image/png,image/webp" style="display:none;">
            </div>

            <div style="display:flex;gap:1rem;align-items:flex-start;flex-wrap:wrap;">
                <!-- Preview Canvas -->
                <div style="position:relative;width:${PREVIEW_W}px;height:${PREVIEW_H}px;flex-shrink:0;border-radius:8px;overflow:hidden;border:2px solid #0f1b3d;box-shadow:0 6px 18px rgba(15,27,61,0.14);background:#ffffff;">
                    <canvas id="ppCanvas" width="${PREVIEW_W}" height="${PREVIEW_H}" style="display:block;width:100%;height:100%;cursor:grab;touch-action:none;"></canvas>
                    <svg id="ppGuide" viewBox="0 0 210 270" width="${PREVIEW_W}" height="${PREVIEW_H}" style="position:absolute;inset:0;pointer-events:none;opacity:0.85;display:none;">
                        <ellipse cx="105" cy="112" rx="54" ry="70" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"/>
                        <path d="M 24 270 Q 32 198 105 198 Q 178 198 186 270" fill="none" stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="5 4"/>
                        <line x1="105" y1="20" x2="105" y2="250" stroke="rgba(245,158,11,0.45)" stroke-width="1" stroke-dasharray="3 4"/>
                        <text x="105" y="18" text-anchor="middle" fill="#0f1b3d" font-size="8.5" font-weight="800" font-family="Montserrat,sans-serif">ALIGN FACE INSIDE OVAL</text>
                    </svg>
                    <div id="ppEmptyHint" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:1rem;color:#64748b;font-size:0.76rem;pointer-events:none;">
                        <div style="width:68px;height:86px;border:2px dashed #94a3b8;border-radius:8px;margin-bottom:0.65rem;display:flex;align-items:center;justify-content:center;font-weight:800;color:#94a3b8;font-size:0.7rem;">35×45<br>mm</div>
                        <strong>No photo selected</strong>
                        <span>Click “Upload Photo” to pick and adjust your headshot.</span>
                    </div>
                </div>

                <!-- Controls -->
                <div id="ppControls" style="flex:1;min-width:210px;display:none;flex-direction:column;gap:0.6rem;">
                    <div style="font-size:0.73rem;color:#334155;">Drag inside the photo or use the sliders to frame your head and shoulders neatly.</div>

                    <label style="display:flex;flex-direction:column;gap:2px;font-size:0.74rem;font-weight:700;color:#0f1b3d;">
                        <span>Zoom: <strong id="ppZoomVal">100%</strong></span>
                        <input id="ppZoom" type="range" min="1" max="2.5" step="0.02" value="1">
                    </label>

                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
                        <label style="display:flex;flex-direction:column;gap:2px;font-size:0.72rem;font-weight:700;color:#0f1b3d;">
                            <span>Left / Right</span>
                            <input id="ppX" type="range" min="-140" max="140" step="1" value="0">
                        </label>
                        <label style="display:flex;flex-direction:column;gap:2px;font-size:0.72rem;font-weight:700;color:#0f1b3d;">
                            <span>Up / Down</span>
                            <input id="ppY" type="range" min="-140" max="140" step="1" value="0">
                        </label>
                    </div>

                    <label style="display:flex;flex-direction:column;gap:2px;font-size:0.74rem;font-weight:700;color:#0f1b3d;">
                        <span>Brightness: <strong id="ppBrightVal">100%</strong></span>
                        <input id="ppBright" type="range" min="85" max="125" step="1" value="100">
                    </label>

                    <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-top:0.2rem;">
                        <button type="button" id="ppAutoFit" style="background:#0f1b3d;color:#fde68a;border:none;border-radius:7px;padding:0.38rem 0.65rem;font-size:0.72rem;font-weight:700;cursor:pointer;">Auto-Fit Passport</button>
                        <button type="button" id="ppRotate" style="background:#e2e8f0;color:#0f1b3d;border:none;border-radius:7px;padding:0.38rem 0.65rem;font-size:0.72rem;font-weight:700;cursor:pointer;">Rotate 90&deg;</button>
                        <button type="button" id="ppToggleGuide" style="background:#e2e8f0;color:#0f1b3d;border:none;border-radius:7px;padding:0.38rem 0.65rem;font-size:0.72rem;font-weight:700;cursor:pointer;">Hide Guide</button>
                        <button type="button" id="ppClear" style="background:#fee2e2;color:#991b1b;border:none;border-radius:7px;padding:0.38rem 0.65rem;font-size:0.72rem;font-weight:700;cursor:pointer;">Remove</button>
                    </div>

                    <div id="ppStatusBadge" style="font-size:0.72rem;font-weight:700;color:#065f46;background:#ecfdf5;border:1px solid #6ee7b7;border-radius:7px;padding:0.4rem 0.6rem;"></div>
                </div>
            </div>
        </div>
    `;

    const fileInput = mountEl.querySelector(`#${fileId}`);
    const canvas = mountEl.querySelector('#ppCanvas');
    const ctx = canvas.getContext('2d');
    const guideEl = mountEl.querySelector('#ppGuide');
    const emptyHint = mountEl.querySelector('#ppEmptyHint');
    const controlsEl = mountEl.querySelector('#ppControls');
    const uploadLabel = mountEl.querySelector('#ppUploadLabel');
    const zoomInput = mountEl.querySelector('#ppZoom');
    const zoomVal = mountEl.querySelector('#ppZoomVal');
    const xInput = mountEl.querySelector('#ppX');
    const yInput = mountEl.querySelector('#ppY');
    const brightInput = mountEl.querySelector('#ppBright');
    const brightVal = mountEl.querySelector('#ppBrightVal');
    const statusBadge = mountEl.querySelector('#ppStatusBadge');

    const drawToCanvas = (targetCtx, width, height) => {
        targetCtx.save();
        targetCtx.fillStyle = '#FFFFFF';
        targetCtx.fillRect(0, 0, width, height);

        if (state.img) {
            const img = state.img;
            const rotated = Math.abs(state.rotation) % 180 === 90;
            const srcW = rotated ? img.naturalHeight : img.naturalWidth;
            const srcH = rotated ? img.naturalWidth : img.naturalHeight;

            // Cover fit scale
            const coverScale = Math.max(width / srcW, height / srcH);
            const finalScale = coverScale * state.zoom;

            const scaleFactor = width / PREVIEW_W;
            targetCtx.filter = `brightness(${state.brightness}%)`;
            targetCtx.translate(width / 2 + state.offsetX * scaleFactor, height / 2 + state.offsetY * scaleFactor);
            targetCtx.rotate((state.rotation * Math.PI) / 180);
            targetCtx.scale(finalScale, finalScale);
            targetCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        }

        targetCtx.restore();
    };

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = EXPORT_W;
    exportCanvas.height = EXPORT_H;
    const exportCtx = exportCanvas.getContext('2d');

    const renderAndEmit = () => {
        drawToCanvas(ctx, PREVIEW_W, PREVIEW_H);
        const hasImg = Boolean(state.img);
        emptyHint.style.display = hasImg ? 'none' : 'flex';
        guideEl.style.display = hasImg && state.showGuide ? 'block' : 'none';
        controlsEl.style.display = hasImg ? 'flex' : 'none';
        uploadLabel.textContent = hasImg ? 'Replace Photo' : 'Upload Photo';

        if (hasImg) {
            drawToCanvas(exportCtx, EXPORT_W, EXPORT_H);
            state.dataUrl = exportCanvas.toDataURL('image/jpeg', 0.86);
            const kb = Math.max(1, Math.round((state.dataUrl.length * 0.75) / 1024));
            statusBadge.textContent = `✓ Passport Size Ready · 35×45mm (${EXPORT_W}×${EXPORT_H} px JPEG · ~${kb} KB)`;
        } else {
            state.dataUrl = '';
        }

        zoomVal.textContent = `${Math.round(state.zoom * 100)}%`;
        brightVal.textContent = `${state.brightness}%`;
        zoomInput.value = String(state.zoom);
        xInput.value = String(Math.round(state.offsetX));
        yInput.value = String(Math.round(state.offsetY));
        brightInput.value = String(state.brightness);
        onChange(state.dataUrl);
    };

    const autoFit = () => {
        state.zoom = 1.08;
        state.offsetX = 0;
        // Slight upward bias so head sits nicely inside the top oval
        state.offsetY = 8;
        state.brightness = 102;
        renderAndEmit();
    };

    const loadImageFromUrl = (url, runAutoFit = true) => {
        const img = new Image();
        img.onload = () => {
            state.img = img;
            state.rotation = 0;
            if (runAutoFit) autoFit();
            else renderAndEmit();
        };
        img.onerror = () => {
            alert('Could not read that image. Please choose a valid JPG, PNG, or WebP photo.');
        };
        img.src = url;
    };

    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
            alert('Please upload a JPG, PNG, or WebP image.');
            fileInput.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = () => loadImageFromUrl(reader.result, true);
        reader.readAsDataURL(file);
    });

    zoomInput.addEventListener('input', () => { state.zoom = Number(zoomInput.value) || 1; renderAndEmit(); });
    xInput.addEventListener('input', () => { state.offsetX = Number(xInput.value) || 0; renderAndEmit(); });
    yInput.addEventListener('input', () => { state.offsetY = Number(yInput.value) || 0; renderAndEmit(); });
    brightInput.addEventListener('input', () => { state.brightness = Number(brightInput.value) || 100; renderAndEmit(); });

    mountEl.querySelector('#ppAutoFit')?.addEventListener('click', autoFit);
    mountEl.querySelector('#ppRotate')?.addEventListener('click', () => {
        state.rotation = (state.rotation + 90) % 360;
        renderAndEmit();
    });
    mountEl.querySelector('#ppToggleGuide')?.addEventListener('click', (e) => {
        state.showGuide = !state.showGuide;
        e.currentTarget.textContent = state.showGuide ? 'Hide Guide' : 'Show Guide';
        guideEl.style.display = state.img && state.showGuide ? 'block' : 'none';
    });
    mountEl.querySelector('#ppClear')?.addEventListener('click', () => {
        state.img = null;
        state.dataUrl = '';
        fileInput.value = '';
        renderAndEmit();
    });

    // Pointer drag-to-reposition inside preview canvas
    const onPointerDown = (e) => {
        if (!state.img) return;
        state.dragging = true;
        canvas.style.cursor = 'grabbing';
        const pt = e.touches ? e.touches[0] : e;
        state.dragStartX = pt.clientX;
        state.dragStartY = pt.clientY;
        state.dragOriginX = state.offsetX;
        state.dragOriginY = state.offsetY;
    };
    const onPointerMove = (e) => {
        if (!state.dragging) return;
        e.preventDefault();
        const pt = e.touches ? e.touches[0] : e;
        state.offsetX = Math.max(-140, Math.min(140, state.dragOriginX + (pt.clientX - state.dragStartX)));
        state.offsetY = Math.max(-140, Math.min(140, state.dragOriginY + (pt.clientY - state.dragStartY)));
        renderAndEmit();
    };
    const onPointerUp = () => {
        if (!state.dragging) return;
        state.dragging = false;
        canvas.style.cursor = 'grab';
    };

    canvas.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    canvas.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: false });
    window.addEventListener('touchend', onPointerUp);

    if (initialDataUrl) {
        loadImageFromUrl(initialDataUrl, false);
    }

    return {
        getDataUrl: () => state.dataUrl,
        clear: () => {
            state.img = null;
            state.dataUrl = '';
            fileInput.value = '';
            renderAndEmit();
        },
        destroy: () => {
            window.removeEventListener('mousemove', onPointerMove);
            window.removeEventListener('mouseup', onPointerUp);
            window.removeEventListener('touchmove', onPointerMove);
            window.removeEventListener('touchend', onPointerUp);
        }
    };
}
