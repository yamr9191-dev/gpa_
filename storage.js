(function (global) {
  const STORAGE_KEY = 'aiu_gpa_tracker_v1';
  function createDefaultData() {
    const cfg = global.APP_CONFIG || {};
    return {
      version: 1, activeProfile: 'default',
      profiles: {
        default: {
          studentName: 'طالب AIU', major: 'إدارة الأعمال والمحاسبة',
          totalDegreeCredits: cfg.defaultTotalDegreeCredits || 132,
          retakePolicy: cfg.retakePolicy || 'replace',
          semesters: [{
            id: 'sem_' + Date.now(), name: 'الترم الأول',
            courses: [
              { id: 'c_1', code: 'ACC101', name: 'مبادئ المحاسبة', credits: 3, grade: 'A', isRetake: false, oldGrade: '' },
              { id: 'c_2', code: 'ECO101', name: 'مبادئ الاقتصاد', credits: 3, grade: 'B+', isRetake: false, oldGrade: '' },
              { id: 'c_3', code: 'BUS101', name: 'مقدمة إدارة الأعمال', credits: 3, grade: 'A-', isRetake: false, oldGrade: '' }
            ]
          }]
        }
      }
    };
  }
  function loadAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { const d = createDefaultData(); saveAll(d); return d; }
      const p = JSON.parse(raw);
      if (!p.profiles || !p.activeProfile || !p.profiles[p.activeProfile]) return createDefaultData();
      return p;
    } catch (_) { return createDefaultData(); }
  }
  function saveAll(d) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); return true; } catch (_) { return false; } }
  function getActiveProfile(d) { return d.profiles[d.activeProfile]; }
  function exportJSON(d) { return JSON.stringify(d, null, 2); }
  function importJSON(txt) {
    const p = JSON.parse(txt);
    if (!p || !p.profiles) throw new Error('صيغة ملف غير صحيحة');
    const keys = Object.keys(p.profiles);
    if (!keys.length) throw new Error('لا توجد ملفات');
    const norm = { version: 1, activeProfile: p.profiles[p.activeProfile] ? p.activeProfile : keys[0], profiles: p.profiles };
    saveAll(norm); return norm;
  }
  function resetAll() { const d = createDefaultData(); saveAll(d); return d; }
  global.GPAStorage = { STORAGE_KEY, loadAll, saveAll, getActiveProfile, exportJSON, importJSON, resetAll };
})(window);
