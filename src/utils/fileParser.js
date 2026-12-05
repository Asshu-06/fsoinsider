import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

// Set up PDF.js worker - use public directory worker file
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

/**
 * Parse Excel/CSV/PDF/Word files to extract examination questions
 * Expected format: Question Number | Question Text | Option A | Option B | Option C | Option D | Correct Answer | Explanation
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
 * Expected columns: [Question Number, Question Text, Option A, Option B, Option C, Option D, Correct Answer, Explanation]
 */
const parseQuestionData = (data) => {
  if (!data || data.length < 2) {
    throw new Error('File is empty or has insufficient data');
  }

  const headers = data[0];
  const rows = data.slice(1);
  
  // Validate headers
  const requiredHeaders = ['question number', 'question text', 'option a', 'option b', 'option c', 'option d', 'correct answer'];
  const normalizedHeaders = headers.map(h => String(h).toLowerCase().trim());
  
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
        questionNumber: parseInt(row[0]) || (index + 1),
        questionText: String(row[1] || '').trim(),
        optionA: String(row[2] || '').trim(),
        optionB: String(row[3] || '').trim(),
        optionC: String(row[4] || '').trim(),
        optionD: String(row[5] || '').trim(),
        correctAnswer: String(row[6] || '').trim().toUpperCase(),
        explanation: String(row[7] || '').trim(),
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
    ['Question Number', 'Question Text', 'Option A', 'Option B', 'Option C', 'Option D', 'Correct Answer', 'Explanation'],
    [1, 'What is the capital of France?', 'London', 'Berlin', 'Paris', 'Madrid', 'C', 'Paris is the capital and largest city of France.'],
    [2, 'What is 2 + 2?', '3', '4', '5', '6', 'B', 'Basic arithmetic: 2 + 2 equals 4.'],
    [3, 'Which planet is known as the Red Planet?', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'B', 'Mars appears red due to iron oxide on its surface.']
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
 * Supports multiple common MCQ formats
 */
const parseMCQText = (text) => {
  const questions = [];
  
  // Clean up text - normalize spaces and line breaks
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\s+/g, ' ');
  
  console.log('Full text length:', text.length);
  console.log('First 1000 chars:', text.substring(0, 1000));
  
  // Try to split by question numbers using regex
  // This handles continuous text better than line-by-line parsing
  const questionPattern = /(?:^|\s)(\d+)\.\s*([^]+?)(?=(?:\s\d+\.\s)|$)/g;
  let match;
  let questionNumber = 0;
  
  while ((match = questionPattern.exec(text)) !== null) {
    questionNumber++;
    const questionBlock = match[2].trim();
    
    console.log(`\n========== Processing question ${questionNumber} ==========`);
    console.log('Block text (first 300 chars):', questionBlock.substring(0, 300));
    
    // Extract question text (everything before first option)
    // Try multiple patterns for option A with enhanced patterns
    const optionAPatterns = [
      /\s+A[.)\:\]]\s+/,  // Standard: A. or A) or A: or A]
      /\s+A\s+/,           // Simple: just "A "
      /\sA[.)\:\]]/,       // No space before A
      /\n\s*A[.)\:\]]\s+/  // New line before A
    ];
    
    let optionAIndex = -1;
    for (const pattern of optionAPatterns) {
      optionAIndex = questionBlock.search(pattern);
      if (optionAIndex !== -1) {
        console.log('Found option A with pattern:', pattern);
        break;
      }
    }
    
    if (optionAIndex === -1) {
      console.log('❌ No option A found, skipping question', questionNumber);
      console.log('Question block was:', questionBlock.substring(0, 200));
      continue;
    }
    
    const questionText = questionBlock.substring(0, optionAIndex).trim();
    const optionsText = questionBlock.substring(optionAIndex);
    
    console.log('Question text:', questionText.substring(0, 150));
    console.log('Options text (first 300 chars):', optionsText.substring(0, 300));
    
    // Extract all options with more flexible patterns
    const options = {};
    
    // Enhanced option extraction with better boundary detection
    const extractOption = (key, text) => {
      const patterns = [
        // Standard patterns with lookahead
        new RegExp(`${key}[.):\\]]\\s+([^]+?)(?=\\s+[A-D][.):\\]]|Correct\\s+Answer|Answer\\s*:|Explanation|$)`, 'i'),
        // Simpler pattern without strict lookahead
        new RegExp(`${key}[.):\\]]\\s+(.+?)(?=\\s+[A-D][.):\\]]|Correct|Answer|Explanation|$)`, 'i'),
        // Pattern for simple space separator
        new RegExp(`${key}\\s+(.+?)(?=\\s+[A-D]\\s|Correct|Answer|$)`, 'i'),
        // Pattern with new line before next option
        new RegExp(`${key}[.):\\]]\\s+([^]+?)(?=\\n\\s*[A-D][.):\\]]|Correct|Answer|Explanation|$)`, 'i')
      ];
      
      for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match && match[1] && match[1].trim().length > 0) {
          // Clean up the option text - remove extra newlines and spaces
          return match[1].trim().replace(/\s+/g, ' ');
        }
      }
      return null;
    };
    
    options.A = extractOption('A', optionsText);
    options.B = extractOption('B', optionsText);
    options.C = extractOption('C', optionsText);
    options.D = extractOption('D', optionsText);
    
    console.log('Extracted options:');
    console.log('  A:', options.A ? options.A.substring(0, 60) : 'NOT FOUND');
    console.log('  B:', options.B ? options.B.substring(0, 60) : 'NOT FOUND');
    console.log('  C:', options.C ? options.C.substring(0, 60) : 'NOT FOUND');
    console.log('  D:', options.D ? options.D.substring(0, 60) : 'NOT FOUND');
    
    // Extract correct answer - try multiple patterns with enhanced detection
    const answerPatterns = [
      /(?:Correct\s+)?Answer[:\s]+([A-D])/i,
      /Answer[:\s]*([A-D])/i,
      /Correct[:\s]+([A-D])/i,
      /\(([A-D])\)\s*(?:is\s+)?correct/i,
      /Ans[:\s]+([A-D])/i,
      /Option\s+([A-D])\s+is\s+correct/i
    ];
    
    let correctAnswer = null;
    for (const pattern of answerPatterns) {
      const answerMatch = optionsText.match(pattern);
      if (answerMatch) {
        correctAnswer = answerMatch[1].toUpperCase();
        console.log('Found correct answer:', correctAnswer, 'with pattern:', pattern);
        break;
      }
    }
    
    if (!correctAnswer) {
      console.log('⚠️  No correct answer found in:', optionsText.substring(0, 200));
    }
    
    // Extract explanation with enhanced patterns
    const explanationPatterns = [
      /Explanation[:\s]+([^]+?)(?=\s\d+\.|$)/i,
      /Solution[:\s]+([^]+?)(?=\s\d+\.|$)/i,
      /Explaination[:\s]+([^]+?)(?=\s\d+\.|$)/i  // Common misspelling
    ];
    
    let explanation = '';
    for (const pattern of explanationPatterns) {
      const explanationMatch = optionsText.match(pattern);
      if (explanationMatch) {
        explanation = explanationMatch[1].trim();
        break;
      }
    }
    
    // Count missing fields
    const missing = [];
    if (!questionText || questionText.length < 5) missing.push('question text');
    if (!options.A) missing.push('option A');
    if (!options.B) missing.push('option B');
    if (!options.C) missing.push('option C');
    if (!options.D) missing.push('option D');
    if (!correctAnswer) missing.push('correct answer');
    
    // Validate and add question
    if (missing.length === 0) {
      questions.push({
        questionNumber,
        questionText,
        optionA: options.A,
        optionB: options.B,
        optionC: options.C,
        optionD: options.D,
        correctAnswer,
        explanation,
        displayOrder: questionNumber,
        hasError: false,
        errorMessage: ''
      });
      console.log(`✅ Successfully added question ${questionNumber}`);
    } else {
      console.log(`❌ Skipped question ${questionNumber} - missing: ${missing.join(', ')}`);
      console.log('   Full block (first 500 chars):', questionBlock.substring(0, 500));
    }
  }
  
  console.log('\n========================================');
  console.log(`FINAL RESULT: ${questions.length} questions successfully parsed`);
  console.log('========================================\n');
  return questions;
};
