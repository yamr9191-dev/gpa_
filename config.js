// إعدادات جامعة العلمين الدولية (AIU) - قابل للتعديل بسهولة
window.APP_CONFIG = {
  universityName: 'جامعة العلمين الدولية (AIU)',
  defaultTotalDegreeCredits: 132,
  defaultProfileKey: 'default',
  gradeScale: [
    { code: 'A+', points: 4.0, minPct: 97, countsInGpa: true, isPass: true },
    { code: 'A',  points: 4.0, minPct: 93, countsInGpa: true, isPass: true },
    { code: 'A-', points: 3.7, minPct: 89, countsInGpa: true, isPass: true },
    { code: 'B+', points: 3.3, minPct: 84, countsInGpa: true, isPass: true },
    { code: 'B',  points: 3.0, minPct: 80, countsInGpa: true, isPass: true },
    { code: 'B-', points: 2.7, minPct: 76, countsInGpa: true, isPass: true },
    { code: 'C+', points: 2.3, minPct: 73, countsInGpa: true, isPass: true },
    { code: 'C',  points: 2.0, minPct: 70, countsInGpa: true, isPass: true },
    { code: 'C-', points: 1.7, minPct: 67, countsInGpa: true, isPass: true },
    { code: 'D+', points: 1.3, minPct: 64, countsInGpa: true, isPass: true },
    { code: 'D',  points: 1.0, minPct: 60, countsInGpa: true, isPass: true },
    { code: 'F',  points: 0.0, minPct: 0,  countsInGpa: true, isPass: false },
    { code: 'S',  points: null, minPct: null, countsInGpa: false, isPass: true,  labelAr: 'مستوفي' },
    { code: 'U',  points: null, minPct: null, countsInGpa: false, isPass: false, labelAr: 'غير مستوفي' },
    { code: 'I',  points: null, minPct: null, countsInGpa: false, isPass: false, labelAr: 'غير مكتمل' },
    { code: 'IP', points: null, minPct: null, countsInGpa: false, isPass: false, labelAr: 'مستمر' },
    { code: 'T',  points: null, minPct: null, countsInGpa: false, isPass: true,  labelAr: 'محول' }
  ],
  retakePolicy: 'replace',
  standingRules: [
    { minGpa: 3.60, label: 'مرتبة الشرف / ممتاز', tone: 'excellent' },
    { minGpa: 3.00, label: 'جيد جداً', tone: 'good' },
    { minGpa: 2.00, label: 'منتظم (Good Standing)', tone: 'good' },
    { minGpa: 0.00, label: 'تحت الإنذار الأكاديمي', tone: 'warning' }
  ]
};
