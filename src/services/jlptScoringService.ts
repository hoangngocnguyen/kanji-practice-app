import { JLPT_LEVEL_SPECS } from '../data/jlptExamTemplates';
import {
  JlptExamPackage,
  JlptMondaiAccuracyResult,
  JlptQuestion,
  JlptScoringResult,
  JlptSectionScoreResult,
  JlptSessionStatResult,
  JlptVerdictStatus,
} from '../types/jlptExam';

/**
 * Official JLPT Weighted Scaled Scoring Approximation
 * - Maps raw weighted accuracy into the level's official scoring sections:
 *   * N5 & N4: 2 sections (120 cutoff >= 38; 60 cutoff >= 19)
 *   * N3, N2 & N1: 3 sections (Language Knowledge [Vocab + Grammar] 60 cutoff >= 19;
 *                  Reading 60 cutoff >= 19; Listening 60 cutoff >= 19)
 * - Evaluates both sectional cutoffs and overall pass score (N5:80, N4:90, N3:95, N2:90, N1:100).
 */
export function evaluateJlptAttempt(
  exam: JlptExamPackage,
  answers: Record<string, number>,
  targetQuestions?: JlptQuestion[]
): JlptScoringResult {
  const spec = JLPT_LEVEL_SPECS[exam.level];
  const questions = targetQuestions && targetQuestions.length > 0 ? targetQuestions : exam.questions;

  let rawCorrect = 0;
  const rawTotal = questions.length;

  for (const q of questions) {
    if (answers[q.id] === q.correctIndex) {
      rawCorrect += 1;
    }
  }

  // Compute sectional scores using official JLPT scoring sections
  const sections: JlptSectionScoreResult[] = spec.scoringSections.map((secSpec) => {
    const secQuestions = questions.filter((q) => secSpec.categories.includes(q.scoringCategory));
    let totalWeight = 0;
    let earnedWeight = 0;
    let secCorrect = 0;

    for (const q of secQuestions) {
      const w = Number(q.weight) > 0 ? Number(q.weight) : 1;
      totalWeight += w;
      if (answers[q.id] === q.correctIndex) {
        earnedWeight += w;
        secCorrect += 1;
      }
    }

    const scaledScore =
      totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * secSpec.maxScore) : 0;

    // Note: if a practice run excludes this section entirely (rawTotal === 0), we keep scaledScore = 0
    const passedCutoff = secQuestions.length > 0 ? scaledScore >= secSpec.cutoffScore : false;

    return {
      id: secSpec.id,
      titleVi: secSpec.titleVi,
      titleJa: secSpec.titleJa,
      scaledScore,
      maxScore: secSpec.maxScore,
      cutoffScore: secSpec.cutoffScore,
      passedCutoff,
      rawCorrect: secCorrect,
      rawTotal: secQuestions.length,
    };
  });

  const totalScaledScore = sections.reduce((sum, s) => sum + s.scaledScore, 0);
  const totalPassScore = exam.passScore || spec.totalPassScore;

  // Determine official verdict
  const failedCutoffSections = sections.filter(
    (s) => s.rawTotal > 0 && !s.passedCutoff
  );
  const hasAnySection = sections.some((s) => s.rawTotal > 0);

  let verdict: JlptVerdictStatus;
  let passed = false;
  let verdictReasonVi = '';

  if (!hasAnySection) {
    verdict = 'failed_by_total';
    passed = false;
    verdictReasonVi = 'Chưa có câu hỏi nào trong phạm vi chấm điểm.';
  } else if (failedCutoffSections.length > 0) {
    verdict = 'failed_by_sectional_cutoff';
    passed = false;
    const names = failedCutoffSections
      .map((s) => `${s.titleVi} (${s.scaledScore}/${s.maxScore}đ < mốc liệt ${s.cutoffScore}đ)`)
      .join(', ');
    verdictReasonVi = `Chưa đạt vì vướng điểm liệt ở: ${names}.`;
  } else if (totalScaledScore < totalPassScore) {
    verdict = 'failed_by_total';
    passed = false;
    verdictReasonVi = `Chưa đạt tổng điểm chuẩn JLPT ${exam.level} (${totalScaledScore}/${totalPassScore}đ cần thiết), dù các phần đều qua điểm liệt.`;
  } else {
    verdict = 'passed';
    passed = true;
    verdictReasonVi = `Đạt chuẩn JLPT ${exam.level} (${totalScaledScore}/180đ · Mọi đầu điểm đều vượt điểm liệt).`;
  }

  // Per-Mondai breakdown
  const mondaiBreakdown: JlptMondaiAccuracyResult[] = exam.mondaiList
    .map((mondai) => {
      const mQuestions = questions.filter((q) => q.mondaiId === mondai.id);
      if (mQuestions.length === 0) return null;
      let correctCount = 0;
      for (const q of mQuestions) {
        if (answers[q.id] === q.correctIndex) correctCount += 1;
      }
      return {
        mondaiId: mondai.id,
        mondaiCode: mondai.code,
        titleVi: mondai.titleVi,
        scoringCategory: mondai.scoringCategory,
        sessionIndex: mondai.sessionIndex,
        correctCount,
        totalCount: mQuestions.length,
        accuracyPercent: Math.round((correctCount / mQuestions.length) * 100),
      };
    })
    .filter((item): item is JlptMondaiAccuracyResult => Boolean(item));

  // Per-Session breakdown
  const sessionBreakdown: JlptSessionStatResult[] = exam.sessions
    .map((sess) => {
      const sQuestions = questions.filter((q) => q.sessionIndex === sess.index);
      if (sQuestions.length === 0) return null;
      let correctCount = 0;
      for (const q of sQuestions) {
        if (answers[q.id] === q.correctIndex) correctCount += 1;
      }
      return {
        sessionIndex: sess.index,
        titleVi: sess.titleVi,
        correctCount,
        totalCount: sQuestions.length,
        accuracyPercent: Math.round((correctCount / sQuestions.length) * 100),
      };
    })
    .filter((item): item is JlptSessionStatResult => Boolean(item));

  return {
    level: exam.level,
    totalScaledScore,
    totalMaxScore: 180,
    totalPassScore,
    verdict,
    passed,
    verdictReasonVi,
    sections,
    mondaiBreakdown,
    sessionBreakdown,
    rawCorrect,
    rawTotal,
  };
}
