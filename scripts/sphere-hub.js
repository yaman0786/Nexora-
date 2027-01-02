/* ==========================================================================
   Nexora — Ana Ekran Yapay Zekâ Küresi (Otomatik Belge Tanımlama Merkezi)
   Bilgi, belge, 11M kütüphane ve 7 ajanı tek kürede birleştirir.
   ========================================================================== */

import { detectDocumentType, extractTextFromFile, maskSensitiveData } from './agent-engine.js';

const orbEl = document.getElementById('nexora-orb');
const fileInput = document.getElementById('orb-file-input');
const textInput = document.getElementById('orb-quick-input');
const detectBox = document.getElementById('orb-detect-box');
const launchBtn = document.getElementById('orb-launch-btn');

let currentDoc = { title: '', text: '' };

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderDetection() {
  if (!detectBox) return;
  const raw = (currentDoc.text || '').trim();
  if (raw.length < 15) {
    detectBox.innerHTML =
      '<p class="revision-text" style="margin:0;">Belgeyi küreye bırakın veya kısa bir metin yapıştırın; sistem belge türünü ve üretmesi gereken raporları <strong>otomatik</strong> belirlesin.</p>';
    return;
  }

  const detected = detectDocumentType(raw, currentDoc.title);
  const pii = maskSensitiveData(raw);

  detectBox.innerHTML = `
    <div class="revision-head" style="margin-bottom:0.35rem;">
      <span class="revision-title">Algılanan Belge: ${escapeHtml(detected.label)}</span>
      <span class="risk-tag risk-tag--safe">%${detected.confidence} uyum</span>
    </div>
    <p class="revision-meta" style="margin:0 0 0.45rem;">Öncelikli Ajanlar: ${escapeHtml(detected.priorityAgents.join(' · '))}</p>
    <p class="revision-text" style="margin:0 0 0.4rem;"><strong>Otomatik üretilecek çıktılar:</strong> ${escapeHtml(detected.outputs.join(' · '))}</p>
    ${pii.totalMasked > 0 ? `<p class="revision-text" style="margin:0;color:var(--brand-pine);"><strong>KVKK Uyarısı:</strong> ${pii.totalMasked} kişisel veri kalıbı tespit edildi (stüdyoda tek tıkla maskeleyebilirsiniz).</p>` : ''}
  `;
}

async function handleFile(file) {
  if (!file) return;
  try {
    const res = await extractTextFromFile(file);
    currentDoc = { title: file.name.replace(/\.[^.]+$/, ''), text: res.text };
    if (textInput) textInput.value = res.text;
    renderDetection();
  } catch (err) {
    if (detectBox) {
      detectBox.innerHTML = `<p class="file-status is-error" style="margin:0;">${escapeHtml(err.message)}</p>`;
    }
  }
}

if (orbEl) {
  ['dragenter', 'dragover'].forEach((evt) => {
    orbEl.addEventListener(evt, (e) => {
      e.preventDefault();
      orbEl.classList.add('is-dragover');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    orbEl.addEventListener(evt, (e) => {
      e.preventDefault();
      orbEl.classList.remove('is-dragover');
    });
  });
  orbEl.addEventListener('drop', (e) => handleFile(e.dataTransfer?.files?.[0]));
}

if (fileInput) {
  fileInput.addEventListener('change', (e) => handleFile(e.target.files?.[0]));
}

if (textInput) {
  textInput.addEventListener('input', () => {
    currentDoc = { title: currentDoc.title || 'Küre Üzerinden Yüklenen Belge', text: textInput.value };
    renderDetection();
  });
}

if (launchBtn) {
  launchBtn.addEventListener('click', () => {
    if ((currentDoc.text || '').trim().length >= 20) {
      try {
        window.sessionStorage.setItem(
          'nexora_handoff_doc',
          JSON.stringify({
            title: currentDoc.title || 'Yüklenen Hukuki Belge',
            text: currentDoc.text.trim(),
            autoRun: true
          })
        );
      } catch {
        // sessionStorage kapalıysa normal yönlendirme yap
      }
    }
    window.location.href = './ajanlar.html';
  });
}
