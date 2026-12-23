import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import { configurePdfJsWorker } from './pdfjsWorker';

// Set up PDF.js worker - use local copy from public directory
configurePdfJsWorker(pdfjsLib);

/**
 * Parse Excel/CSV/PDF/Word files to extract examination questions
 * Expected format: Question Number | Question Text | Option A | Option B | Option C | Option D | Correct Answer | Explanation | Subject
 */

export const parseExcelFile = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
        
        const questions = parseQuestionData(jsonData);
        resolve({ success: true, questions, errors: [] });
      } catch (error) {
        reject({ success: false, message: error.message, errors: [error.message] });
      }
    };
    
    reader.onerror = () => {
      reject({ success: false, message: 'Failed to read file', errors: ['File read error'] });
    };
    
    reader.readAsArrayBuffer(file);
  });
};

export const parseCSVFile = async (file) => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      complete: (results) => {
        try {
          const questions = parseQuestionData(results.data);
          resolve({ success: true, questions, errors: [] });
        } catch (error) {
          reject({ success: false, message: error.message, errors: [error.message] });
        }
      },
      error: (error) => {
        reject({ success: false, message: error.message, errors: [error.message] });
      }
    });
  });
};

export const parsePDFFile = async (file) => {
  return new Promise(async (resolve, reject) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      let fullText = '';
      
      // Extract text from all pages with better line break handling
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        
        // Sort items by Y position (top to bottom) then X position (left to right)
        const items = textContent.items.sort((a, b) => {
          const yDiff = Math.abs(b.transform[5] - a.transform[5]);
          if (yDiff > 5) { // Different lines (5px threshold)
            return b.transform[5] - a.transform[5]; // Sort by Y (top to bottom)
          }
          return a.transform[4] - b.transform[4]; // Same line, sort by X (left to right)
        });
        
        let lastY = null;
        let pageText = '';
        
        items.forEach(item => {
          const y = item.transform[5];
          const str = item.str.trim();
          
          if (!str) return;
          
          // If Y position changed significantly, it's a new line
          if (lastY !== null && Math.abs(lastY - y) > 5) {
            pageText += '\n';
          }
          
          pageText += str + ' ';
          lastY = y;
        });
        
        fullText += pageText + '\n\n';
      }
      
      console.log('Extracted PDF text (first 1000 chars):', fullText.substring(0, 1000));
      
      // Parse the extracted text
      const questions = parseMCQText(fullText);
      
      console.log('Parsed questions:', questions.length);
      
      if (questions.length === 0) {
        reject({
          success: false,
          message: 'No questions found in PDF. Please check the console for extracted text format.',
          errors: ['No valid MCQ pattern detected. First 500 characters: ' + fullText.substring(0, 500)]
        });
      } else {
        resolve({ success: true, questions, errors: [] });
      }
    } catch (error) {
      reject({
        success: false,
        message: 'Failed to parse PDF: ' + error.message,
        errors: [error.message]
      });
    }
  });
};

export const parseWordFile = async (file) => {
  return new Promise(async (resolve, reject) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const fullText = result.value;
      
      // Parse the extracted text
      const questions = parseMCQText(fullText);
      
      if (questions.length === 0) {
        reject({
          success: false,
          message: 'No questions found in Word document. Please ensure the document contains MCQ questions in a readable format.',
          errors: ['No valid MCQ pattern detected']
        });
      } else {
        resolve({ success: true, questions, errors: [] });
      }
    } catch (error) {
      reject({
        success: false,
        message: 'Failed to parse Word document: ' + error.message,
        errors: [error.message]
      });
    }
  });
};

/**
 * Parse question data from array format
 * Expected columns: [Question Number, Question Text, Option A, Option B, Option C, Option D, Correct Answer, Explanation, Subject]
 */
const parseQuestionData = (data) => {
  if (!data || data.length < 2) {
    throw new Error('File is empty or has insufficient data');
  }

  // Normalize BOMs and common header variations so Subject is never silently lost.
  const headers = data[0].map(header => String(header ?? '').replace(/^\uFEFF/, '').trim());
  const rows = data.slice(1);
  
  // Validate headers
  const requiredHeaders = ['question number', 'question text', 'option a', 'option b', 'option c', 'option d', 'correct answer'];
  const normalizedHeaders = headers.map(h => String(h).toLowerCase().replace(/[\uFEFF\s_()-]+/g, ' ').trim());
  const findHeaderIndex = (...names) => {
    const exactIndex = normalizedHeaders.findIndex(header => names.includes(header));
    if (exactIndex >= 0) return exactIndex;
    return normalizedHeaders.findIndex(header => names.some(name => header.includes(name)));
  };
  const questionNumberIndex = findHeaderIndex('question number', 'question no', 'q.no') >= 0 ? findHeaderIndex('question number', 'question no', 'q.no') : 0;
  const questionTextIndex = findHeaderIndex('question text', 'question') >= 0 ? findHeaderIndex('question text', 'question') : 1;
  const optionAIndex = findHeaderIndex('option a') >= 0 ? findHeaderIndex('option a') : 2;
  const optionBIndex = findHeaderIndex('option b') >= 0 ? findHeaderIndex('option b') : 3;
  const optionCIndex = findHeaderIndex('option c') >= 0 ? findHeaderIndex('option c') : 4;
  const optionDIndex = findHeaderIndex('option d') >= 0 ? findHeaderIndex('option d') : 5;
  const correctAnswerIndex = findHeaderIndex('correct answer', 'correct option', 'answer') >= 0 ? findHeaderIndex('correct answer', 'correct option', 'answer') : 6;
  const explanationIndex = findHeaderIndex('explanation') >= 0 ? findHeaderIndex('explanation') : 7;
  const subjectIndex = findHeaderIndex('subject', 'subject name', 'subject/topic', 'section', 'topic');
  
  const hasRequiredHeaders = requiredHeaders.every(required => 
    normalizedHeaders.some(header => header.includes(required) || required.includes(header))
  );
  
  if (!hasRequiredHeaders && headers.length < 7) {
    throw new Error('Invalid file format. Please use the provided template with correct column headers.');
  }

  const questions = [];
  const errors = [];

  rows.forEach((row, index) => {
    // Skip empty rows
    if (!row || row.every(cell => !cell || String(cell).trim() === '')) {
      return;
    }

    try {
      const question = {
        questionNumber: parseInt(row[questionNumberIndex]) || (index + 1),
        questionText: String(row[questionTextIndex] || '').trim(),
        optionA: String(row[optionAIndex] || '').trim(),
        optionB: String(row[optionBIndex] || '').trim(),
        optionC: String(row[optionCIndex] || '').trim(),
        optionD: String(row[optionDIndex] || '').trim(),
        correctAnswer: String(row[correctAnswerIndex] || '').trim().toUpperCase(),
        explanation: String(row[explanationIndex] || '').trim(),
        subject: subjectIndex >= 0 ? String(row[subjectIndex] ?? '').trim() || 'General' : 'General',
        hasError: false,
        errorMessage: ''
      };

      // Validation
      const validationErrors = [];
      
      if (!question.questionText) {
        validationErrors.push('Question text is required');
      }
      
      if (!question.optionA || !question.optionB || !question.optionC || !question.optionD) {
        validationErrors.push('All four options (A, B, C, D) are required');
      }
      
      if (!['A', 'B', 'C', 'D'].includes(question.correctAnswer)) {
        validationErrors.push('Correct answer must be A, B, C, or D');
      }

      if (validationErrors.length > 0) {
        question.hasError = true;
        question.errorMessage = validationErrors.join('; ');
        errors.push(`Row ${index + 2}: ${validationErrors.join('; ')}`);
      }

      questions.push(question);
    } catch (error) {
      errors.push(`Row ${index + 2}: ${error.message}`);
    }
  });

  if (questions.length === 0) {
    throw new Error('No valid questions found in the file');
  }

  return questions.map((q, index) => ({ ...q, displayOrder: index + 1 }));
};

/**
 * Generate sample Excel template for download
 */
export const generateSampleTemplate = () => {
  const sampleData = [
    ['Question Number', 'Question Text', 'Option A', 'Option B', 'Option C', 'Option D', 'Correct Answer', 'Explanation', 'Subject'],
    [1, 'What is the capital of France?', 'London', 'Berlin', 'Paris', 'Madrid', 'C', 'Paris is the capital and largest city of France.', 'General'],
    [2, 'What is 2 + 2?', '3', '4', '5', '6', 'B', 'Basic arithmetic: 2 + 2 equals 4.', 'General'],
    [3, 'Which food safety practice prevents contamination?', 'Handwashing', 'Skipping cleaning', 'Leaving food uncovered', 'Reusing dirty equipment', 'A', 'Handwashing helps prevent contamination.', 'Food Safety']
  ];

  const ws = XLSX.utils.aoa_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Questions');
  
  // Generate file
  XLSX.writeFile(wb, 'examination_questions_template.xlsx');
};

/**
 * Validate file type
 */
export const validateFileType = (file) => {
  const validTypes = [
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  
  const validExtensions = ['.xls', '.xlsx', '.csv', '.pdf', '.doc', '.docx'];
  const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
  
  return validTypes.includes(file.type) || validExtensions.includes(fileExtension);
};

/**
 * Check for duplicate questions
 */
export const findDuplicateQuestions = (questions) => {
  const duplicates = [];
  const seen = new Map();
  
  questions.forEach((q, index) => {
    const normalized = q.questionText.toLowerCase().trim();
    if (seen.has(normalized)) {
      duplicates.push({
        index1: seen.get(normalized),
        index2: index,
        questionText: q.questionText
      });
    } else {
      seen.set(normalized, index);
    }
  });
  
  return duplicates;
};

/**
 * Validate all questions before publishing
 */
export const validateQuestionsForPublish = (questions) => {
  const errors = [];
  
  questions.forEach((q, index) => {
    if (!q.questionText || q.questionText.trim() === '') {
      errors.push(`Question ${index + 1}: Missing question text`);
    }
    
    if (!q.optionA || !q.optionB || !q.optionC || !q.optionD) {
      errors.push(`Question ${index + 1}: Missing one or more options`);
    }
    
    if (!q.correctAnswer || !['A', 'B', 'C', 'D'].includes(q.correctAnswer)) {
      errors.push(`Question ${index + 1}: Invalid or missing correct answer`);
    }
  });
  
  return errors;
};


/**
 * Parse MCQ text from PDF/Word documents
 * Enhanced version with better pattern matching for various formats
 */
const parseMCQText = (text) => {
  const questions = [];
  
  // Normalize text - keep paragraphs but normalize spaces
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  
  console.log('Full text length:', text.length);
  console.log('First 1500 chars:', text.substring(0, 1500));
  
  // Enhanced pattern that captures question blocks more reliably
  // Matches: "1." or "Q1." or "Question 1." followed by content until next question or end
  const questionPattern = /(?:^|[\n\r])(?:Q(?:uestion)?[\s.]?)?(\d+)\.?\s+([^\n\r]*(?:[\n\r][^\n\r]*?)*?)(?=(?:[\n\r](?:Q(?:uestion)?[\s.]?)?\d+\.?\s)|$)/gi;
  
  let match;
  
  while ((match = questionPattern.exec(text)) !== null) {
    const questionNumber = parseInt(match[1]);
    const questionBlock = match[2].trim();
    
    if (!questionBlock || questionBlock.length < 10) {
      console.log(`⚠️  Skipping question ${questionNumber} - too short`);
      continue;
    }
    
    console.log(`\n========== Processing Q${questionNumber} ==========`);
    console.log('Block length:', questionBlock.length);
    console.log('Block start:', questionBlock.substring(0, 200));
    
    // Find where options start - more flexible patterns
    const optionStartPatterns = [
      /[\n\r]\s*A[.)\]:\s]/i,
      /[\n\r]\s*A\s+[A-Z]/,
      /\s+A[.)\]:\s]/i,
      /[\n\r]A[.)\]:\s]/i
    ];
    
    let optionStartIndex = -1;
    let usedPattern = null;
    
    for (const pattern of optionStartPatterns) {
      const match = questionBlock.search(pattern);
      if (match !== -1) {
        optionStartIndex = match;
        usedPattern = pattern;
        break;
      }
    }
    
    if (optionStartIndex === -1) {
      console.log(`❌ Q${questionNumber}: No options found`);
      console.log('   Block:', questionBlock.substring(0, 300));
      continue;
    }
    
    const questionPrefix = questionBlock.substring(0, optionStartIndex).trim();
    // Support PDF/Word files with a subject label above each question.
    const subjectMatch = questionPrefix.match(/(?:^|\n)\s*(?:subject|subject\s*name|topic|section)\s*[:\-]\s*([^\n]+)/i);
    const subject = subjectMatch?.[1]?.trim() || 'General';
    const questionText = questionPrefix
      .replace(/(?:^|\n)\s*(?:subject|subject\s*name|topic|section)\s*[:\-]\s*[^\n]+/i, '')
      .trim();
    const optionsAndAnswer = questionBlock.substring(optionStartIndex).trim();
    
    console.log('Question:', questionText.substring(0, 100));
    console.log('Options section length:', optionsAndAnswer.length);
    
    // Extract options with multiple fallback strategies
    const extractOption = (optionLetter, text) => {
      // Try multiple extraction patterns
      const patterns = [
        // Pattern 1: Option letter followed by . ) : ] and content until next option or keyword
        new RegExp(`[\\n\\r]?\\s*${optionLetter}[.\\)\\]:\\s]\\s*([^\\n\\r]+?)(?=[\\n\\r]\\s*[A-D][.\\)\\]:\\s]|[\\n\\r]\\s*(?:Explanation|Answer|Correct)|$)`, 'is'),
        
        // Pattern 2: Simpler - just option letter and text until next line starting with capital letter
        new RegExp(`${optionLetter}[.\\)\\]:\\s]\\s*(.+?)(?=[\\n\\r]\\s*[A-D][.\\)\\]]|Explanation|Answer|$)`, 'is'),
        
        // Pattern 3: Most lenient - option letter followed by any text until another option
        new RegExp(`${optionLetter}[.\\)\\]:\\s]*\\s*([^]+?)(?=[\\n\\r]*\\s*[B-D][.\\)\\]]|Explanation|Answer|Correct|$)`, 'i')
      ];
      
      for (let i = 0; i < patterns.length; i++) {
        const match = text.match(patterns[i]);
        if (match && match[1]) {
          const extracted = match[1].trim()
            .replace(/[\n\r]+/g, ' ')  // Replace line breaks with spaces
            .replace(/\s+/g, ' ')       // Normalize spaces
            .trim();
          
          if (extracted.length > 0 && extracted.length < 500) {  // Reasonable length
            console.log(`  ${optionLetter}: "${extracted.substring(0, 80)}..." (pattern ${i + 1})`);
            return extracted;
          }
        }
      }
      
      console.log(`  ${optionLetter}: NOT FOUND`);
      return null;
    };
    
    const options = {
      A: extractOption('A', optionsAndAnswer),
      B: extractOption('B', optionsAndAnswer),
      C: extractOption('C', optionsAndAnswer),
      D: extractOption('D', optionsAndAnswer)
    };
    
    // Extract correct answer with multiple patterns
    const answerPatterns = [
      /(?:Correct\s+)?Answer[:\s]*[–-]?\s*([A-D])/i,
      /(?:Correct\s+)?Answer[:\s]+Option\s+([A-D])/i,
      /Option\s+([A-D])\s+is\s+correct/i,
      /(?:^|\n)\s*([A-D])[\n\r]/m,  // Sometimes just the letter on its own line
      /Ans[:\s]*([A-D])/i,
      /\(([A-D])\)\s*$/  // Letter in parentheses at end
    ];
    
    let correctAnswer = null;
    for (const pattern of answerPatterns) {
      const answerMatch = optionsAndAnswer.match(pattern);
      if (answerMatch && answerMatch[1]) {
        correctAnswer = answerMatch[1].toUpperCase();
        console.log('  Correct Answer:', correctAnswer);
        break;
      }
    }
    
    // Extract explanation - everything after "Explanation:" keyword
    const explanationPatterns = [
      /Explanation[:\s]+([^]+?)(?=[\n\r](?:Q(?:uestion)?[\s.]?)?\d+\.|$)/i,
      /Explaination[:\s]+([^]+?)(?=[\n\r](?:Q(?:uestion)?[\s.]?)?\d+\.|$)/i,
      /Solution[:\s]+([^]+?)(?=[\n\r](?:Q(?:uestion)?[\s.]?)?\d+\.|$)/i,
      /Answer[:\s]+[A-D][.\)]\s+([^]+?)(?=[\n\r](?:Q(?:uestion)?[\s.]?)?\d+\.|$)/i  // Explanation after answer
    ];
    
    let explanation = '';
    for (const pattern of explanationPatterns) {
      const explanationMatch = optionsAndAnswer.match(pattern);
      if (explanationMatch && explanationMatch[1]) {
        explanation = explanationMatch[1].trim()
          .replace(/[\n\r]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        
        // Remove any trailing "Q1." or "1." that might be from next question
        explanation = explanation.replace(/\s+(?:Q(?:uestion)?[\s.]?)?\d+\.\s*$/, '');
        
        console.log('  Explanation:', explanation.substring(0, 100) + '...');
        break;
      }
    }
    
    // Validation
    const missing = [];
    if (!questionText || questionText.length < 5) missing.push('question text');
    if (!options.A) missing.push('option A');
    if (!options.B) missing.push('option B');
    if (!options.C) missing.push('option C');
    if (!options.D) missing.push('option D');
    if (!correctAnswer) missing.push('correct answer');
    
    if (missing.length === 0) {
      questions.push({
        questionNumber,
        questionText: questionText.trim(),
        optionA: options.A,
        optionB: options.B,
        optionC: options.C,
        optionD: options.D,
        correctAnswer,
        explanation: explanation || '',
        subject,
        displayOrder: questionNumber,
        hasError: false,
        errorMessage: ''
      });
      console.log(`✅ Q${questionNumber} added successfully`);
    } else {
      console.log(`❌ Q${questionNumber} skipped - missing: ${missing.join(', ')}`);
      
      // Add with error flag for manual review
      questions.push({
        questionNumber,
        questionText: questionText || 'ERROR: Missing question text',
        optionA: options.A || 'Missing',
        optionB: options.B || 'Missing',
        optionC: options.C || 'Missing',
        optionD: options.D || 'Missing',
        correctAnswer: correctAnswer || 'A',
        explanation: explanation || '',
        subject,
        displayOrder: questionNumber,
        hasError: true,
        errorMessage: `Missing: ${missing.join(', ')}`
      });
    }
  }
  
  console.log('\n========================================');
  console.log(`FINAL: ${questions.length} questions extracted`);
  console.log(`Valid: ${questions.filter(q => !q.hasError).length}`);
  console.log(`Errors: ${questions.filter(q => q.hasError).length}`);
  console.log('========================================\n');
  
  return questions;
};
