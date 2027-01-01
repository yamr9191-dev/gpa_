(function () {
  const cfg = window.APP_CONFIG, calc = window.GPACalc, store = window.GPAStorage;
  let state = store.loadAll(), activeTab = 'home';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200); }
  function profile() { return store.getActiveProfile(state); }
  function calcRes() { const p = profile(); return calc.calculateAll(p.semesters, { retakePolicy: p.retakePolicy, totalDegreeCredits: p.totalDegreeCredits }); }
  function persist(msg) { store.saveAll(state); render(); if (msg) toast(msg); }

  function renderHero(res) {
    $('heroCgpa').textContent = res.cgpaFormatted;
    $('heroTotalCredits').textContent = res.totalCredits;
    $('heroPassedCredits').textContent = res.passedCredits;
    $('heroProgressText').textContent = res.progressPct + '%';
    $('heroProgressBar').style.width = res.progressPct + '%';
    const pill = $('heroStatus'); pill.textContent = res.standing.label; pill.className = 'status-pill ' + (res.standing.tone || '');
  }

  function renderHome(res) {
    let html = `<button class="btn-primary" id="btnAddSem">+ إضافة ترم جديد</button>
      <div class="section-head"><h2 class="section-title">سجل الفصول الدراسية</h2><span class="section-sub">${res.semesters.length} ترم • ${res.retakesCount} تحسين</span></div>`;
    res.semesters.forEach((sem, i) => {
      const chips = sem.courses.map((c) => `<div class="grade-chip ${c.isRetake ? 'retake' : ''}"><strong>${esc(c.grade)}</strong><span>${c.credits}h</span></div>`).join('');
      const rows = sem.courses.map((c) => `
        <div class="course-row">
          <div>
            <div class="course-title">${esc(c.name || c.code || 'مادة')} ${c.isRetake ? `<span class="retake-tag">تحسين: ${esc(c.oldGrade || '-')} ← ${esc(c.grade)}</span>` : ''}</div>
            <div class="course-sub">${esc(c.code || '')}${c.code ? ' • ' : ''}${c.credits} ساعات • ${c.countsInGpa ? 'ضمن المعدل' : 'خارج المعدل'}</div>
          </div>
          <div class="course-actions">
            <span class="badge-grade">${esc(c.grade)}</span>
            <button class="btn-secondary" data-edit="${sem.id}::${c.id}">تعديل</button>
            <button class="btn-danger" data-del="${sem.id}::${c.id}">×</button>
          </div>
        </div>`).join('');
      html += `<div class="sem-card">
        <div class="sem-top">
          <div><h3 class="sem-name">${esc(sem.name)} ${i === res.semesters.length - 1 ? '<span class="muted">(الحالي)</span>' : ''}</h3>
          <div class="sem-meta">${sem.semCredits} ساعة • GPA الترم: <strong>${calc.format3(sem.semGpa)}</strong></div></div>
          <div class="sem-cgpa-box"><small>التراكمي</small><strong>${calc.format3(sem.cumGpa)}</strong></div>
        </div>
        ${chips ? `<div class="chips-row">${chips}</div>` : ''}
        <div class="courses-list">${rows || '<div class="muted">لا توجد مواد.</div>'}</div>
        <div class="grid-2">
          <button class="btn-secondary" data-add="${sem.id}">+ إضافة مادة</button>
          <button class="btn-secondary" data-sem="${sem.id}">تسمية / حذف الترم</button>
        </div>
      </div>`;
    });
    $('viewContainer').innerHTML = html;
    $('btnAddSem').onclick = () => openModal(`<h3 class="section-title">إضافة ترم</h3><div class="field"><label>اسم الترم</label><input class="input" id="mName" value="الترم ${profile().semesters.length + 1}"></div><div class="grid-2"><button class="btn-primary" id="mOk">إضافة</button><button class="btn-secondary" id="mNo">إلغاء</button></div>`, () => {
      profile().semesters.push({ id: 'sem_' + Date.now(), name: $('mName').value.trim() || 'ترم', courses: [] });
      persist('تم إضافة الترم');
    });
    document.querySelectorAll('[data-add]').forEach((b) => b.onclick = () => openCourseModal(b.dataset.add, null));
    document.querySelectorAll('[data-edit]').forEach((b) => { const [s, c] = b.dataset.edit.split('::'); b.onclick = () => openCourseModal(s, c); });
    document.querySelectorAll('[data-del]').forEach((b) => { const [s, c] = b.dataset.del.split('::'); b.onclick = () => { const sem = profile().semesters.find((x) => x.id === s); sem.courses = sem.courses.filter((x) => x.id !== c); persist('تم حذف المادة'); }; });
    document.querySelectorAll('[data-sem]').forEach((b) => {
      const sem = profile().semesters.find((x) => x.id === b.dataset.sem);
      openModal(`<h3 class="section-title">إدارة الترم</h3><div class="field"><label>الاسم</label><input class="input" id="mSem" value="${esc(sem.name)}"></div><div class="grid-2"><button class="btn-primary" id="mOk">حفظ</button><button class="btn-danger" id="mDel">حذف</button></div>`, () => { sem.name = $('mSem').value.trim() || sem.name; persist('تم التحديث'); });
      $('mDel').onclick = () => { profile().semesters = profile().semesters.filter((x) => x.id !== sem.id); closeModal(); persist('تم حذف الترم'); };
    });
  }

  function renderSim(res) {
    const courses = res.semesters.flatMap((s) => s.courses.map((c) => ({ ...c, semName: s.name })));
    const gOpts = cfg.gradeScale.filter((g) => g.countsInGpa).map((g) => `<option value="${g.code}">${g.code} (${g.points.toFixed(1)})</option>`).join('');
    $('viewContainer').innerHTML = `<div class="card">
      <h2 class="section-title">محاكي تحسين مادة</h2>
      <div class="field"><label>المادة</label><select class="select" id="simC">${courses.map((c) => `<option value="${c.id}">${esc(c.name)} — ${esc(c.semName)} (${c.grade})</option>`).join('')}</select></div>
      <div class="field"><label>التقدير الجديد</label><select class="select" id="simG">${gOpts}</select></div>
      <button class="btn-primary" id="simBtn">احسب التأثير</button>
      <div id="simOut" class="muted">التراكمي الحالي: <strong>${res.cgpaFormatted}</strong></div>
    </div>`;
    $('simBtn').onclick = () => {
      const p = profile();
      const sim = calc.simulateRetake(p.semesters, { retakePolicy: p.retakePolicy, totalDegreeCredits: p.totalDegreeCredits }, $('simC').value, $('simG').value);
      const diff = calc.truncate3(sim.cgpa - res.cgpa);
      $('simOut').innerHTML = `التراكمي الجديد: <strong style="color:var(--accent)">${sim.cgpaFormatted}</strong> (${diff >= 0 ? '+' : ''}${diff.toFixed(3)})`;
    };
  }

  function renderScale() {
    $('viewContainer').innerHTML = `<div class="card"><h2 class="section-title">لائحة ${esc(cfg.universityName)}</h2><div class="courses-list">${
      cfg.gradeScale.map((g) => `<div class="course-row"><div><div class="course-title">${g.code} ${g.labelAr ? '— ' + g.labelAr : ''}</div><div class="course-sub">${g.minPct !== null ? 'من ' + g.minPct + '%' : 'خارج المعدل'}</div></div><span class="badge-grade">${g.points !== null ? g.points.toFixed(1) : '—'}</span></div>`).join('')
    }</div></div>`;
  }

  function renderProfile() {
    const p = profile();
    $('viewContainer').innerHTML = `<div class="card">
      <h2 class="section-title">الملف والنسخ الاحتياطي</h2>
      <div class="field"><label>اسم الطالب</label><input class="input" id="pName" value="${esc(p.studentName)}"></div>
      <div class="grid-2">
        <div class="field"><label>ساعات التخرج</label><input class="input" type="number" id="pCredits" value="${p.totalDegreeCredits || 132}"></div>
        <div class="field"><label>سياسة التحسين</label><select class="select" id="pPolicy"><option value="replace" ${p.retakePolicy==='replace'?'selected':''}>استبدال</option><option value="average" ${p.retakePolicy==='average'?'selected':''}>متوسط</option><option value="best" ${p.retakePolicy==='best'?'selected':''}>الأعلى</option></select></div>
      </div>
      <button class="btn-primary" id="pSave">حفظ</button>
      <div class="grid-2"><button class="btn-secondary" id="pExport">تصدير JSON</button><button class="btn-danger" id="pReset">إعادة ضبط</button></div>
      <textarea id="pImport" rows="3" placeholder="الصق JSON للاستيراد"></textarea>
      <button class="btn-secondary" id="pImportBtn">استيراد JSON</button>
    </div>`;
    $('pSave').onclick = () => { p.studentName = $('pName').value.trim() || 'طالب AIU'; p.totalDegreeCredits = Math.max(1, Number($('pCredits').value) || 132); p.retakePolicy = $('pPolicy').value; persist('تم الحفظ'); };
    $('pExport').onclick = () => { const b = new Blob([store.exportJSON(state)], { type: 'application/json' }); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = 'aiu-gpa-backup.json'; a.click(); URL.revokeObjectURL(u); };
    $('pImportBtn').onclick = () => { try { state = store.importJSON($('pImport').value); render(); toast('تم الاستيراد'); } catch (e) { toast(e.message); } };
    $('pReset').onclick = () => { if (confirm('مسح الكل؟')) { state = store.resetAll(); render(); toast('تم المسح'); } };
  }

  function openCourseModal(semId, courseId) {
    const sem = profile().semesters.find((s) => s.id === semId);
    const ex = courseId ? sem.courses.find((c) => c.id === courseId) : null;
    const opts = (arr, sel) => arr.map((g) => `<option value="${g.code}" ${sel === g.code ? 'selected' : ''}>${g.code}</option>`).join('');
    openModal(`
      <h3 class="section-title">${ex ? 'تعديل مادة' : 'إضافة مادة'}</h3>
      <div class="grid-2">
        <div class="field"><label>كود المادة</label><input class="input" id="cCode" value="${esc(ex ? ex.code : '')}"></div>
        <div class="field"><label>الساعات</label><input class="input" type="number" id="cCr" value="${ex ? ex.credits : 3}"></div>
      </div>
      <div class="field"><label>اسم المادة</label><input class="input" id="cName" value="${esc(ex ? ex.name : '')}"></div>
      <div class="field"><label>التقدير الحالي / الجديد</label><select class="select" id="cGr">${opts(cfg.gradeScale, ex ? ex.grade : 'A')}</select></div>
      <label class="row-check"><input type="checkbox" id="cRet" ${ex && ex.isRetake ? 'checked' : ''}><span>تحسين / إعادة مادة</span></label>
      <div class="field" id="cOldWrap" style="${ex && ex.isRetake ? '' : 'display:none'}"><label>التقدير القديم</label><select class="select" id="cOld">${opts(cfg.gradeScale.filter((g) => g.countsInGpa), ex ? ex.oldGrade : 'D')}</select></div>
      <div class="grid-2"><button class="btn-primary" id="mOk">حفظ</button><button class="btn-secondary" id="mNo">إلغاء</button></div>
    `, () => {
      const isRetake = $('cRet').checked;
      const item = { id: ex ? ex.id : 'c_' + Date.now(), code: $('cCode').value.trim().toUpperCase(), name: $('cName').value.trim() || 'مادة', credits: Math.max(0, Number($('cCr').value) || 0), grade: $('cGr').value, isRetake, oldGrade: isRetake ? $('cOld').value : '' };
      if (ex) sem.courses[sem.courses.findIndex((x) => x.id === courseId)] = item; else sem.courses.push(item);
      persist('تم حفظ المادة');
    });
    $('cRet').onchange = (e) => { $('cOldWrap').style.display = e.target.checked ? 'flex' : 'none'; };
  }

  function openModal(html, onOk) {
    $('modalSheet').innerHTML = html; $('modalBackdrop').classList.add('open');
    if ($('mNo')) $('mNo').onclick = closeModal;
    if ($('mOk')) $('mOk').onclick = () => { closeModal(); onOk(); };
  }
  function closeModal() { $('modalBackdrop').classList.remove('open'); }

  function render() {
    const res = calcRes(); renderHero(res);
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === activeTab));
    if (activeTab === 'home') renderHome(res);
    else if (activeTab === 'simulator') renderSim(res);
    else if (activeTab === 'scale') renderScale();
    else renderProfile();
  }

  document.querySelectorAll('.nav-btn').forEach((b) => b.onclick = () => { activeTab = b.dataset.tab; render(); });
  $('modalBackdrop').onclick = (e) => { if (e.target === $('modalBackdrop')) closeModal(); };
  $('btnQuickExport').onclick = () => { const b = new Blob([store.exportJSON(state)], { type: 'application/json' }); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = 'aiu-gpa-backup.json'; a.click(); URL.revokeObjectURL(u); toast('تم التصدير'); };
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  render();
})();
