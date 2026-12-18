import { jsPDF } from 'jspdf';
import { QuizAttempt, StudentDetails } from '../types/quiz';
import { formatDuration } from './quizLogic';

function formatOptionLabels(questionOptions: string[], indices: number[]): string {
  if (indices.length === 0) return 'Unanswered';
  return indices
    .map((idx) => {
      const letter = String.fromCharCode(65 + idx);
      const text = questionOptions[idx] ?? '';
      return `${letter}. ${text}`;
    })
    .join(' | ');
}

function addPageHeader(doc: jsPDF, title: string, subtitle: string): number {
  doc.setFillColor(15, 23, 42); // Navy Slate-900
  doc.rect(0, 0, 210, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('QuizMate AI', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(title, 14, 18);

  doc.setFontSize(9);
  doc.text(subtitle, 196, 18, { align: 'right' });

  doc.setTextColor(15, 23, 42);
  return 36;
}

export function downloadScorecardPdf(attempt: QuizAttempt, student: StudentDetails): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const dateStr = new Date(attempt.completedAt).toLocaleString();
  let y = addPageHeader(doc, 'Complete Scorecard Report', dateStr);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Student Information', 14, y);
  y += 6;

  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, 182, 22, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Student Name: ${student.name || attempt.studentSnapshot.name}`, 18, y + 7);
  doc.text(`Email: ${student.email || attempt.studentSnapshot.email}`, 110, y + 7);
  doc.text(`Subject: ${attempt.subject}`, 18, y + 15);
  doc.text(`Completion Date: ${new Date(attempt.completedAt).toLocaleDateString()}`, 110, y + 15);

  y += 30;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Performance Summary & Quiz Settings', 14, y);
  y += 6;

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(14, y, 182, 34, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Quiz Title: ${attempt.title}`, 18, y + 7);
  doc.text(`Difficulty: ${attempt.difficulty}`, 110, y + 7);
  doc.text(
    `Question Type: ${attempt.questionType === 'single' ? 'Single Correct' : 'Multiple Correct'}`,
    18,
    y + 14
  );
  doc.text(`Time Taken: ${formatDuration(attempt.timeTakenSeconds)}`, 110, y + 14);

  doc.setFont('helvetica', 'bold');
  doc.text(`Score: ${attempt.score} / ${attempt.maxScore}`, 18, y + 22);
  doc.text(`Accuracy: ${attempt.accuracy}%`, 75, y + 22);
  doc.text(`Status: ${attempt.performanceStatus}`, 130, y + 22);

  doc.setFont('helvetica', 'normal');
  doc.text(
    `Correct: ${attempt.correctCount}   |   Wrong: ${attempt.wrongCount}   |   Unanswered: ${attempt.unansweredCount}`,
    18,
    y + 29
  );

  y += 44;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Question Breakdown', 14, y);
  y += 7;

  attempt.reviews.forEach((review, idx) => {
    const statusText = review.isCorrect ? 'CORRECT' : review.isUnanswered ? 'UNANSWERED' : 'WRONG';
    const qLines = doc.splitTextToSize(`${idx + 1}. ${review.question.question}`, 152);
    const blockHeight = qLines.length * 5 + 14;

    if (y + blockHeight > 278) {
      doc.addPage();
      y = 18;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    if (review.isCorrect) {
      doc.setTextColor(22, 163, 74);
    } else if (review.isUnanswered) {
      doc.setTextColor(100, 116, 139);
    } else {
      doc.setTextColor(220, 38, 38);
    }
    doc.text(`[${statusText}]`, 14, y);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.text(qLines, 42, y);
    y += qLines.length * 5 + 2;

    const selText = formatOptionLabels(review.question.options, review.selectedIndices);
    const corText = formatOptionLabels(review.question.options, review.question.correctIndices);
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const ansLines = doc.splitTextToSize(`Your Answer: ${selText}   |   Correct Answer: ${corText}`, 154);
    doc.text(ansLines, 42, y);
    y += ansLines.length * 4.5 + 4;
  });

  const safeSubject = attempt.subject.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`quizmate-scorecard-${safeSubject}.pdf`);
}

export function downloadWrongAnswersPdf(attempt: QuizAttempt, student: StudentDetails): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const wrongReviews = attempt.reviews.filter((r) => !r.isCorrect);
  let y = addPageHeader(
    doc,
    'Wrong Answers & Explanations',
    `${attempt.subject} · ${student.name || attempt.studentSnapshot.name}`
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Quiz: ${attempt.title}  |  Accuracy: ${attempt.accuracy}%  |  Incorrect/Skipped: ${wrongReviews.length}`,
    14,
    y
  );
  y += 8;

  if (wrongReviews.length === 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(22, 163, 74);
    doc.text('Perfect Score! Zero wrong or unanswered questions in this attempt.', 14, y + 6);
  } else {
    wrongReviews.forEach((review) => {
      const qNum = attempt.reviews.findIndex((r) => r.question.id === review.question.id) + 1;
      const qLines = doc.splitTextToSize(`Question ${qNum}: ${review.question.question}`, 176);
      const yourAnsLines = doc.splitTextToSize(
        `Your Answer: ${formatOptionLabels(review.question.options, review.selectedIndices)}`,
        174
      );
      const correctAnsLines = doc.splitTextToSize(
        `Correct Answer: ${formatOptionLabels(review.question.options, review.question.correctIndices)}`,
        174
      );
      const expLines = doc.splitTextToSize(`Explanation: ${review.question.explanation}`, 174);

      const estimatedHeight =
        10 + (qLines.length + yourAnsLines.length + correctAnsLines.length + expLines.length) * 5 + 8;

      if (y + estimatedHeight > 278) {
        doc.addPage();
        y = 18;
      }

      doc.setDrawColor(226, 232, 240);
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(14, y, 182, estimatedHeight - 4, 2, 2, 'FD');

      let innerY = y + 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(qLines, 18, innerY);
      innerY += qLines.length * 5 + 2;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(220, 38, 38);
      doc.text(yourAnsLines, 18, innerY);
      innerY += yourAnsLines.length * 4.8 + 1;

      doc.setTextColor(22, 163, 74);
      doc.text(correctAnsLines, 18, innerY);
      innerY += correctAnsLines.length * 4.8 + 2;

      doc.setTextColor(51, 65, 85);
      doc.text(expLines, 18, innerY);

      y += estimatedHeight + 2;
    });
  }

  const safeSubject = attempt.subject.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`quizmate-wrong-answers-${safeSubject}.pdf`);
}
