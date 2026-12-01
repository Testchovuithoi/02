/**
 * Xác nhận chuyển khoản SoDiTEC 2026.1
 *
 * Form đăng ký (học viên điền): https://docs.google.com/forms/d/e/1FAIpQLSfc0c0GpOmwzGsFDT-Z9WywOL0REHr6SS4HnnUq_j--VFAVqQ/viewform
 * Form minh chứng (học viên điền): https://docs.google.com/forms/d/e/1FAIpQLScV0ytYY6f-MFwn1hIcpJRk7m9AmFMvuSbv7H_yc9jBq7nHVg/viewform
 * Tab phản hồi Form đăng ký: Form responses 2
 * Tab phản hồi Form minh chứng: Form responses 3
 * Workbook: bảng tính đè tem (ID được cấu hình bên dưới)
 *
 * Hàm setupProject() tạo hai sheet chuẩn hóa và cài hai trigger gửi biểu mẫu.
 * Trigger chỉ gửi QR/email; script KHÔNG xác nhận tiền đã vào ngân hàng.
 */

const CONFIG = Object.freeze({
  SPREADSHEET_ID: '1d4dXu0CNbehSmOOmKQgqxczkbPKu_PehQFqJU4OU-AM',
  RAW_REGISTRATION_SHEET: 'Form responses 2',
  RAW_PROOF_SHEET: 'Form responses 3',
  REGISTRATION_SHEET: 'Sheet_DangKy',
  PROOF_SHEET: 'Sheet_MinhChung',

  PRICE_PER_COURSE: 69000,
  TRANSFER_PREFIX: 'SDT26-',
  TRANSFER_SUFFIX_LENGTH: 8,
  RANDOM_ALPHABET: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  LOCK_TIMEOUT_MS: 30000,
  VIETQR_IMAGE_BASE: 'https://img.vietqr.io/image/',

  PROOF_FORM_URL: 'https://docs.google.com/forms/d/e/1FAIpQLScV0ytYY6f-MFwn1hIcpJRk7m9AmFMvuSbv7H_yc9jBq7nHVg/viewform',

  COURSES: Object.freeze([
    Object.freeze({ name: 'Ứng dụng AI trong học tập', headerKey: 'ung dung ai trong hoc tap' }),
    Object.freeze({ name: 'Cấu trúc dữ liệu và giải thuật', headerKey: 'cau truc du lieu va giai thuat' }),
    Object.freeze({ name: 'Tiếng Nhật sơ cấp', headerKey: 'tieng nhat so cap' })
  ]),

  REGISTRATION_HEADERS: Object.freeze([
    'Thời gian gửi',
    'Họ và tên',
    'Email nhận thông báo',
    'Số điện thoại',
    'MSSV',
    'Các khóa miễn phí',
    'Các khóa Bản mềm',
    'Số khóa trả phí',
    'Tổng tiền (VND)',
    'Mã chuyển khoản',
    'Trạng thái thanh toán',
    'Link minh chứng',
    'Tab phản hồi nguồn',
    'Dòng phản hồi nguồn'
  ]),

  PROOF_HEADERS: Object.freeze([
    'Thời gian gửi',
    'Mã chuyển khoản',
    'Các khóa đã thanh toán',
    'Link ảnh biên lai',
    'Kết quả đối soát',
    'Dòng đăng ký khớp',
    'Tab phản hồi nguồn',
    'Dòng phản hồi nguồn'
  ]),

  STATUS: Object.freeze({
    SENDING: 'Đang gửi email',
    WAITING_PAYMENT: 'Chờ thanh toán',
    FREE_EMAIL_SENT: 'Đã gửi email đăng ký miễn phí',
    WAITING_TREASURER: 'Chờ Thủ quỹ duyệt',
    COURSE_REVIEW: 'Cần kiểm tra lại khóa học',
    EMAIL_ERROR_PREFIX: 'Lỗi gửi email:',
    ERROR_PREFIX: 'Lỗi xử lý:'
  }),

  COLORS: Object.freeze({
    ERROR: '#f4cccc',
    WARNING: '#fff2cc',
    MATCHED: '#d9ead3'
  })
});

const SCRIPT_PROPERTY_KEYS = Object.freeze({
  BANK_ID: 'BANK_ID',
  ACCOUNT_NO: 'ACCOUNT_NO',
  ACCOUNT_NAME: 'ACCOUNT_NAME',
  PROOF_FORM_URL: 'LINK_FORM_MINH_CHUNG'
});

const REGISTRATION_INDEX = Object.freeze({
  TIMESTAMP: 0,
  NAME: 1,
  EMAIL: 2,
  PHONE: 3,
  STUDENT_ID: 4,
  FREE_COURSES: 5,
  PAID_COURSES: 6,
  PAID_COUNT: 7,
  TOTAL_AMOUNT: 8,
  TRANSFER_CODE: 9,
  STATUS: 10,
  PROOF_URL: 11,
  SOURCE_SHEET: 12,
  SOURCE_ROW: 13
});

const PROOF_INDEX = Object.freeze({
  TIMESTAMP: 0,
  TRANSFER_CODE: 1,
  COURSES: 2,
  PROOF_URL: 3,
  RESULT: 4,
  MATCHED_REGISTRATION_ROW: 5,
  SOURCE_SHEET: 6,
  SOURCE_ROW: 7
});

/**
 * Chạy một lần trong Apps Script để tạo các sheet quản lý và cài trigger.
 * Khi Google yêu cầu quyền, cấp quyền cho đúng tài khoản quản lý Sheet.
 */
function setupProject() {
  const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  ensureManagedSheets_(spreadsheet);

  PropertiesService.getScriptProperties().setProperty(
    SCRIPT_PROPERTY_KEYS.PROOF_FORM_URL,
    CONFIG.PROOF_FORM_URL
  );

  installSubmissionTriggers_(spreadsheet);
  console.log('Đã tạo sheet quản lý và cài hai trigger gửi biểu mẫu.');
}

/** Cài lại hai trigger của dự án, đồng thời bỏ bản trùng của hai hàm này. */
function installSubmissionTriggers_(spreadsheet) {
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    const handler = trigger.getHandlerFunction();
    if (handler === 'xuLyDangKy' || handler === 'xuLyMinhChung') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger('xuLyDangKy')
    .forSpreadsheet(spreadsheet)
    .onFormSubmit()
    .create();

  ScriptApp.newTrigger('xuLyMinhChung')
    .forSpreadsheet(spreadsheet)
    .onFormSubmit()
    .create();
}

/** Xử lý phản hồi mới từ Form đăng ký. */
function xuLyDangKy(e) {
  const context = getSubmissionContext_(e, CONFIG.RAW_REGISTRATION_SHEET);
  if (!context || context.row < 2) return;

  const lock = LockService.getScriptLock();
  lock.waitLock(CONFIG.LOCK_TIMEOUT_MS);

  let managedSheet = null;
  let managedRow = 0;
  let stage = 'đọc phản hồi đăng ký';

  try {
    const spreadsheet = context.spreadsheet;
    managedSheet = ensureManagedSheet_(
      spreadsheet,
      CONFIG.REGISTRATION_SHEET,
      CONFIG.REGISTRATION_HEADERS
    );

    const response = readResponseRow_(context.sheet, context.row);
    const registration = normalizeRegistration_(response.headers, response.values);
    registration.timestamp = findValueByHeader_(
      response.headers,
      response.values,
      function(header) {
        return header.indexOf('timestamp') >= 0 || header.indexOf('dau thoi gian') >= 0;
      }
    ) || new Date();
    registration.sourceSheet = context.sheet.getName();
    registration.sourceRow = context.row;

    managedRow = findManagedRowBySource_(
      managedSheet,
      REGISTRATION_INDEX.SOURCE_SHEET + 1,
      REGISTRATION_INDEX.SOURCE_ROW + 1,
      registration.sourceSheet,
      registration.sourceRow
    );

    if (managedRow) {
      const prior = managedSheet.getRange(
        managedRow,
        1,
        1,
        CONFIG.REGISTRATION_HEADERS.length
      ).getValues()[0];
      const priorStatus = cleanText_(prior[REGISTRATION_INDEX.STATUS]);
      if (priorStatus === CONFIG.STATUS.WAITING_PAYMENT ||
          priorStatus === CONFIG.STATUS.FREE_EMAIL_SENT ||
          priorStatus === CONFIG.STATUS.WAITING_TREASURER) {
        return;
      }
      registration.transferCode = normalizeTransferCode_(
        prior[REGISTRATION_INDEX.TRANSFER_CODE]
      );
      registration.proofUrl = cleanText_(prior[REGISTRATION_INDEX.PROOF_URL]);
    }

    stage = 'kiểm tra câu trả lời';
    if (!registration.name || !registration.email) {
      throw new Error('Thiếu họ tên hoặc email nhận thông báo.');
    }
    if (!isValidEmail_(registration.email)) {
      throw new Error('Email nhận thông báo không hợp lệ.');
    }
    if (registration.paidCourses.length === 0 &&
        registration.freeCourses.length === 0) {
      throw new Error('Không tìm thấy khóa học đã đăng ký trong câu trả lời dạng lưới.');
    }

    registration.paidCount = registration.paidCourses.length;
    registration.totalAmount = registration.paidCount * CONFIG.PRICE_PER_COURSE;

    if (registration.totalAmount > 0) {
      stage = 'đọc cấu hình ngân hàng';
      const bank = readRequiredBankProperties_();
      if (!registration.transferCode) {
        registration.transferCode = generateUniqueTransferCode_(
          managedSheet,
          managedRow
        );
      } else {
        assertCodeUnique_(managedSheet, managedRow, registration.transferCode);
      }

      registration.status = CONFIG.STATUS.SENDING;
      managedRow = writeManagedRegistration_(managedSheet, managedRow, registration);

      stage = 'gửi email thanh toán';
      const email = buildRegistrationEmail_(registration, bank);
      MailApp.sendEmail({
        to: registration.email,
        subject: 'Thông tin thanh toán học phí - ' + registration.transferCode,
        body: email.text,
        htmlBody: email.html,
        name: 'Thông báo học phí SoDiTEC'
      });

      managedSheet.getRange(managedRow, REGISTRATION_INDEX.STATUS + 1)
        .setValue(CONFIG.STATUS.WAITING_PAYMENT);
    } else {
      registration.status = CONFIG.STATUS.SENDING;
      managedRow = writeManagedRegistration_(managedSheet, managedRow, registration);

      stage = 'gửi email đăng ký miễn phí';
      const email = buildFreeRegistrationEmail_(registration);
      MailApp.sendEmail({
        to: registration.email,
        subject: 'Xác nhận đăng ký khóa học miễn phí - SoDiTEC',
        body: email.text,
        htmlBody: email.html,
        name: 'Thông báo khóa học SoDiTEC'
      });

      managedSheet.getRange(managedRow, REGISTRATION_INDEX.STATUS + 1)
        .setValue(CONFIG.STATUS.FREE_EMAIL_SENT);
    }
  } catch (error) {
    const message = safeErrorMessage_(error);
    if (managedSheet) {
      try {
        const status = stage.indexOf('gửi email') === 0
          ? CONFIG.STATUS.EMAIL_ERROR_PREFIX + ' ' + message
          : CONFIG.STATUS.ERROR_PREFIX + ' ' + message;
        if (!managedRow && context) {
          managedRow = appendRegistrationError_(managedSheet, context, status);
        } else if (managedRow) {
          managedSheet.getRange(managedRow, REGISTRATION_INDEX.STATUS + 1)
            .setValue(status.substring(0, 450));
        }
      } catch (writeError) {
        console.error('Không ghi được lỗi đăng ký: ' + safeErrorMessage_(writeError));
      }
    }
    console.error('xuLyDangKy lỗi ở bước ' + stage + ': ' + message);
    throw error;
  } finally {
    lock.releaseLock();
  }
}

/** Xử lý phản hồi mới từ Form nộp minh chứng. */
function xuLyMinhChung(e) {
  const context = getSubmissionContext_(e, CONFIG.RAW_PROOF_SHEET);
  if (!context || context.row < 2) return;

  const lock = LockService.getScriptLock();
  lock.waitLock(CONFIG.LOCK_TIMEOUT_MS);

  let proofSheet = null;
  let proofRow = 0;
  let proof = null;
  let stage = 'đọc phản hồi minh chứng';

  try {
    const spreadsheet = context.spreadsheet;
    ensureManagedSheets_(spreadsheet);
    proofSheet = spreadsheet.getSheetByName(CONFIG.PROOF_SHEET);

    const response = readResponseRow_(context.sheet, context.row);
    proof = normalizeProof_(response.headers, response.values);
    proof.timestamp = findValueByHeader_(
      response.headers,
      response.values,
      function(header) {
        return header.indexOf('timestamp') >= 0 || header.indexOf('dau thoi gian') >= 0;
      }
    ) || new Date();
    proof.sourceSheet = context.sheet.getName();
    proof.sourceRow = context.row;

    proofRow = findManagedRowBySource_(
      proofSheet,
      PROOF_INDEX.SOURCE_SHEET + 1,
      PROOF_INDEX.SOURCE_ROW + 1,
      proof.sourceSheet,
      proof.sourceRow
    );

    if (proofRow) {
      const priorResult = cleanText_(
        proofSheet.getRange(proofRow, PROOF_INDEX.RESULT + 1).getValue()
      );
      if (priorResult === 'Đã khớp mã - Chờ Thủ quỹ duyệt' ||
          priorResult.indexOf('Cảnh báo:') === 0) {
        return;
      }
    }

    stage = 'kiểm tra trường minh chứng';
    if (!proof.transferCode) {
      throw new Error('Không tìm thấy mã chuyển khoản.');
    }
    if (!proof.proofUrl) {
      throw new Error('Thiếu ảnh biên lai chuyển khoản.');
    }
    if (proof.courses.length === 0) {
      throw new Error('Chưa chọn khóa học đã thanh toán.');
    }

    stage = 'tìm mã đăng ký';
    const registrationSheet = spreadsheet.getSheetByName(CONFIG.REGISTRATION_SHEET);
    if (!registrationSheet) {
      throw new Error('Không tìm thấy sheet quản lý ' + CONFIG.REGISTRATION_SHEET + '.');
    }

    const matches = findRegistrationsByCode_(registrationSheet, proof.transferCode);
    let result;
    let matchedRow = '';

    if (matches.length === 0) {
      result = 'Lỗi: Không tìm thấy mã chuyển khoản';
    } else if (matches.length > 1) {
      result = 'Lỗi: Mã chuyển khoản bị trùng; cần kiểm tra thủ công';
    } else {
      matchedRow = matches[0];
      const registered = registrationSheet.getRange(
        matchedRow,
        1,
        1,
        CONFIG.REGISTRATION_HEADERS.length
      ).getValues()[0];
      const registeredPaidCourses = splitCourses_(
        registered[REGISTRATION_INDEX.PAID_COURSES]
      );

      if (!courseListsMatch_(registeredPaidCourses, proof.courses)) {
        result = 'Cảnh báo: Khóa học nộp bill khác với đăng ký ban đầu';
        registrationSheet.getRange(matchedRow, REGISTRATION_INDEX.STATUS + 1)
          .setValue(CONFIG.STATUS.COURSE_REVIEW);
      } else {
        result = 'Đã khớp mã - Chờ Thủ quỹ duyệt';
        registrationSheet.getRange(matchedRow, REGISTRATION_INDEX.PROOF_URL + 1)
          .setValue(proof.proofUrl);
        registrationSheet.getRange(matchedRow, REGISTRATION_INDEX.STATUS + 1)
          .setValue(CONFIG.STATUS.WAITING_TREASURER);
      }
    }

    stage = 'ghi kết quả đối soát';
    proofRow = writeManagedProof_(proofSheet, proofRow, proof, result, matchedRow);
    const color = result.indexOf('Đã khớp') === 0
      ? CONFIG.COLORS.MATCHED
      : (result.indexOf('Cảnh báo:') === 0 ? CONFIG.COLORS.WARNING : CONFIG.COLORS.ERROR);
    proofSheet.getRange(proofRow, 1, 1, CONFIG.PROOF_HEADERS.length)
      .setBackground(color);
  } catch (error) {
    const message = safeErrorMessage_(error);
    if (proofSheet) {
      try {
        const result = 'Lỗi xử lý: ' + message;
        proofRow = writeManagedProof_(
          proofSheet,
          proofRow,
          proof || emptyProof_(context),
          result,
          ''
        );
        proofSheet.getRange(proofRow, 1, 1, CONFIG.PROOF_HEADERS.length)
          .setBackground(CONFIG.COLORS.ERROR);
      } catch (writeError) {
        console.error('Không ghi được lỗi minh chứng: ' + safeErrorMessage_(writeError));
      }
    }
    console.error('xuLyMinhChung lỗi ở bước ' + stage + ': ' + message);
    throw error;
  } finally {
    lock.releaseLock();
  }
}

/** Chỉ xử lý phản hồi từ đúng tab đã cấu hình cho từng Form. */
function getSubmissionContext_(e, expectedSheetName) {
  if (!e || !e.range || typeof e.range.getSheet !== 'function') {
    throw new Error('Thiếu sự kiện gửi biểu mẫu từ Google Sheets.');
  }
  const sheet = e.range.getSheet();
  if (sheet.getName() !== expectedSheetName) return null;
  return {
    sheet: sheet,
    spreadsheet: sheet.getParent(),
    row: e.range.getRow()
  };
}

/** Đọc tiêu đề và đúng dòng phản hồi vừa gửi. */
function readResponseRow_(sheet, rowNumber) {
  const width = sheet.getLastColumn();
  if (width < 1) throw new Error('Sheet phản hồi chưa có tiêu đề cột.');
  return {
    headers: sheet.getRange(1, 1, 1, width).getDisplayValues()[0],
    values: sheet.getRange(rowNumber, 1, 1, width).getValues()[0]
  };
}

/** Chuyển các câu trả lời của Form đăng ký thành dữ liệu chuẩn hóa. */
function normalizeRegistration_(headers, values) {
  const name = findValueByHeader_(headers, values, function(header) {
    return header.indexOf('ho va ten') >= 0 || header.indexOf('full name') >= 0;
  });

  let email = findValueByHeader_(headers, values, function(header) {
    return header === 'email address' || header.indexOf('email address') >= 0;
  });
  if (!email) {
    email = findValueByHeader_(headers, values, function(header) {
      return header.indexOf('email dang nhap') >= 0 ||
        header.indexOf('email for logging in') >= 0;
    });
  }

  const phone = findValueByHeader_(headers, values, function(header) {
    return header.indexOf('so dien thoai') >= 0 || header.indexOf('phone number') >= 0;
  });
  const studentId = findValueByHeader_(headers, values, function(header) {
    return header.indexOf('ma so sinh vien') >= 0 || header.indexOf('student id') >= 0;
  });

  const paidCourses = [];
  const freeCourses = [];
  CONFIG.COURSES.forEach(function(course) {
    const index = findHeaderIndex_(headers, function(header) {
      return header.indexOf(course.headerKey) >= 0;
    });
    if (index < 0) return;

    const answer = normalizeText_(values[index]);
    if (answer.indexOf('ban mem') >= 0 || answer.indexOf('69000') >= 0) {
      paidCourses.push(course.name);
    } else if (answer.indexOf('dang ky mien phi') >= 0) {
      freeCourses.push(course.name);
    }
  });

  return {
    name: cleanText_(name),
    email: cleanText_(email),
    phone: cleanText_(phone),
    studentId: cleanText_(studentId),
    paidCourses: paidCourses,
    freeCourses: freeCourses,
    paidCount: 0,
    totalAmount: 0,
    transferCode: '',
    status: '',
    proofUrl: '',
    timestamp: '',
    sourceSheet: '',
    sourceRow: 0
  };
}

/** Chuẩn hóa câu trả lời của Form minh chứng. */
function normalizeProof_(headers, values) {
  const transferCode = findValueByHeader_(headers, values, function(header) {
    return header.indexOf('ma chuyen khoan') >= 0 || header.indexOf('transfer code') >= 0;
  });
  const coursesValue = findValueByHeader_(headers, values, function(header) {
    return header.indexOf('cac khoa hoc da thanh toan') >= 0 ||
      header.indexOf('courses paid') >= 0;
  });
  const proofUrl = findValueByHeader_(headers, values, function(header) {
    return header.indexOf('anh bien lai') >= 0 ||
      header.indexOf('receipt image') >= 0 ||
      header.indexOf('upload') >= 0;
  });

  return {
    timestamp: '',
    transferCode: normalizeTransferCode_(transferCode),
    courses: splitCourses_(coursesValue),
    proofUrl: cleanText_(proofUrl),
    sourceSheet: '',
    sourceRow: 0
  };
}

function findValueByHeader_(headers, values, predicate) {
  for (let index = 0; index < headers.length; index++) {
    if (predicate(normalizeText_(headers[index]))) {
      return values[index];
    }
  }
  return '';
}

function findHeaderIndex_(headers, predicate) {
  for (let index = 0; index < headers.length; index++) {
    if (predicate(normalizeText_(headers[index]))) return index;
  }
  return -1;
}

/** Tạo/kiểm tra hai sheet chuẩn hóa, không ghi đè sheet đã có dữ liệu. */
function ensureManagedSheets_(spreadsheet) {
  ensureManagedSheet_(spreadsheet, CONFIG.REGISTRATION_SHEET, CONFIG.REGISTRATION_HEADERS);
  ensureManagedSheet_(spreadsheet, CONFIG.PROOF_SHEET, CONFIG.PROOF_HEADERS);
}

function ensureManagedSheet_(spreadsheet, sheetName, requiredHeaders) {
  let sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) sheet = spreadsheet.insertSheet(sheetName);

  const current = sheet.getRange(1, 1, 1, requiredHeaders.length).getDisplayValues()[0];
  if (current.every(function(value) { return !cleanText_(value); })) {
    sheet.getRange(1, 1, 1, requiredHeaders.length).setValues([requiredHeaders]);
    sheet.setFrozenRows(1);
  } else {
    for (let index = 0; index < requiredHeaders.length; index++) {
      if (cleanText_(current[index]) !== requiredHeaders[index]) {
        throw new Error(
          'Cấu trúc sheet ' + sheetName + ' không khớp tại cột ' + (index + 1) +
          '. Không tự ghi đè tiêu đề hoặc dữ liệu hiện có.'
        );
      }
    }
  }
  return sheet;
}

function findManagedRowBySource_(sheet, sourceSheetColumn, sourceRowColumn, sourceSheet, sourceRow) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  const data = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
  for (let index = 0; index < data.length; index++) {
    if (cleanText_(data[index][sourceSheetColumn - 1]) === sourceSheet &&
        Number(data[index][sourceRowColumn - 1]) === Number(sourceRow)) {
      return index + 2;
    }
  }
  return 0;
}

function writeManagedRegistration_(sheet, rowNumber, registration) {
  const values = [
    registration.timestamp,
    registration.name,
    registration.email,
    registration.phone,
    registration.studentId,
    registration.freeCourses.join(', '),
    registration.paidCourses.join(', '),
    registration.paidCount,
    registration.totalAmount,
    registration.transferCode,
    registration.status,
    registration.proofUrl || '',
    registration.sourceSheet,
    registration.sourceRow
  ];
  if (rowNumber) {
    sheet.getRange(rowNumber, 1, 1, values.length).setValues([values]);
    return rowNumber;
  }
  rowNumber = Math.max(2, sheet.getLastRow() + 1);
  sheet.getRange(rowNumber, 1, 1, values.length).setValues([values]);
  return rowNumber;
}

function appendRegistrationError_(sheet, context, status) {
  const response = readResponseRow_(context.sheet, context.row);
  let registration = normalizeRegistration_(response.headers, response.values);
  registration.timestamp = new Date();
  registration.sourceSheet = context.sheet.getName();
  registration.sourceRow = context.row;
  registration.status = status.substring(0, 450);
  return writeManagedRegistration_(sheet, 0, registration);
}

function writeManagedProof_(sheet, rowNumber, proof, result, matchedRow) {
  const values = [
    proof.timestamp || new Date(),
    proof.transferCode || '',
    (proof.courses || []).join(', '),
    proof.proofUrl || '',
    result,
    matchedRow || '',
    proof.sourceSheet || '',
    proof.sourceRow || ''
  ];
  if (rowNumber) {
    sheet.getRange(rowNumber, 1, 1, values.length).setValues([values]);
    return rowNumber;
  }
  rowNumber = Math.max(2, sheet.getLastRow() + 1);
  sheet.getRange(rowNumber, 1, 1, values.length).setValues([values]);
  return rowNumber;
}

function emptyProof_(context) {
  return {
    timestamp: new Date(),
    transferCode: '',
    courses: [],
    proofUrl: '',
    sourceSheet: context ? context.sheet.getName() : '',
    sourceRow: context ? context.row : ''
  };
}

function findRegistrationsByCode_(sheet, code) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const values = sheet.getRange(
    2,
    REGISTRATION_INDEX.TRANSFER_CODE + 1,
    lastRow - 1,
    1
  ).getValues();
  const matches = [];
  for (let index = 0; index < values.length; index++) {
    if (normalizeTransferCode_(values[index][0]) === code) matches.push(index + 2);
  }
  return matches;
}

function generateUniqueTransferCode_(sheet, currentRow) {
  const existing = new Set();
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const codes = sheet.getRange(
      2,
      REGISTRATION_INDEX.TRANSFER_CODE + 1,
      lastRow - 1,
      1
    ).getValues();
    codes.forEach(function(row, index) {
      if (index + 2 === currentRow) return;
      const code = normalizeTransferCode_(row[0]);
      if (code) existing.add(code);
    });
  }

  for (let attempt = 0; attempt < 100; attempt++) {
    const suffix = Utilities.getUuid()
      .replace(/-/g, '')
      .substring(0, CONFIG.TRANSFER_SUFFIX_LENGTH)
      .toUpperCase();
    const candidate = CONFIG.TRANSFER_PREFIX + suffix;
    if (!existing.has(candidate)) return candidate;
  }
  throw new Error('Không tạo được mã chuyển khoản duy nhất.');
}

function assertCodeUnique_(sheet, currentRow, code) {
  const matches = findRegistrationsByCode_(sheet, code)
    .filter(function(row) { return row !== currentRow; });
  if (matches.length > 0) {
    throw new Error('Mã chuyển khoản đã tồn tại ở một đăng ký khác.');
  }
}

function readRequiredBankProperties_() {
  const store = PropertiesService.getScriptProperties();
  const values = {
    bankId: cleanText_(store.getProperty(SCRIPT_PROPERTY_KEYS.BANK_ID)),
    accountNo: cleanText_(store.getProperty(SCRIPT_PROPERTY_KEYS.ACCOUNT_NO)),
    accountName: cleanText_(store.getProperty(SCRIPT_PROPERTY_KEYS.ACCOUNT_NAME)),
    proofFormUrl: cleanText_(store.getProperty(SCRIPT_PROPERTY_KEYS.PROOF_FORM_URL)) ||
      CONFIG.PROOF_FORM_URL
  };

  const missing = [];
  if (!values.bankId) missing.push(SCRIPT_PROPERTY_KEYS.BANK_ID);
  if (!values.accountNo) missing.push(SCRIPT_PROPERTY_KEYS.ACCOUNT_NO);
  if (!values.accountName) missing.push(SCRIPT_PROPERTY_KEYS.ACCOUNT_NAME);
  if (missing.length) {
    throw new Error('Thiếu Thuộc tính tập lệnh: ' + missing.join(', '));
  }
  if (!/^https:\/\//i.test(values.proofFormUrl)) {
    throw new Error('LINK_FORM_MINH_CHUNG phải bắt đầu bằng https://');
  }
  if (!/^[A-Za-z0-9_-]+$/.test(values.bankId)) {
    throw new Error('BANK_ID chỉ được gồm chữ, số, gạch ngang hoặc gạch dưới.');
  }
  if (!/^[A-Za-z0-9]+$/.test(values.accountNo)) {
    throw new Error('ACCOUNT_NO chỉ được gồm chữ và số.');
  }
  return values;
}

function buildVietQrUrl_(bank, amount, transferCode) {
  return CONFIG.VIETQR_IMAGE_BASE +
    encodeURIComponent(bank.bankId) + '-' +
    encodeURIComponent(bank.accountNo) +
    '-compact2.png?amount=' + encodeURIComponent(String(amount)) +
    '&addInfo=' + encodeURIComponent(transferCode) +
    '&accountName=' + encodeURIComponent(bank.accountName);
}

function buildRegistrationEmail_(registration, bank) {
  const qrUrl = buildVietQrUrl_(bank, registration.totalAmount, registration.transferCode);
  const paidItems = registration.paidCourses.map(function(course) {
    return '<li>' + htmlEscape_(course) + '</li>';
  }).join('');
  const freeItems = registration.freeCourses.map(function(course) {
    return '<li>' + htmlEscape_(course) + '</li>';
  }).join('');

  const freeSection = registration.freeCourses.length
    ? '<h3>Khóa học miễn phí</h3><ul>' + freeItems + '</ul>'
    : '';
  const html = [
    '<div style="font-family:Arial,sans-serif;color:#202124;max-width:640px;margin:auto;line-height:1.6">',
    '<h2 style="color:#174ea6">Thông tin đăng ký khóa học SoDiTEC</h2>',
    '<p>Chào <strong>' + htmlEscape_(registration.name) + '</strong>,</p>',
    '<h3>Khóa học Bản mềm có phí</h3><ul>' + paidItems + '</ul>',
    freeSection,
    '<p><strong>Số khóa có phí:</strong> ' + registration.paidCount + '<br>',
    '<strong>Đơn giá:</strong> ' + formatVnd_(CONFIG.PRICE_PER_COURSE) + '<br>',
    '<strong>Tổng tiền:</strong> <span style="font-size:20px;color:#b3261e"><strong>' +
      formatVnd_(registration.totalAmount) + '</strong></span></p>',
    '<p>Nhập chính xác mã này vào nội dung chuyển khoản:</p>',
    '<p style="padding:12px;background:#f1f3f4;border-radius:6px;text-align:center">',
    '<code style="font-size:20px;font-weight:bold;letter-spacing:1px">' +
      htmlEscape_(registration.transferCode) + '</code></p>',
    '<p style="text-align:center"><img src="' + htmlEscape_(qrUrl) +
      '" alt="Mã QR chuyển khoản" style="width:280px;max-width:100%;height:auto;border:1px solid #dadce0;border-radius:8px"></p>',
    '<p>Sau khi chuyển khoản, nộp ảnh biên lai tại Form bên dưới:</p>',
    '<p style="text-align:center;margin:28px 0"><a href="' +
      htmlEscape_(bank.proofFormUrl) +
      '" style="display:inline-block;background:#1a73e8;color:#fff;text-decoration:none;padding:12px 22px;border-radius:5px">Nộp minh chứng</a></p>',
    '<p>Thủ quỹ sẽ kiểm tra giao dịch trước khi xác nhận đã thanh toán.</p>',
    '</div>'
  ].join('');

  const textLines = [
    'Chào ' + registration.name + ',',
    '',
    'Khóa học Bản mềm có phí: ' + registration.paidCourses.join(', '),
    registration.freeCourses.length
      ? 'Khóa miễn phí: ' + registration.freeCourses.join(', ')
      : '',
    'Số khóa có phí: ' + registration.paidCount,
    'Đơn giá: ' + formatVnd_(CONFIG.PRICE_PER_COURSE),
    'Tổng tiền: ' + formatVnd_(registration.totalAmount),
    'Mã chuyển khoản: ' + registration.transferCode,
    'Mã QR: ' + qrUrl,
    'Nộp ảnh biên lai: ' + bank.proofFormUrl,
    '',
    'Thủ quỹ sẽ kiểm tra giao dịch trước khi xác nhận đã thanh toán.'
  ].filter(Boolean);

  return { html: html, text: textLines.join('\n') };
}

function buildFreeRegistrationEmail_(registration) {
  const items = registration.freeCourses.map(function(course) {
    return '<li>' + htmlEscape_(course) + '</li>';
  }).join('');
  const html = [
    '<div style="font-family:Arial,sans-serif;color:#202124;max-width:640px;margin:auto;line-height:1.6">',
    '<h2 style="color:#174ea6">Xác nhận đăng ký khóa học miễn phí</h2>',
    '<p>Chào <strong>' + htmlEscape_(registration.name) + '</strong>,</p>',
    '<p>Hệ thống đã ghi nhận các khóa miễn phí bạn chọn:</p>',
    '<ul>' + items + '</ul>',
    '<p>Đăng ký này không cần chuyển khoản.</p>',
    '</div>'
  ].join('');
  const text = [
    'Chào ' + registration.name + ',',
    '',
    'Hệ thống đã ghi nhận các khóa miễn phí: ' + registration.freeCourses.join(', '),
    'Đăng ký này không cần chuyển khoản.'
  ].join('\n');
  return { html: html, text: text };
}

function splitCourses_(value) {
  if (Array.isArray(value)) {
    return value.map(cleanText_).filter(Boolean);
  }
  return cleanText_(value)
    .split(/[,\n;]+/)
    .map(cleanText_)
    .filter(Boolean);
}

function normalizeCourses_(value) {
  return splitCourses_(value).map(function(course) {
    return normalizeText_(course);
  }).sort();
}

function courseListsMatch_(registered, submitted) {
  return JSON.stringify(normalizeCourses_(registered)) ===
    JSON.stringify(normalizeCourses_(submitted));
}

function normalizeText_(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeTransferCode_(value) {
  return cleanText_(value).replace(/\s+/g, '').toUpperCase();
}

function cleanText_(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function isValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function formatVnd_(value) {
  return String(Math.round(Number(value)))
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
}

function htmlEscape_(value) {
  return String(value).replace(/[&<>"']/g, function(character) {
    const replacements = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return replacements[character];
  });
}

function safeErrorMessage_(error) {
  if (!error) return 'Lỗi không xác định';
  return cleanText_(error.message || error).substring(0, 350);
}
