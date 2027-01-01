// محرك حساب GPA و CGPA والتحسينات (أول 3 أرقام عشرية)
(function (global) {
  const SCALE = (global.APP_CONFIG && global.APP_CONFIG.gradeScale) || [];
  const GRADE_MAP = Object.fromEntries(SCALE.map((g) => [g.code, g]));

  function truncate3(val) {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.trunc(val * 1000 + 1e-9) / 1000;
  }

  function format3(val) {
    return truncate3(val).toFixed(3);
  }

  function normalizeCode(name) {
    return String(name || '')
      .trim().toLowerCase().replace(/\s+/g, ' ')
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  }

  function getGradeInfo(code) {
    return GRADE_MAP[code] || GRADE_MAP['F'];
  }

  function getAcademicStanding(cgpa, completedCredits) {
    if (!completedCredits || completedCredits === 0) return { label: 'بداية الدراسة', tone: 'neutral' };
    const rules = (global.APP_CONFIG && global.APP_CONFIG.standingRules) || [];
    for (const r of rules) {
      if (cgpa >= r.minGpa) return { label: r.label, tone: r.tone };
    }
    return { label: 'تحت الإنذار الأكاديمي', tone: 'warning' };
  }

  function effectiveRetakeGrade(oldCode, newCode, policy) {
    const oldG = getGradeInfo(oldCode);
    const newG = getGradeInfo(newCode);
    if (!oldG.countsInGpa) return { points: newG.points ?? 0, countsInGpa: newG.countsInGpa, isPass: newG.isPass };
    if (!newG.countsInGpa) return { points: oldG.points ?? 0, countsInGpa: true, isPass: oldG.isPass };
    const mode = policy || 'replace';
    if (mode === 'best') return { points: Math.max(oldG.points, newG.points), countsInGpa: true, isPass: oldG.isPass || newG.isPass };
    if (mode === 'average') return { points: (oldG.points + newG.points) / 2, countsInGpa: true, isPass: newG.isPass };
    return { points: newG.points, countsInGpa: true, isPass: newG.isPass };
  }

  function calculateAll(semesters, options = {}) {
    const policy = options.retakePolicy || 'replace';
    const totalDegreeCredits = Number(options.totalDegreeCredits) || 132;
    const seenCourses = new Map();
    let cumPoints = 0, cumCredits = 0, passedCredits = 0, totalAttemptedCredits = 0, retakesCount = 0;

    const semesterResults = (semesters || []).map((sem, tIdx) => {
      const courses = sem.courses || [];
      let semPoints = 0, semCredits = 0, semPassed = 0;

      const courseDetails = courses.map((c, cIdx) => {
        const credits = Math.max(0, Number(c.credits) || 0);
        const info = getGradeInfo(c.grade);
        const key = (c.code && c.code.trim()) ? 'CODE:' + c.code.trim().toUpperCase() : 'NAME:' + normalizeCode(c.name);
        const isRetake = Boolean(c.isRetake) || (Boolean(c.oldGrade) && seenCourses.has(key));
        let oldGrade = c.oldGrade || '';

        if (info.countsInGpa) { semPoints += info.points * credits; semCredits += credits; }
        if (info.isPass && credits > 0) semPassed += credits;
        totalAttemptedCredits += credits;

        if (isRetake) {
          retakesCount += 1;
          const prev = seenCourses.get(key);
          oldGrade = oldGrade || (prev ? prev.grade : c.grade);
          if (prev) {
            const prevInfo = getGradeInfo(prev.grade);
            if (prevInfo.countsInGpa) { cumPoints -= prevInfo.points * prev.credits; cumCredits -= prev.credits; }
            if (prevInfo.isPass) passedCredits -= prev.credits;
          }
          const eff = effectiveRetakeGrade(oldGrade, c.grade, policy);
          if (eff.countsInGpa) { cumPoints += eff.points * credits; cumCredits += credits; }
          if (eff.isPass) passedCredits += credits;
          seenCourses.set(key, { termIdx: tIdx, courseIdx: cIdx, credits, grade: c.grade });
        } else {
          if (info.countsInGpa) { cumPoints += info.points * credits; cumCredits += credits; }
          if (info.isPass) passedCredits += credits;
          if (key && key !== 'NAME:') seenCourses.set(key, { termIdx: tIdx, courseIdx: cIdx, credits, grade: c.grade });
        }

        return { ...c, credits, isRetake, oldGrade, countsInGpa: info.countsInGpa };
      });

      const semGpa = semCredits > 0 ? truncate3(semPoints / semCredits) : 0;
      const cumGpa = cumCredits > 0 ? truncate3(cumPoints / cumCredits) : 0;
      return { id: sem.id, name: sem.name || `الترم ${tIdx + 1}`, courses: courseDetails, semCredits, semPassed, semGpa, cumGpa, cumCredits: Math.max(0, cumCredits) };
    });

    const finalCgpa = cumCredits > 0 ? truncate3(cumPoints / cumCredits) : 0;
    const progressPct = Math.min(100, Math.max(0, Math.round((Math.max(0, passedCredits) / totalDegreeCredits) * 100)));
    return {
      semesters: semesterResults, cgpa: finalCgpa, cgpaFormatted: format3(finalCgpa),
      totalCredits: Math.max(0, cumCredits), passedCredits: Math.max(0, passedCredits),
      totalAttemptedCredits, totalDegreeCredits, progressPct, retakesCount,
      standing: getAcademicStanding(finalCgpa, cumCredits)
    };
  }

  function simulateRetake(currentSemesters, options, targetCourseId, newGradeCode) {
    const cloned = JSON.parse(JSON.stringify(currentSemesters || []));
    for (const sem of cloned) {
      for (const c of (sem.courses || [])) {
        if (c.id === targetCourseId) {
          if (!c.isRetake) { c.oldGrade = c.grade; c.isRetake = true; }
          c.grade = newGradeCode;
        }
      }
    }
    return calculateAll(cloned, options);
  }

  global.GPACalc = { truncate3, format3, getGradeInfo, getAcademicStanding, calculateAll, simulateRetake };
})(window);
